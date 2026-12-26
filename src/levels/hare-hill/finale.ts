import * as T from 'three'
import { sunAt } from './day'
import type { Leap } from './leap'
import type { Voice } from './voice'

const { smoothstep, lerp } = T.MathUtils
// Seconds from the moment in which a hare has reached the top.
export const duration = 11.4
export const day = (e: number) => smoothstep(e, 1.3, 6.4)
// The rest of the night passes in a moment, and the moon sinks behind the sea.
export const lateHour = (from: number, e: number) =>
  lerp(from, 11, smoothstep(e, 0.1, 1.5)) + 2.6 * smoothstep(e, 1.1, 3.6)
export const rushing = (e: number) => 1.5 * smoothstep(e, 0.1, 0.8) * (1 - smoothstep(e, 1.6, 3.4))

// Off the slope towards the player, up over the shoulder of the hill, and away into the sky.
const way = new T.CatmullRomCurve3(
  [
    [-0.5, 0, 4.6],
    [1.3, 9.9, 5.8],
    [4.6, 12.6, 3.6],
    [8, 15.4, -1.6],
    [10.2, 17, -6],
  ].map(([x, y, z]) => new T.Vector3(x, y, z)),
  false,
  'centripetal',
)
const off = 4.1,
  flight = 5.2

export function finale(hare: Leap, sun: T.Vector3, voice: Voice) {
  const u = hare.uniforms
  const dir = new T.Vector3()
  way.points[0]!.copy(hare.bed)
  let last = 0
  return {
    reset() {
      last = 0
      hare.show(false)
      u.lift.value = u.age.value = u.shine.value = 0
      sunAt(0, sun)
    },
    // Returns how far the chalk hare has left the hill.
    draw(e: number, t: number, still: boolean) {
      if (e < last) last = 0
      const passed = (a: number) => last < a && e >= a && !still
      sunAt(day(e), sun)
      // It trembles first, like anybody who has lain still for three thousand years.
      const tremble = smoothstep(e, 2.7, 3.5) * (1 - smoothstep(e, 3.7, 4))
      u.lift.value = Math.max(smoothstep(e, 3.7, 4.9), 0.03 * tremble * Math.abs(Math.sin(e * 21)))
      u.age.value = Math.max(0, e - 3.6)
      const f = Math.min(1, Math.max(0, (e - off) / flight)),
        // Slow to start, fast over the hill, and slower and slower in the sky.
        k = f * f * (6 - 8 * f + 3 * f * f)
      way.getPointAt(Math.min(1, k), u.seat.value)
      way.getTangentAt(Math.min(1, k), dir)
      u.lean.value =
        lerp(0, Math.atan2(dir.y, dir.x) * 0.62, smoothstep(f, 0.02, 0.2)) * (1 - 0.8 * smoothstep(f, 0.6, 1))
      u.size.value = lerp(1, 0.8, smoothstep(f, 0.2, 1))
      const gone = Math.max(0, e - off),
        late = Math.max(0, gone - 4.2)
      u.beat.value = still ? 0 : 1.12 * gone - 0.8 * (late - 0.8 * (1 - Math.exp(-late / 0.8)))
      u.going.value = still ? 0 : smoothstep(gone, 0, 0.7)
      if (!still) u.seat.value.y += 0.16 * smoothstep(f, 0.8, 1) * Math.sin(t * 0.7)
      u.clear.value = still ? 1 : smoothstep(e, 2.7, 3.2)
      u.shine.value = still ? 1.4 : Math.max(0, (e - 9) * 0.55)
      hare.show(e > 2.7)
      if (passed(3.75)) voice.leap()
      for (let i = 0; i < 5; i++) if (passed(6 + 0.3 * i)) voice.star(i)
      last = e
      return e > 3.7 ? u.lift.value : 0
    },
  }
}
