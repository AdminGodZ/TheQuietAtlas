import site from './layout.json' with { type: 'json' }
import { clamp } from '../../world/motion.ts'
import { trails } from './rules.ts'

// The shape of the hill, as plain arithmetic. Everything that stands, grows or
// runs on it asks here for the height. art/hare-hill/land.py follows the same edge.
const { hypot, atan2, sin, cos, sqrt, PI } = Math
export type Spot = readonly [number, number]
const { side, front, back, foot, rise, lobes } = site.hill
export const [middleX, middleZ] = site.hill.at as [number, number]
export { foot }

const ease = (a: number, b: number, x: number) => {
  const u = clamp((x - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}
// How far the turf reaches in a direction. Zero looks to the front.
export function edge(a: number) {
  const x = sin(a),
    z = cos(a)
  let k = 1
  for (const [size, count, phase] of lobes as [number, number, number][]) k += size * sin(count * a + phase)
  return k / sqrt((x / side) ** 2 + (z / (z > 0 ? front : back)) ** 2)
}
// 0 on the crown, 1 at the edge of the cliff.
export const share = (x: number, z: number) =>
  hypot(x - middleX, z - middleZ) / edge(atan2(x - middleX, z - middleZ))

const [pondX, pondZ, pondSize] = site.pond as [number, number, number]
const dome = (s: number) => (s < 1 ? (1 - s ** 2.25) ** 1.75 : 0)
const bare = (x: number, z: number) => {
  const s = share(x, z)
  // Long shallow folds, as the rain leaves them in chalk country.
  const fold = 0.2 * sin(x * 0.52 + 0.9 * sin(z * 0.3)) * ease(0.3, 0.6, s) * ease(1, 0.8, s)
  return foot + rise * dome(s) + fold
}
// The burrow lies under a low mound at the foot of the hill, open to the front.
const { lip, wide, floor, mound } = site.burrow as {
  lip: [number, number]
  wide: number
  floor: number
  mound: number
}
export const den = { x: lip[0], z: lip[1], wide, floor }
// How far a point lies in front of the edge of its roof.
export const doorstep = (x: number, z: number) => z - lip[1] + 0.16 * ((x - lip[0]) / 1.5) ** 2
function warren(x: number, z: number, y: number) {
  const dx = x - lip[0]
  if (Math.abs(dx) > 5 || z < 6) return y
  const over = y + mound * Math.exp(-((dx / 1.9) ** 2) - ((z - lip[1] + 0.4) / 1.15) ** 2)
  const out = ease(-0.05, 0.05, doorstep(x, z)) * ease(wide + 0.75, wide - 0.15, Math.abs(dx))
  return over + (floor - over) * out
}
export const pondLevel = bare(pondX, pondZ) - 0.12

// Generations of sheep have trodden narrow steps into the steep flanks.
function steps(x: number, z: number, h: number, s: number) {
  const where = ease(6.2, 9.4, Math.abs(x - 0.4)) * ease(0.32, 0.5, s) * ease(0.93, 0.74, s)
  if (where <= 0) return 0
  const u = h / 0.44 + 0.55 * sin(x * 0.71 + z * 0.37) + 0.3 * sin(z * 1.13 - x * 0.4),
    f = u - Math.floor(u)
  return 0.062 * where * ((f < 0.3 ? f / 0.3 : (1 - f) / 0.7) - 0.5)
}
export function ground(x: number, z: number) {
  const s = share(x, z),
    h = bare(x, z)
  const water = hypot(x - pondX, z - pondZ)
  let y = warren(x, z, h + steps(x, z, h, s))
  if (water < pondSize + 2.6) {
    // A round basin with a low lip, puddled with clay and chalk.
    const bowl =
      pondLevel + 0.13 * ease(pondSize - 0.12, pondSize + 0.32, water) - 0.4 * ease(pondSize, 0, water)
    y += (bowl - y) * ease(pondSize + 2.6, pondSize + 0.3, water)
  }
  return y
}
export function slope(x: number, z: number, e = 0.06) {
  return [
    (ground(x + e, z) - ground(x - e, z)) / (2 * e),
    (ground(x, z + e) - ground(x, z - e)) / (2 * e),
  ] as const
}

export const spots = site.spots as unknown as Spot[]
export const gates = site.gates as unknown as (readonly [number, number, number] | null)[]

// An even run of points through a few knots. Extra columns come along.
export function thread(knots: readonly (readonly number[])[], gap: number) {
  const k = [
    knots[0]!.map((a, i) => 2 * a - knots[1]![i]!),
    ...knots,
    knots.at(-1)!.map((a, i) => 2 * a - knots.at(-2)![i]!),
  ]
  const raw: number[][] = []
  for (let i = 1; i < k.length - 2; i++)
    for (let j = 0; j < 24; j++) {
      const f = j / 24
      raw.push(
        k[i]!.map((b, m) => {
          const a = k[i - 1]![m]!,
            c = k[i + 1]![m]!,
            d = k[i + 2]![m]!
          return (
            0.5 *
            (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)
          )
        }),
      )
    }
  raw.push([...knots.at(-1)!])
  const at = [0]
  for (let i = 1; i < raw.length; i++)
    at.push(at[i - 1]! + hypot(raw[i]![0]! - raw[i - 1]![0]!, raw[i]![1]! - raw[i - 1]![1]!))
  const count = Math.max(2, Math.ceil(at.at(-1)! / gap))
  const even: number[][] = []
  let j = 0
  for (let i = 0; i <= count; i++) {
    const want = (at.at(-1)! * i) / count
    while (j < at.length - 2 && at[j + 1]! < want) j++
    const f = clamp((want - at[j]!) / (at[j + 1]! - at[j]! || 1), 0, 1)
    even.push(raw[j]!.map((a, m) => a + (raw[j + 1]![m]! - a) * f))
  }
  return even
}

// The way a gate looks, down the hill and more or less towards the player.
export const facing = (yaw: number): Spot => [sin((yaw * PI) / 180), cos((yaw * PI) / 180)]
// Each path winds through the middle of its gate, straight on.
export const tracks = trails.map(([a, b], i) => {
  const A = spots[a]!,
    B = spots[b]!,
    gate = gates[i],
    bend = site.bends[i] as Spot | null | undefined
  if (!gate) return thread(bend ? [A, bend, B] : [A, B], 0.1) as [number, number][]
  const [x, z, yaw] = gate
  let [dx, dz] = facing(yaw)
  if ((B[0] - A[0]) * dx + (B[1] - A[1]) * dz < 0) [dx, dz] = [-dx, -dz]
  const r = 0.72
  return thread([A, [x - r * dx, z - r * dz], [x, z], [x + r * dx, z + r * dz], B], 0.1) as [number, number][]
})
export const trailBetween = (a: number, b: number) =>
  trails.findIndex(([p, q]) => (p === a && q === b) || (p === b && q === a))

// The night wind parts around the crown and closes again behind it, like water
// around a stone. "Along" and "across" are coordinates of that stream, and the
// grass, its stripes and the gusts all follow it. turf.ts repeats this in GLSL.
export const tilt = 0.3
export function stream(x: number, z: number): Spot {
  const px = x - middleX,
    pz = z - middleZ
  const u = px * cos(tilt) + pz * sin(tilt),
    v = pz * cos(tilt) - px * sin(tilt)
  const k = 20 / (u * u + v * v + 26)
  return [u * (1 + k) + 0.5 * sin(v * 0.6), v * (1 - k) + 0.42 * sin(u * 0.43 + 1) + 0.16 * sin(u * 1.1)]
}
export function lie(x: number, z: number): Spot {
  const e = 0.03
  const dx = stream(x + e, z)[1] - stream(x - e, z)[1],
    dz = stream(x, z + e)[1] - stream(x, z - e)[1],
    l = hypot(dx, dz) || 1
  // Along the lines of equal "across", with the wind.
  return [dz / l, -dx / l]
}
