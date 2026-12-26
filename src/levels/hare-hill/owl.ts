import * as T from 'three'
import { action } from '../../world/craft'
import { groom } from '../../world/groom'
import { skinOf } from '../../world/pelt'
import type { Models } from '../../world/models'

const { sin, cos } = Math
// A barn owl quarters the hill all night, without a sound. Its place depends on the
// time alone, so it flies backwards when the night runs back.
const middle = [4.4, 11.0, -0.6] as const,
  wide = [3.1, 0.35, 2.3] as const
const round = 19

export function owl(root: T.Group, parts: Models, software = false) {
  const bird = action(new T.Group(), 'owl', 'Barn owl')
  bird.scale.setScalar(0.98)
  const base = parts.piece('OwlCoat', bird)
  let source: T.Mesh | undefined
  base.traverse((o) => {
    if (o instanceof T.Mesh) source = o
  })
  bird.updateWorldMatrix(true, true)
  const skin = skinOf(source!, bird)
  base.removeFromParent()
  const cloth = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1 })
  const [down] = groom(skin, [{ fur: { hairs: software ? 2000 : 11000, locks: 0.02, seed: 61 } }])
  const body = new T.Mesh(skin, cloth),
    coat = new T.Mesh(down!, cloth)
  body.castShadow = true
  bird.add(body, coat, parts.piece('OwlFace', bird))
  const tail = parts.piece('OwlTail', bird)
  tail.position.set(0, 0.015, -0.3)
  const sides = [-1, 1].map((side) => {
    const wing = new T.Group()
    wing.scale.x = side
    wing.position.set(side * 0.12, 0.05, 0.05)
    bird.add(wing)
    const arm = parts.piece('OwlArm', wing),
      hand = parts.piece('OwlHand', arm)
    hand.position.set(0.46, 0.002, 0)
    return { arm, hand, side }
  })
  bird.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.castShadow = o !== coat
      if (o.material.name === 'Lacquer') {
        o.material = feather
        o.receiveShadow = true
      }
    }
  })
  root.add(bird)
  const at = (t: number, to: T.Vector3) => {
    const a = (t / round) * 2 * Math.PI
    return to.set(
      middle[0] + wide[0] * cos(a),
      middle[1] + wide[1] * sin(2 * a + 0.6),
      middle[2] + wide[2] * sin(a),
    )
  }
  const now = new T.Vector3(),
    next = new T.Vector3()
  // When somebody touches it, it stoops towards the grass and swings up again.
  let since = 9
  const stoop = (s: number) => (s < 2.6 ? 2.1 * sin((s / 2.6) * Math.PI) ** 2 : 0)
  const fly = (t: number) => {
    at(t, now)
    at(t + 0.05, next)
    now.y -= stoop(since)
    const dive = (stoop(since + 0.05) - stoop(since)) / 0.05
    bird.position.copy(now)
    const dx = next.x - now.x,
      dz = next.z - now.z
    // A few slow beats, then a long glide on wings held a little high.
    const beat = Math.max(Math.max(0, sin(t * 0.55)) ** 0.7, Math.min(1, Math.max(0, -dive * 0.7))),
      flap = sin(t * 5.2) * beat
    bird.rotation.set(
      -0.06 + 0.05 * flap + 0.24 * dive,
      Math.atan2(dx, dz),
      0.34 - 0.05 * sin(t * 0.8),
      'YXZ',
    )
    bird.position.y -= 0.05 * flap
    for (const { arm, hand } of sides) {
      arm.rotation.set(0.06 * flap, 0, 0.16 + 0.5 * flap)
      hand.rotation.set(0, 0.05 + 0.1 * beat, -0.05 + 0.42 * sin(t * 5.2 - 0.9) * beat - 0.07)
    }
    tail.rotation.set(0.1 + 0.06 * sin(t * 0.9), 0, 0.06 * sin(t * 0.7))
  }
  return {
    fly,
    startle: () => (since = Math.min(since, 9) < 2.6 ? since : 0),
    tick(dt: number) {
      since += dt
    },
  }
}
const feather = new T.MeshStandardMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  roughness: 0.85,
})
feather.onBeforeCompile = (s) => {
  // Moonlight comes through the vanes.
  s.fragmentShader = s.fragmentShader.replace(
    '#include <opaque_fragment>',
    'outgoingLight += diffuseColor.rgb * vec3(.2, .21, .27);\n  #include <opaque_fragment>',
  )
}
