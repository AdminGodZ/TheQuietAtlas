import { clamp } from '../../world/motion'
import { ground, spots, tracks, trailBetween } from './ground'
import { places, stones, type Nights } from './rules'
import { seatTop } from './stones'

// Where every hare of a night is at any moment, as plain arithmetic. The hour runs
// from 0 to 11 and may lie between two beats, forwards as well as backwards.
export type Stance = {
  x: number
  y: number
  z: number
  yaw: number
  // How far into a run it is, from 0 to 1, or -1 while it sits.
  run: number
  // Position within one bound, and the height of the bound at this moment.
  bound: number
  air: number
  place: number
}
const { hypot, atan2, sin, cos, PI } = Math
const smooth = (u: number) => u * u * (3 - 2 * u)
const ramp = (a: number, b: number, x: number) => smooth(clamp((x - a) / (b - a), 0, 1))

export const placeAt = (run: readonly number[], k: number) => run[clamp(k, 0, run.length - 1)]!
export const top = (place: number) => (stones.includes(place) ? seatTop : 0)

// Several can share a place. They move together without touching.
const seats = [
  [[0, 0]],
  [
    [0.31, 0.02],
    [-0.31, -0.02],
  ],
  [
    [0, 0.2],
    [-0.42, -0.14],
    [0.42, -0.14],
  ],
  [
    [0.3, 0.2],
    [-0.3, 0.2],
    [0.44, -0.3],
    [-0.44, -0.3],
  ],
  [
    [0, 0.26],
    [0.5, 0.04],
    [-0.5, 0.04],
    [0.27, -0.42],
    [-0.27, -0.42],
  ],
] as const
function seat(s: Nights, hare: number, k: number) {
  const place = placeAt(s[hare]!, k)
  const here = s.flatMap((r, i) => (placeAt(r, k) === place ? [i] : []))
  // The latest hare sits in front, the ghosts make room for it.
  const [x, z] = seats[here.length - 1]![here.length - 1 - here.indexOf(hare)]!
  // At the burrow, where a touch calls one of them back, there is room between them.
  const tight = top(place) ? 0.86 : place ? 1 : 1.55
  return [x * tight, z * tight] as const
}
const lines = tracks.map((line) => {
  const at = [0]
  for (let i = 1; i < line.length; i++)
    at.push(at[i - 1]! + hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]))
  return { line, at, long: at.at(-1)! }
})
export function between(a: number, b: number) {
  const id = trailBetween(a, b),
    { line, at, long } = lines[id]!
  const [x0, z0] = spots[a]!
  const turned = hypot(line[0]![0] - x0, line[0]![1] - z0) > 0.05
  return {
    id,
    long,
    at(metres: number) {
      const want = clamp(turned ? long - metres : metres, 0, long)
      let j = Math.min(line.length - 2, Math.floor((want / long) * (line.length - 1)))
      while (j > 0 && at[j]! > want) j--
      while (j < line.length - 2 && at[j + 1]! < want) j++
      const f = (want - at[j]!) / (at[j + 1]! - at[j]! || 1)
      const [x, z] = line[j]!,
        [u, w] = line[j + 1]!
      const yaw = turned ? atan2(x - u, z - w) : atan2(u - x, w - z)
      return { x: x + (u - x) * f, z: z + (w - z) * f, yaw }
    },
  }
}
const turnTo = (a: number, b: number, f: number) => a + atan2(sin(b - a), cos(b - a)) * f

// A sitting hare looks where it will run next, but never quite away from the player.
function gaze(s: Nights, hare: number, k: number) {
  const run = s[hare]!,
    place = placeAt(run, k)
  let next = place
  for (let j = k + 1; j < run.length && next === place; j++) next = run[j]!
  const [x] = spots[place]!
  if (next === place) return (x > 0.5 ? -0.62 : 0.62) * (place === places - 1 ? 0.5 : 1)
  const yaw = between(place, next).at(0.4).yaw
  return Math.abs(yaw) > 1.15 ? Math.sign(yaw) * (1.15 + 0.12 * (Math.abs(yaw) - 1.15)) : yaw
}
export const bounds = (long: number) => Math.max(2, Math.round(long / 1.25))
export function stance(s: Nights, hare: number, hour: number): Stance {
  const run = s[hare]!,
    k = Math.floor(clamp(hour, 0, 11) + 1e-6),
    f = clamp(hour - k, 0, 1)
  const a = placeAt(run, k),
    b = placeAt(run, k + 1)
  const [ax, az] = seat(s, hare, k),
    [bx, bz] = seat(s, hare, k + 1)
  const [px, pz] = spots[a]!
  if (a === b || f < 1e-4) {
    const go = a === b ? smooth(f) : 0
    const x = px + ax + (bx - ax) * go,
      z = pz + az + (bz - az) * go
    const yaw = turnTo(gaze(s, hare, k), gaze(s, hare, a === b ? k + 1 : k), go)
    return {
      x,
      y: top(a) ? ground(px, pz) + top(a) : ground(x, z),
      z,
      yaw,
      run: -1,
      bound: 0,
      air: 0,
      place: a,
    }
  }
  const way = between(a, b)
  // Off at once, evenly over the hill, and a soft landing.
  const u = f < 0.14 ? (f * f) / 0.28 : f > 0.8 ? 1 - ((1 - f) ** 2 / 0.4) * 0.985 : f - 0.07
  const share = clamp(u / (f > 0.8 ? 1 : 0.97), 0, 1)
  const gone = share * way.long
  const at = way.at(gone)
  const mix = smooth(share)
  const x = at.x + ax + (bx - ax) * mix,
    z = at.z + az + (bz - az) * mix
  const n = bounds(way.long)
  const beat = (share * n) % 1
  const rise = sin(PI * beat) ** 0.85
  const lift = top(a) * (1 - ramp(0.25, 1.05, gone)) + top(b) * ramp(way.long - 1.05, way.long - 0.25, gone)
  const settle = ramp(0, 0.1, f) * ramp(1, 0.9, f)
  const yaw = turnTo(
    turnTo(gaze(s, hare, k), at.yaw, ramp(0, 0.12, f)),
    gaze(s, hare, k + 1),
    ramp(0.88, 1, f),
  )
  const air = (0.34 + 0.06 * (hare % 3)) * rise * settle
  return { x, y: ground(x, z) + lift + air, z, yaw, run: f, bound: beat, air, place: f < 0.5 ? a : b }
}
