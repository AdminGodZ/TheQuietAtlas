import * as T from 'three'
import { groom } from '../../world/groom'
import { skinOf } from '../../world/pelt'
import { follow, sparse } from '../../world/tailor'
import type { Models } from '../../world/models'
import { skyTime, noiseMap } from '../../world/materials'
import { weigher, type Bone } from './rig'

export type Coat = { skin: T.BufferGeometry; full: T.BufferGeometry; plain: T.BufferGeometry }

// Skin and hair of one part, ready to be worn by any number of hares and ghosts.
export function fit(parts: Models, name: string, bones: readonly Bone[], hairs: number, locks: number): Coat {
  const part = parts.piece(name)
  let base: T.Mesh | undefined
  part.traverse((n) => {
    if (n instanceof T.Mesh) base = n
  })
  part.updateWorldMatrix(true, true)
  const skin = skinOf(base!, part)
  part.removeFromParent()
  const at = skin.getAttribute('position'),
    by = weigher(bones)
  const ids = new Uint8Array(at.count * 4),
    weights = new Float32Array(at.count * 4)
  for (let i = 0; i < at.count; i++)
    by(at.getX(i), at.getY(i), at.getZ(i)).forEach(([id, share], k) => {
      ids[i * 4 + k] = id
      weights[i * 4 + k] = share
    })
  skin.setAttribute('skinIndex', new T.BufferAttribute(ids, 4))
  skin.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
  const style = { fur: { hairs, locks, seed: hairs } }
  const [full, plain] = groom(skin, [style, ...sparse(style)], (coat, roots) => follow(coat, skin, roots))
  return { skin, full: full!, plain: plain! }
}

// Pale flecks on the shoulder and the haunch, one to five, tell the hares apart.
// Real hares and ghosts wear the same ones.
const flecks = `uniform vec4 marks[5];
float fleck(vec3 p) {
  float k = 0.;
  // No hare has perfectly round ones.
  p += .009 * sin(p.yzx * 71. + 1.7 * sin(p.zxy * 43.));
  for (int i = 0; i < 5; i++) {
    vec3 d = vec3(abs(p.x), p.yz) - marks[i].xyz;
    d.x *= .45;
    k = max(k, smoothstep(marks[i].w, marks[i].w * .4, length(d)));
  }
  return k;
}
`
export const unmarked = () => Array.from({ length: 5 }, () => new T.Vector4(9, 9, 9, 0.001))

// Living fur: warm, and rimmed by the moon behind it.
export function fur(marks: T.Vector4[], tint: number, base: boolean) {
  const m = new T.MeshStandardMaterial({
    vertexColors: true,
    side: base ? T.FrontSide : T.DoubleSide,
    roughness: 1,
    color: new T.Color(tint).multiplyScalar(base ? 0.72 : 1),
  })
  m.customProgramCacheKey = () => 'hare-fur'
  m.onBeforeCompile = (s) => {
    s.uniforms.marks = { value: marks }
    s.vertexShader =
      'varying vec3 bare;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  bare = position;')
    s.fragmentShader =
      'varying vec3 bare;\n' +
      flecks +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .87, .76), .92 * fleck(bare));`,
        )
        .replace(
          '#include <opaque_fragment>',
          `float rim = pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.4);
  outgoingLight += diffuseColor.rgb * (vec3(.40, .385, .40) + rim * vec3(.8, .88, 1.15) * smoothstep(-.4, .6, normal.y));
  #include <opaque_fragment>`,
        )
  }
  return m
}

// A ghost is moonlight in the shape of a hare. Three layers: a depth of its own,
// so that it never shows its far side, a soft inside, and hair of pure light.
const shine = `
  vec3 eye = normalize(vViewPosition);
  float edge = 1. - abs(dot(eye, normalize(vNormal)));
  float mist = texture2D(grain, bare.xy * 1.1 + vec2(clock * .02, -clock * .045)).r;
`
const vary = `varying vec3 bare, vNormal, vViewPosition;
`
function spirit(name: string, marks: T.Vector4[], alpha: { value: number }, code: string, side: T.Side) {
  return new T.ShaderMaterial({
    name,
    side,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { marks: { value: marks }, alpha, grain: { value: noiseMap }, clock: skyTime },
    vertexShader: `${vary}varying vec3 tone;
#ifdef USE_COLOR_ALPHA
#endif
#include <common>
#include <skinning_pars_vertex>
attribute vec4 color;
void main() {
  bare = position;
  tone = color.rgb;
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  vNormal = normalize(transformedNormal);
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  vViewPosition = -mvPosition.xyz;
}`,
    fragmentShader: `${vary}varying vec3 tone;
uniform sampler2D grain;
uniform float clock, alpha;
${flecks}
void main() {${shine}${code}
  #include <colorspace_fragment>
}`,
  })
}
export function moonlight(marks: T.Vector4[], alpha: { value: number }) {
  const depth = new T.MeshBasicMaterial({ colorWrite: false })
  const inside = spirit(
    'Ghost',
    marks,
    alpha,
    `
  float mark = fleck(bare);
  vec3 c = mix(vec3(.16, .22, .52), vec3(.72, .88, 1.15), pow(edge, 1.7));
  c *= .62 + .5 * mist + 1.7 * pow(edge, 3.);
  c = mix(c, vec3(1.25, 1.18, .95), .85 * mark);
  gl_FragColor = vec4(c * alpha, 1.);`,
    T.FrontSide,
  )
  const hair = spirit(
    'Ghost hair',
    marks,
    alpha,
    `
  float mark = fleck(bare);
  float lum = dot(tone, vec3(.3, .55, .15));
  vec3 c = mix(vec3(.10, .15, .34), vec3(.62, .78, 1.05), pow(edge, 1.5)) * (.24 + .95 * lum);
  c += vec3(.5, .46, .36) * mark * .5;
  gl_FragColor = vec4(c * alpha * (.7 + .5 * mist), 1.);`,
    T.DoubleSide,
  )
  return { depth, inside, hair }
}
