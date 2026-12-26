import * as T from 'three'
import { groom } from '../../world/groom'
import { skinOf } from '../../world/pelt'
import { follow, sparse } from '../../world/tailor'
import type { Models } from '../../world/models'
import { earRoot, earWay, weigher, type Bone } from './rig'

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

// Rings of chalk around one ear, one to five, tell the hares apart. Ghosts wear the same.
export type Rings = { value: number }
export const rings = `uniform float ear;
const vec3 earRoot = vec3(${earRoot.toArray().map((v) => v.toFixed(4))}), earWay = vec3(${earWay.toArray().map((v) => v.toFixed(4))});
float ringed(vec3 p) {
  float up = dot(p - earRoot, earWay);
  // No finger draws an even line.
  up += .0022 * sin(p.x * 210. + p.z * 130.) + .0016 * sin(p.z * 370.);
  float n = floor((up - .06) / .042);
  float k = abs(fract((up - .06) / .042) - .5) * .042;
  return step(.004, p.x) * step(0., n) * step(n, ear - .5) * smoothstep(.0095, .0055, k);
}
`

// Living fur: warm, and rimmed by the moon behind it.
export function fur(ear: Rings, tint: number, base: boolean, head: boolean) {
  const m = new T.MeshStandardMaterial({
    vertexColors: true,
    side: base ? T.FrontSide : T.DoubleSide,
    roughness: 1,
    color: new T.Color(tint).multiplyScalar(base ? 0.72 : 1),
  })
  m.customProgramCacheKey = () => 'hare-fur' + head
  m.onBeforeCompile = (s) => {
    s.uniforms.ear = ear
    s.vertexShader =
      'varying vec3 bare;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  bare = position;')
    s.fragmentShader =
      'varying vec3 bare;\n' +
      rings +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
  ${head ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.92, .92, .88), .9 * ringed(bare));' : ''}`,
        )
        // Single pixels between two locks would glint in the moon like snow.
        .replace(
          '#include <lights_fragment_end>',
          '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= .08;\n  reflectedLight.directDiffuse = min(reflectedLight.directDiffuse, vec3(.8));',
        )
        .replace(
          '#include <opaque_fragment>',
          `float rim = pow(max(0., 1. - abs(dot(normalize(vViewPosition), normal))), 2.4);
  outgoingLight += diffuseColor.rgb * (vec3(.36, .345, .35) + rim * vec3(.8, .88, 1.1) * smoothstep(-.4, .6, normal.y));
  #include <opaque_fragment>`,
        )
  }
  return m
}
