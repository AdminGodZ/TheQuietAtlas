import { Vector3 } from 'three'
import { clamp } from '../../world/motion.ts'
import { glide } from '../../world/isles/travel.ts'
import site from './layout.json' with { type: 'json' }

const { sin, cos, atan2, PI, sqrt } = Math
const mix = (a: number, b: number, f: number) => a + (b - a) * f
const soft = (f: number) => glide(clamp(f, 0, 1))

export const seats = site.houses.map(({ at, yaw, ledge }) => {
  const out = new Vector3(sin(yaw), 0, cos(yaw))
  const seat = new Vector3(at[0], ledge + 0.02, at[2]).addScaledVector(out, 0.5)
  return { seat, out, yaw }
})
// A hop clears the rim of the ledge.
const hop = 0.38
// A wide loop leads around the whole hollow, outside the trees. Each house has
// a straight lane from its ledge to the loop. Whoever moves takes both lanes
// and the shorter way round, so nobody ever flies through a cap.
const middle = { x: 0, z: -1.6, a: 13.4, b: 7.3 }
type Track = { lift: number; wide: number }
const tracks: Track[] = [
  { lift: 5.5, wide: 1 },
  { lift: 7.1, wide: 1.09 },
]
function lane({ seat, out }: (typeof seats)[number], { wide }: Track) {
  const [a, b] = [middle.a * wide, middle.b * wide]
  const x = (seat.x - middle.x) / a,
    z = (seat.z - middle.z) / b,
    u = out.x / a,
    w = out.z / b
  const p = u * u + w * w,
    q = x * u + z * w,
    r = x * x + z * z - 1
  const length = (sqrt(q * q - p * r) - q) / p
  return { length, angle: atan2(x + u * length, z + w * length) }
}
export function trip(from: number, to: number, kind: number) {
  const track = tracks[kind]!
  const start = seats[from]!,
    end = seats[to]!
  const a = lane(start, track),
    b = lane(end, track)
  const turn = atan2(sin(b.angle - a.angle), cos(b.angle - a.angle))
  // Even steps along an ellipse are close enough at walking pace.
  const around = (Math.abs(turn) * track.wide * (middle.a + middle.b)) / 2
  const length = a.length + around + b.length
  const along = ({ seat, out }: typeof start, d: number, whole: number, p: Vector3) => {
    p.copy(seat).addScaledVector(out, d)
    p.y = mix(seat.y + hop * soft(d / 0.36), track.lift, soft((d - 0.75) / (whole - 0.75)))
    return p
  }
  return {
    length,
    at(u: number, p = new Vector3()) {
      const s = length * (0.35 * u + 0.65 * glide(u))
      if (s < a.length) return along(start, s, a.length, p)
      if (s > a.length + around) return along(end, length - s, b.length, p)
      const angle = a.angle + (turn * (s - a.length)) / around
      return p.set(
        middle.x + middle.a * track.wide * sin(angle),
        track.lift + 0.12 * sin((PI * (s - a.length)) / around),
        middle.z + middle.b * track.wide * cos(angle),
      )
    },
  }
}
export const seconds = (length: number) => 0.75 + 0.045 * length
