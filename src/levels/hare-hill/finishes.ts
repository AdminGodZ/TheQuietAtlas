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
`
const looks: Record<string, [string, string]> = {
  Chalk: [
    `
  vec3 big = around(site * .37, side), fine = around(site * 1.9, side);
  float bed = site.y / .41 + .5 * (big.r - .5);
  float line = exp(-pow((fract(bed) - .5) / .085, 2.));
  // Beds of black flint run through the whole cliff.
  float flint = smoothstep(.60, .66, around(site * vec3(1.3, 2.6, 1.3) + 4., side).g + .12 * line - .1) * line * smoothstep(.75, .4, abs(side.y));
  diffuseColor.rgb *= .8 + .22 * big.g + .2 * fine.g;
  diffuseColor.rgb *= 1. - .16 * smoothstep(.62, .3, fine.r);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.045, .05, .075), .85 * flint);
  float wet = smoothstep(.34, .05, site.y + .2 * (big.g - .5));
  diffuseColor.rgb *= 1. - .45 * wet;
  roughnessFactor = mix(.96, .42, wet);
  relief = (fine - .5) * .34 + (big - .5) * .2;`,
    `outgoingLight += diffuseColor.rgb * vec3(.115, .13, .185) * (1. - flint);`,
  ],
  Den: [
    `
  vec3 big = around(site * .8, side), fine = around(site * 3.7, side);
  diffuseColor.rgb *= .82 + .2 * big.g + .16 * fine.g;
  relief = (fine - .5) * .3 + (big - .5) * .2;`,
    // Moonlight seeps through the chalk, so the room is never quite dark.
    `outgoingLight += diffuseColor.rgb * mix(vec3(.12, .13, .18), vec3(.34, .335, .38), smoothstep(10.95, 9.9, site.z));`,
  ],
  Sarsen: [
    `
  vec3 big = around(site * .9, side), fine = around(site * 4.1, side);
  diffuseColor.rgb *= .74 + .3 * fine.g + .24 * big.r;
  float crumb = smoothstep(.63, .72, around(site * 2.3 + 1.7, side).g);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55, .57, .47), .55 * crumb);
  relief = (fine - .5) * .5 + (big - .5) * .16;`,
    `float rim = pow(1. - abs(dot(normalize(cameraPosition - site), side)), 3.);
  outgoingLight += diffuseColor.rgb * vec3(.10, .115, .2) * (.35 + rim);`,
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
  if (m.name === 'Moon') {
    m.fog = false
    m.toneMapped = false
    m.customProgramCacheKey = () => 'hare-moon'
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
  // The sun shines on it from over our shoulder, whatever lights the island.
  vec3 out_ = transformDirectionByInverseViewMatrix(normal, viewMatrix);
  float day = dot(out_, normalize(vec3(.58, .3, .76)));
  float face = smoothstep(-.2, .5, day) * (.62 + .38 * max(0., day));
  outgoingLight = diffuseColor.rgb * mix(vec3(.16, .17, .30), vec3(1.42, 1.41, 1.36), face);
  #include <opaque_fragment>`,
      )
    }
    return
  }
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
