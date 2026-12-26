import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'

// Surfaces of Hare Hill that come from Blender with painted corners. The shader
// adds what is finer than the mesh: flints, crusts of lichen, grains of quartz.
const shared = `varying vec3 site;
uniform sampler2D grain;
// The same noise on all sides of a stone, without a seam.
vec3 around(vec3 p, vec3 n) {
  vec3 w = pow(abs(n), vec3(4.));
  w /= w.x + w.y + w.z;
  return texture2D(grain, p.zy).rgb * w.x + texture2D(grain, p.xz).rgb * w.y + texture2D(grain, p.xy).rgb * w.z;
}
vec3 warm(vec3 p) {
  vec3 d = (p - vec3(.2, 3.05, 9.95)) / vec3(1.55, .85, .95);
  return vec3(.62, .43, .27) * exp(-1.25 * dot(d, d));
}
`
const looks: Record<string, [string, string]> = {
  Chalk: [
    `
  vec3 big = around(site * .37, side), fine = around(site * 1.9, side);
  float bed = site.y / .41 + .5 * (big.r - .5);
  float line = exp(-pow((fract(bed) - .5) / .085, 2.));
  // Beds of black flint run through the whole cliff.
  float flint = smoothstep(.60, .66, around(site * vec3(1.3, 2.6, 1.3) + 4., side).g + .12 * line - .1) * line * smoothstep(.75, .4, abs(side.y));
  diffuseColor.rgb *= (.66 + .22 * big.g + .2 * fine.g) * (1. - .3 * line * smoothstep(.75, .4, abs(side.y)));
  diffuseColor.rgb *= 1. - .16 * smoothstep(.62, .3, fine.r);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.045, .05, .075), .85 * flint);
  float wet = smoothstep(.34, .05, site.y + .2 * (big.g - .5));
  diffuseColor.rgb *= 1. - .45 * wet;
  roughnessFactor = mix(.96, .42, wet);
  relief = (fine - .5) * .34 + (big - .5) * .2;`,
    `outgoingLight += diffuseColor.rgb * vec3(.03, .038, .05) * (1. - flint);`,
  ],
  Den: [
    `
  vec3 big = around(site * .8, side), fine = around(site * 3.7, side);
  diffuseColor.rgb *= .82 + .2 * big.g + .16 * fine.g;
  relief = (fine - .5) * .3 + (big - .5) * .2;`,
    // The room has no light of its own. What glows is the warmth of the sleepers, low
    // between them, and it is gone at the vault and at the door.
    `vec3 heart = normalize(vec3(.2, 3.15, 10.) - site);
  outgoingLight += diffuseColor.rgb * (vec3(.045, .055, .075) + warm(site) * (.32 + 1.05 * max(0., dot(normalize(side + relief * .5), heart))));`,
  ],
  Hay: [``, `outgoingLight += diffuseColor.rgb * (vec3(.07, .075, .085) + 1.15 * warm(site));`],
  Bark: [
    `
  vec3 big = around(site * 1.3, side), fine = around(site * vec3(7., 1.6, 7.), side);
  diffuseColor.rgb *= .62 + .5 * fine.g + .3 * big.r;
  relief = (fine - .5) * vec3(.9, .25, .9);`,
    `outgoingLight += diffuseColor.rgb * vec3(.10, .12, .16);`,
  ],
  Sarsen: [
    `
  vec3 big = around(site * .9, side), fine = around(site * 4.1, side);
  diffuseColor.rgb *= .72 + .36 * fine.g + .26 * big.r;
  float crumb = smoothstep(.63, .72, around(site * 2.3 + 1.7, side).g);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55, .57, .47), .3 * crumb);
  relief = (fine - .5) * .5 + (big - .5) * .16;`,
    `float rim = pow(max(0., 1. - abs(dot(normalize(cameraPosition - site), side))), 3.);
  outgoingLight += diffuseColor.rgb * vec3(.045, .055, .075) * (.35 + rim);`,
  ],
  Quartz: [
    `
  vec3 big = around(site * 1.7, side), fine = around(site * 6.3, side);
  diffuseColor.rgb *= (.86 + .22 * fine.g) * mix(.3, 1., shine);
  relief = (fine - .5) * .3;`,
    `outgoingLight += diffuseColor.rgb * mix(vec3(0.), vec3(.95, 1.05, 1.2), shine);`,
  ],
}
export function finish(m: T.MeshStandardMaterial) {
  const look = looks[m.name]
  if (!look) return
  m.customProgramCacheKey = () => 'hare-' + m.name
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { grain: { value: noiseMap }, clock: skyTime })
    // The hour stones are twelve copies, each with its own light.
    const hour = m.name === 'Quartz'
    s.vertexShader =
      (hour ? 'attribute float lit;\nvarying float shine;\n' : '') +
      'varying vec3 site;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
  vec4 spot = vec4(position, 1.);
  #ifdef USE_INSTANCING
    spot = instanceMatrix * spot;
  #endif
  site = (modelMatrix * spot).xyz;${hour ? '\n  shine = lit;' : ''}`,
      )
    s.fragmentShader =
      (hour ? 'varying float shine;\n' : '') +
      shared +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `
  #include <normal_fragment_maps>
  vec3 side = transformDirectionByInverseViewMatrix(normal, viewMatrix), relief = vec3(0.);
  ${look[0]}
  normal = normalize(normal + (viewMatrix * vec4(relief, 0.)).xyz);`,
        )
        .replace('#include <opaque_fragment>', look[1] + '\n  #include <opaque_fragment>')
  }
}
