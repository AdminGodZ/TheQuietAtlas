import * as T from 'three'
import { facing, gates, middle, reach, squares } from './gates.ts'
import { beyond } from './rules.ts'
import site from './layout.json' with { type: 'json' }

// Where the ground is, and the way from one square to the next. The stairs are
// the ones the model was built from.
type Flight = [number, number, number, number, number, number, string]
const flights = site.stairs as Flight[]

const flight = (x: number, z: number) =>
  flights.find(([x0, x1, z0, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1)
function climb([x0, x1, z0, z1, low, high, to]: Flight, x: number, z: number) {
  const steps = Math.round((high - low) / 0.2)
  const share = to === '-z' ? (z1 - z) / (z1 - z0) : (x1 - x) / (x1 - x0)
  return { share: Math.min(1, Math.max(0, share)), rise: (high - low) / steps, steps, low }
}
function flat(x: number, z: number) {
  for (const { box, y } of squares) if (x >= box[0] && x <= box[1] && z >= box[2] && z <= box[3]) return y
  // The passages under the arcades belong to the upper square.
  let near = 9,
    y = 0.9
  for (const { at, axis, bays, pitch } of gates) {
    const along = axis === 'x' ? z - at[2] : x - at[0],
      off = axis === 'x' ? x - at[0] : z - at[2]
    const d = Math.hypot(Math.max(0, Math.abs(along) - (bays * pitch) / 2 - 0.3), off)
    if (d < near) [near, y] = [d, at[1]]
  }
  return y
}
// The top of whatever one would stand on here.
export function ground(x: number, z: number) {
  const f = flight(x, z)
  if (!f) return flat(x, z)
  const { share, rise, steps, low } = climb(f, x, z)
  return low + rise * Math.min(steps, Math.floor(share * steps) + 1)
}
// Something long lies over the edges of the steps, and a body glides past them.
export function slope(x: number, z: number, over = 1) {
  const f = flight(x, z)
  if (!f) return flat(x, z)
  const { share, rise, steps, low } = climb(f, x, z)
  return low + Math.min(rise * steps, rise * (share * steps + over))
}

// Which way leads out of an arcade on the side of a square.
export function outward(arch: number, at: number) {
  const n = new T.Vector2(...facing(arch))
  return n.multiplyScalar(Math.sign(reach(arch, ...middle(at))))
}
// The middle of an opening. An arcade with two offers the one on the way, but
// not the one with the basin of the fountain right behind it.
const [basinX, , basinZ] = site.fountain as [number, number, number]
export function opening(arch: number, from: T.Vector2, to: T.Vector2) {
  const { at, axis, bays, pitch } = gates[arch]!
  let best = new T.Vector2(),
    least = Infinity
  for (let k = 0; k < bays; k++) {
    const off = (k - (bays - 1) / 2) * pitch
    const p = new T.Vector2(at[0] + (axis === 'x' ? 0 : off), at[2] + (axis === 'x' ? off : 0))
    const basin = Math.max(0, 2.4 - Math.hypot(p.x - basinX, p.y - basinZ))
    const d = p.distanceTo(from) + p.distanceTo(to) + 9 * basin
    if (d < least) [best, least] = [p, d]
  }
  return best
}
// Straight away from an opening until the stairs in front of it are over.
export function clear(gate: T.Vector2, way: T.Vector2) {
  let d = 0.55
  while (flight(gate.x + way.x * d, gate.y + way.y * d) && d < 4) d += 0.05
  return gate.clone().addScaledVector(way, Math.max(0.95, d + 0.1))
}

export interface Path {
  long: number
  // How far along the arch is, and which one.
  gate: number
  arch: number
  place: (s: number, out: T.Vector2) => T.Vector2
}
export function path(arch: number, at: number, from: T.Vector2): Path {
  const to = beyond(arch, at)
  const end = new T.Vector2(...squares[to]!.stand)
  const gate = opening(arch, from, end)
  const near = clear(gate, outward(arch, at)),
    far = clear(gate, outward(arch, to))
  // Halfway bits keep the line straight while it goes through the wall.
  const bend = (n: number) =>
    site.bends.filter((b) => b.arch === arch && b.square === n).map((b) => new T.Vector2(b.at[0], b.at[1]))
  const stops = [
    from,
    ...bend(at),
    near,
    near.clone().lerp(gate, 0.6),
    gate,
    far.clone().lerp(gate, 0.6),
    far,
    ...bend(to),
    end,
  ]
  const line = new T.CatmullRomCurve3(
    stops.map((p) => new T.Vector3(p.x, 0, p.y)),
    false,
    'centripetal',
  )
  const count = 160
  const p = new T.Vector3()
  const points = Array.from({ length: count + 1 }, (_, i) => {
    line.getPoint(i / count, p)
    return new T.Vector2(p.x, p.z)
  })
  const run = [0]
  points.forEach((q, i) => i && run.push(run[i - 1]! + q.distanceTo(points[i - 1]!)))
  let closest = 0
  points.forEach((q, i) => {
    if (q.distanceTo(gate) < points[closest]!.distanceTo(gate)) closest = i
  })
  return {
    long: run[count]!,
    gate: run[closest]!,
    arch,
    place(s, out) {
      let i = 1
      while (i < count && run[i]! < s) i++
      const a = run[i - 1]!,
        b = run[i]!
      return out.lerpVectors(points[i - 1]!, points[i]!, Math.min(1, Math.max(0, (s - a) / (b - a || 1))))
    },
  }
}
