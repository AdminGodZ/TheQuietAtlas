import * as T from 'three'
import { clamp } from '../../world/motion'
import { ground } from './ground'
import { hares } from './rules'
import type { Hare } from './hares'
import { run } from './poses'
import type { Stance } from './stride'

const { sin, PI, hypot } = Math
// Where the five run in the end: a wide arc behind the great hare, over the tall stone.
export const slots = Array.from({ length: hares }, (_, k) => {
  const x = 4.2 - 2.55 * k
  return new T.Vector3(x, 17.5 - 0.02 * (10.4 - x) ** 2, -6)
})
// When each of them sets off, first the one that has reached the top.
const starts = (k: number) => 4.5 + 0.3 * k
const onHill = 1.5,
  inAir = 3.3

export function followers() {
  const at = new T.Vector3(),
    next = new T.Vector3(),
    way = new T.Vector3(),
    side = new T.Vector3(),
    up = new T.Vector3(),
    frame = new T.Matrix4()
  const jump = new T.Vector3(),
    bend = new T.Vector3(),
    land = new T.Vector3()
  // A place on its way, "e" seconds after the night is won. The whole way is one curve.
  function place(from: Stance, k: number, e: number, to: T.Vector3) {
    const x = -2.6 + 0.3 * k,
      z = -1.1
    jump.set(x, ground(x, z), z)
    const f = clamp((e - starts(k)) / onHill, 0, 1)
    if (f < 1) {
      const g = f * f * (1.6 - 0.6 * f),
        px = from.x + (x - from.x) * g,
        pz = from.z + (z - from.z) * g
      const lift = Math.max(0, from.y - ground(from.x, from.z)) * (1 - T.MathUtils.smoothstep(g, 0.05, 0.3))
      const bounds = Math.max(2, Math.round(hypot(x - from.x, z - from.z) / 1.6))
      return to.set(px, ground(px, pz) + lift + 0.4 * Math.abs(sin(PI * bounds * g)) ** 0.9, pz)
    }
    // Off with all its speed, and slower and slower the higher it comes.
    const w = clamp((e - starts(k) - onHill) / inAir, 0, 1),
      v = 1 - (1 - w) ** 2.4
    const end = slots[k]!
    bend.set(jump.x + 0.7, jump.y + 3.4, jump.z - 0.4)
    land.set(end.x - 3.4, end.y - 1.1, end.z + 1.4)
    const u = 1 - v
    return to
      .copy(jump)
      .multiplyScalar(u * u * u)
      .addScaledVector(bend, 3 * u * u * v)
      .addScaledVector(land, 3 * u * v * v)
      .addScaledVector(end, v * v * v)
  }
  // Returns false as long as the hare still sits where the night has left it.
  return (h: Hare, i: number, e: number, t: number, still: boolean, from: Stance) => {
    const k = hares - 1 - i,
      gone = e - starts(k)
    if (gone <= 0) return false
    const total = onHill + inAir
    const f = clamp(gone / total, 0, 1),
      calm = T.MathUtils.smoothstep(gone, total - 1.2, total)
    place(from, k, e, at)
    place(from, k, e + 0.06, next)
    way.copy(next).sub(at)
    // At the end of its way it keeps running, slowly, on the same spot of the sky.
    way
      .normalize()
      .lerp(side.set(1, 0.1, 0), calm)
      .normalize()
    side.set(0, 1, 0).cross(way).normalize()
    up.crossVectors(way, side)
    h.root.quaternion.setFromRotationMatrix(frame.makeBasis(side, up, way))
    if (!still) at.y += 0.13 * calm * sin(t * 0.8 + i * 1.3)
    h.root.visible = true
    h.root.position.copy(at)
    h.root.scale.setScalar(h.size * (1 + 0.62 * T.MathUtils.smoothstep(f, 0.35, 0.95)))
    // Two bounds a second on the way up. Then it slows down to a third of that.
    const x = clamp((gone - total) / 1.2 + 1, 0, 1)
    const late = 1.2 * x ** 3 * (1 - x / 2) + Math.max(0, gone - total)
    const pace = still ? 0.06 + 0.17 * k : 1.9 * (gone - 0.68 * late) + k * 0.31
    run(h, pace - Math.floor(pace), 0.3)
    return true
  }
}
