import { Bone, Group, Matrix4 } from 'three'
import site from './layout.json' with { type: 'json' }

// The mouse as a jointed figure of card. Every part hangs on its own pin. When
// the pages come together it folds down with the pop-ups around it, at the same
// angle and as thin as the room asks for, so it never sticks through a sheet.
export const parts = [
  'MouseBody',
  'MouseHead',
  'MouseWhiskersLeft',
  'MouseWhiskersRight',
  'MouseEarLeft',
  'MouseEarRight',
  'MouseArmLeft',
  'MouseArmRight',
  'MouseLegLeft',
  'MouseLegRight',
  'MouseTail',
  'MouseScarf',
  'MouseLamp',
] as const
export type Part = (typeof parts)[number]
const { sin, cos, max, min } = Math
// How far its toes reach out in front of it.
const toes = 0.19
const stride = 0.95

export type Stance = {
  turn: number
  // The angle it stands at, and how much is left of its depth.
  rise: number
  flat: number
  hop: number
  duck: number
  lean: number
  sway: number
  // The head: aside, down, tilted.
  look: [number, number, number]
  // How far the ears lie back.
  ears: [number, number]
  // Forward and outward for each arm, forward for each leg.
  arms: [number, number, number, number]
  legs: [number, number]
  tail: number
  scarf: number
  whiskers: number
  // The size of the flame it carries.
  lamp: number
  // For a reader who looks from high above: how far it leans back on its foot
  // tab, in which direction it faces, and how much larger it is.
  prop: number
  toward: number
  size: number
}
export const upright = (): Stance => ({
  turn: 0,
  rise: Math.PI / 2,
  flat: 1,
  hop: 0,
  duck: 0,
  lean: 0,
  sway: 0,
  look: [0, 0, 0],
  ears: [0, 0],
  arms: [0, 0, 0, 0],
  legs: [0, 0],
  tail: 0,
  scarf: 0,
  whiskers: 0,
  lamp: 0,
  prop: 0,
  toward: 0,
  size: 1,
})
// No more depth than there is between two sheets at this angle.
export const thin = (rise: number) => max(0.014, min(1, sin(rise) * (0.5 + 0.5 * sin(rise))))

export function rig() {
  const figure = new Group(),
    laid = new Group(),
    turned = new Group()
  figure.name = 'Mouse'
  figure.matrixAutoUpdate = laid.matrixAutoUpdate = false
  figure.add(laid)
  laid.add(turned)
  const bones = Object.fromEntries(
    parts.map((name) => {
      const b = new Bone()
      b.name = 'Bone ' + name
      b.rotation.order = 'YXZ'
      return [name, b]
    }),
  ) as Record<Part, Bone>
  const {
    MouseBody: body,
    MouseHead: head,
    MouseWhiskersLeft: whiskersLeft,
    MouseWhiskersRight: whiskersRight,
    MouseEarLeft: earLeft,
    MouseEarRight: earRight,
    MouseArmLeft: armLeft,
    MouseArmRight: armRight,
    MouseLegLeft: legLeft,
    MouseLegRight: legRight,
    MouseTail: tail,
    MouseScarf: scarf,
    MouseLamp: lamp,
  } = bones
  turned.add(body, legLeft, legRight)
  body.add(armLeft, armRight, tail, scarf, head)
  head.add(earLeft, earRight, whiskersLeft, whiskersRight)
  armRight.add(lamp)
  head.position.set(0, 1.0, 0.03)
  const [wx, wy, wz] = site.whiskers as [number, number, number]
  whiskersLeft.position.set(-wx, wy, wz)
  whiskersRight.position.set(wx, wy, wz)
  earLeft.position.set(-0.155, 0.225, -0.1)
  earRight.position.set(0.155, 0.225, -0.1)
  armLeft.position.set(-0.235, 0.7, 0.06)
  armRight.position.set(0.235, 0.7, 0.06)
  legLeft.position.set(-0.115, 0, 0)
  legRight.position.set(0.115, 0, 0)
  tail.position.set(0.02, 0.27, -0.2)
  lamp.position.set(0, -0.3, 0.02)
  const easel = new Matrix4(),
    aside = new Matrix4()
  function pose(s: Stance, at: Matrix4) {
    figure.matrix.copy(at)
    if (s.prop || s.size !== 1) {
      // The tab is hinged under its middle, so its feet come forward.
      easel.makeRotationX(-s.prop).setPosition(0, 0, stride * sin(s.prop))
      figure.matrix
        .multiply(aside.makeRotationY(s.toward))
        .multiply(easel)
        .multiply(aside.makeScale(s.size, s.size, s.size))
        .multiply(aside.makeRotationY(-s.toward))
    }
    figure.matrixWorldNeedsUpdate = true
    const { look, ears, arms, legs, duck } = s
    const flat = min(s.flat, s.rise < 1.5 ? thin(s.rise) : 2)
    const up = sin(s.rise),
      over = cos(s.rise)
    // prettier-ignore
    laid.matrix.set(
      1, 0, 0, 0,
      0, up, -over * flat, toes * over * flat + s.hop,
      0, over, up * flat, 0,
      0, 0, 0, 1,
    )
    laid.matrixWorldNeedsUpdate = true
    turned.rotation.y = s.turn
    // The legs are pleated and fold up like a concertina.
    const pleats = 1 - 0.62 * duck
    legLeft.scale.y = legRight.scale.y = pleats
    body.position.y = -0.2 * (1 - pleats)
    body.rotation.set(0.03 + s.lean + 0.16 * duck, 0, -0.03 + s.sway)
    head.position.y = 1.0 - 0.1 * duck
    head.rotation.set(-0.07 + look[1] + 0.14 * duck, -0.16 + look[0], 0.09 + look[2])
    earLeft.rotation.set(-0.1 - 0.5 * ears[0], 0.42, 0.34 + 0.9 * ears[0])
    earRight.rotation.set(-0.1 - 0.5 * ears[1], -0.42, -0.34 - 0.9 * ears[1])
    whiskersLeft.rotation.set(0, 0.4 * s.whiskers, s.whiskers)
    whiskersRight.rotation.set(0, 0.4 * s.whiskers, 0.8 * s.whiskers)
    armLeft.rotation.set(0.1 - arms[0], 0.25, -0.42 - arms[1])
    armRight.rotation.set(-0.12 - arms[2], -0.25 + 0.75 * min(1, s.lamp), 0.46 + arms[3])
    legLeft.rotation.set(-legs[0], 0.24, 0)
    legRight.rotation.set(-legs[1], -0.3, 0)
    // Leaning back must not press it into the page.
    tail.rotation.set(0.2 * s.tail + 1.25 * s.prop, s.tail, 0)
    scarf.rotation.set(0, s.scarf, 0)
    lamp.quaternion.copy(armRight.quaternion).invert()
    lamp.scale.setScalar(max(0.0001, s.lamp))
  }
  return { figure, turned, bones, pose }
}
// It sees the page come, tucks in its tail and its head and holds its paws over
// them. With the flame in one paw, it only has the other.
export function brace(s: Stance, k: number, carrying = false) {
  s.turn *= 1 - k
  s.tail = s.tail * (1 - k) - 1.2 * k
  s.duck = Math.max(s.duck, k)
  s.look = [s.look[0] * (1 - k), s.look[1] * (1 - k) + 0.1 * k, s.look[2] * (1 - k)]
  s.ears = [Math.max(s.ears[0], 0.75 * k), Math.max(s.ears[1], 0.75 * k)]
  s.arms = [
    s.arms[0] * (1 - k) + 2.45 * k,
    s.arms[1] * (1 - k) - 0.32 * k,
    s.arms[2] * (1 - k) + (carrying ? 0.75 : 2.35) * k,
    s.arms[3] * (1 - k) - 0.32 * k,
  ]
  return s
}
