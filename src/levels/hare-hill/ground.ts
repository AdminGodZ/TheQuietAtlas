import site from './layout.json' with { type: 'json' }
import { clamp } from '../../world/motion.ts'
import { feet } from './circle.ts'
import { trails } from './rules.ts'

// The shape of the hill, as plain arithmetic. Everything that stands, grows or
// runs on it asks here for the height. art/hare-hill/land.py follows the same edge.
const { hypot, atan2, sin, cos, sqrt, exp, PI } = Math
export type Spot = readonly [number, number]
const { side, front, back, foot, rise, skirt, lobes } = site.hill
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
// A round bowl turned over, standing on a level apron.
const dome = (s: number) => (s < skirt ? (1 - (s / skirt) ** 2.2) ** 1.5 : 0)
// Dry valleys that the ice has cut into the flanks: bearing, breadth and depth.
const combe = (a: number, s: number) => {
  let deep = 0
  for (const [at, broad, down] of site.hill.combes as [number, number, number][]) {
    const off = atan2(sin(a - at), cos(a - at)) / broad
    deep += down * exp(-off * off)
  }
  return deep * ease(0.2, 0.5, s) * ease(0.92, 0.6, s)
}
const bare = (x: number, z: number) => {
  const s = share(x, z)
  return foot + rise * dome(s) - combe(atan2(x - middleX, z - middleZ), s)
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
  const out = ease(-0.05, 0.05, doorstep(x, z)) * ease(wide + 0.32, wide - 0.3, Math.abs(dx))
  return over + (floor - over) * out
}
export const pondLevel = bare(pondX, pondZ) - 0.12

// Generations of sheep have trodden level steps into the steep flanks. They leave
// out the picture in the middle, and whatever stands on the hill.
type Place = readonly [number, number]
const places = site.spots as unknown as Place[],
  gateways = (site.gates as unknown as (readonly [number, number, number] | null)[]).filter((g) => !!g)
const step = 0.6
// How strongly the steps show at a point, and where between two of them it lies.
export function terrace(x: number, z: number) {
  const s = share(x, z)
  let much = ease(0.24, 0.36, s) * ease(0.9, 0.8, s)
  const [ax, az, broad, deep] = site.hill.smooth as [number, number, number, number]
  if (much > 0) much *= ease(0.82, 1.08, hypot((x - ax) / broad, (z - az) / deep))
  const u = bare(x, z) / step + 0.3 * sin(x * 0.33 + z * 0.21) + 0.1 * sin(z * 0.8 - x * 0.45)
  return [much, u - Math.floor(u)] as const
}
// Everything that is built has levelled its own ground a little.
const pads = [
  ...places.map((p) => [...p, 0.5, 1.45, 0.72]),
  ...gateways.map(([x, z]) => [x, z, 0.9, 2.1, 0.55]),
  ...feet.map(([[x, z]]) => [x, z, 0.5, 1.25, 0.6]),
].map(([x, z, near, far, keep]) => {
  const e = 0.4,
    h = bare(x!, z!)
  const gx = (bare(x! + e, z!) - bare(x! - e, z!)) / (2 * e),
    gz = (bare(x!, z! + e) - bare(x!, z! - e)) / (2 * e)
  return [x!, z!, near!, far!, h, gx * keep!, gz * keep!] as const
})
export function ground(x: number, z: number) {
  let y = bare(x, z)
  const [much, f] = terrace(x, z)
  // A short steep riser and a long tread.
  if (much > 0) y += step * much * 0.84 * (ease(0, 0.46, f) - f)
  let sum = 0,
    all = 0
  for (const [px, pz, near, far, h, gx, gz] of pads) {
    const dx = x - px,
      dz = z - pz
    if (Math.abs(dx) > far || Math.abs(dz) > far) continue
    const w = ease(far, near, hypot(dx, dz))
    sum += w * (h + gx * dx + gz * dz)
    all += w
  }
  if (all > 0) y += (sum / all - y) * Math.min(1, all)
  y = warren(x, z, y)
  const water = hypot(x - pondX, z - pondZ)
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
