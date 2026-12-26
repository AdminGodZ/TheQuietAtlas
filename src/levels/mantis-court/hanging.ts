import { Vector3 } from 'three'
import { sequence } from '../../world/random.ts'
import site from './layout.json' with { type: 'json' }
import { courts, type Stem } from './rules.ts'
import { rooms } from './house.ts'
import { pad, shapes, stands } from './stands.ts'

// How the plants of a court hang. The drawing in layout.json is the shape with
// every stem in place. When something is cut, the rest gives a little, leans
// towards what still carries it and settles.
type Point = [number, number, number]
export interface Court {
  columns: number
  stems: Stem[]
  nodes: Map<number, Point>
}
export const plants: Court[] = courts.map((c, i) => ({
  ...c,
  nodes: new Map(Object.entries(site.courts[i]!.nodes).map(([k, p]) => [Number(k), p as Point])),
}))
export const holds = (court: number, node: number) => node < plants[court]!.columns

// How many stems lie between a knot and the nearest rib, and with it which end of a
// stem is the upper one: where it is cut and where it grows from.
export const steps = plants.map(({ columns, stems }) => {
  const far = new Map<number, number>()
  for (let i = 0; i < columns; i++) far.set(i, 0)
  for (const at of far.keys())
    for (const [a, b] of stems)
      for (const [p, q] of [
        [a, b],
        [b, a],
      ] as const)
        if (p === at && !far.has(q)) far.set(q, far.get(at)! + 1)
  return far
})
export function upper(court: number, stem: number) {
  const [a, b] = plants[court]!.stems[stem]!,
    far = steps[court]!
  const d = far.get(a)! - far.get(b)! || plants[court]!.nodes.get(b)![1] - plants[court]!.nodes.get(a)![1]
  return d <= 0 ? 0 : 1
}

interface Link {
  a: number
  b: number
  length: number
  give: number
}
// Distances along the stems hold firmly. Those across a knot keep its angles.
const links = plants.map(({ stems, nodes }) => {
  const far = (a: number, b: number) => Math.hypot(...nodes.get(a)!.map((x, k) => x - nodes.get(b)![k]!))
  const firm = stems.map(([a, b], i) => ({ a, b, length: far(a, b), give: 1, by: [i] }))
  const soft: typeof firm = []
  stems.forEach(([a, b], i) =>
    stems.slice(0, i).forEach(([c, d], j) => {
      const joint = [a, b].find((n) => n === c || n === d)
      if (joint === undefined) return
      const p = a === joint ? b : a,
        q = c === joint ? d : c
      soft.push({ a: p, b: q, length: far(p, q), give: 0.16, by: [i, j] })
    }),
  )
  return [...firm, ...soft]
})

function relax(court: number, left: number) {
  const { columns, stems, nodes } = plants[court]!
  const at = new Map<number, Point>()
  stems.forEach(([a, b], i) => {
    if (left & (1 << i)) for (const n of [a, b]) at.set(n, [...nodes.get(n)!])
  })
  const active: Link[] = links[court]!.filter((l) => l.by.every((i) => left & (1 << i)))
  for (let k = 0; k < 160; k++) {
    for (const [n, p] of at) {
      if (n < columns) continue
      const home = nodes.get(n)!
      p[1] -= 0.012
      for (let j = 0; j < 3; j++) p[j]! += (home[j]! - p[j]!) * 0.012
    }
    for (const { a, b, length, give } of active) {
      const p = at.get(a)!,
        q = at.get(b)!
      const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]
      const now = Math.hypot(...d) || 1
      const wa = a < columns ? 0 : 1,
        wb = b < columns ? 0 : 1
      if (!(wa + wb)) continue
      const pull = (((now - length) / now) * give) / (wa + wb)
      for (let j = 0; j < 3; j++) {
        p[j]! += d[j]! * pull * wa
        q[j]! -= d[j]! * pull * wb
      }
    }
  }
  return at
}
const entire = plants.map(({ stems }, c) => relax(c, (1 << stems.length) - 1))
// Where every knot rests while the stems in "left" are still there.
export function settled(court: number, left: number) {
  const { nodes } = plants[court]!
  const now = relax(court, left)
  for (const [n, p] of now) {
    const home = nodes.get(n)!,
      full = entire[court]!.get(n)!
    for (let j = 0; j < 3; j++) p[j]! += home[j]! - full[j]!
  }
  return now
}

export type Curve = [Vector3, Vector3, Vector3, Vector3]
export const curve = (): Curve => [new Vector3(), new Vector3(), new Vector3(), new Vector3()]
const way = new Vector3(),
  side = new Vector3()
const bows = plants.map(({ stems, nodes }, c) => {
  const random = sequence(1200 + 7 * c)
  const { u, n, site } = rooms[c]!
  const at = (k: number) => site(...(nodes.get(k) as Point))
  return stems.map(([a, b]) => {
    const [p, q, r, s] = [random() - 0.5, random() - 0.5, random() - 0.5, random() - 0.5]
    way.copy(at(b!)).sub(at(a!)).normalize()
    const level = Math.abs(way.dot(u))
    // Level stems sag, upright ones sway aside. Which way is settled once, so that
    // a stem that swings through the plumb line does not jump to its other side.
    const under = side.crossVectors(way, n).y > 0 ? -1 : 1
    return { q, r, s, bend: (0.1 + 0.1 * level) * under * (level > 0.5 ? 1 : Math.sign(p) || 1) }
  })
})
// A living line between two knots, written into "to".
export function bow(court: number, stem: number, a: Vector3, b: Vector3, to: Curve = curve()) {
  const { n } = rooms[court]!
  const { q, r, s, bend } = bows[court]![stem]!
  way.copy(b).sub(a)
  const length = way.length()
  side.crossVectors(way.divideScalar(length || 1), n).normalize()
  const off = (p: Vector3, k: number, lean: number, deep: number) =>
    p
      .lerpVectors(a, b, k)
      .addScaledVector(side, length * (bend + 0.17 * lean))
      .addScaledVector(n, length * 0.24 * deep)
  off(to[1], 0.32, q, r)
  off(to[2], 0.68, -q, s)
  to[0].copy(a)
  to[3].copy(b)
  return to
}

export interface Rest {
  curve: Curve
  drop: Vector3
}
// Where a stem that fell comes to rest among the lilies. The places are spread
// out ahead of time, so the pieces never pile up.
const beds = [
  { wide: 2.5, near: 2.05, far: -1.75, low: 0.035 },
  { wide: 2.7, near: 2.2, far: -1.9, low: 0.035 },
  { wide: 3.6, near: 3.7, far: -3, low: 0.035 },
]
export const afloat: Rest[][] = plants.map(({ stems, nodes }, c) => {
  const random = sequence(3407 + 11 * c)
  const { wide, near, far, low } = beds[c]!,
    stand = stands[c]!
  const spots = stems.map(([a, b]) => {
    const p = nodes.get(a)!,
      q = nodes.get(b)!
    return {
      u: Math.max(-wide, Math.min(wide, (p[0] + q[0]) / 2 + 1.4 * (random() - 0.5))),
      s: far + (near - far) * random(),
      turn: 2 * Math.PI * random(),
      half: Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / 2,
    }
  })
  const inside = (p: (typeof spots)[number]) => {
    p.u = Math.max(-wide, Math.min(wide, p.u))
    p.s = Math.max(far, Math.min(near, p.s))
    // The dome is round.
    const r = Math.hypot(p.u, p.s)
    if (c === 2 && r > 4.1) {
      p.u *= 4.1 / r
      p.s *= 4.1 / r
    }
    // Nothing falls where the mantis stands.
    for (const { u: a, s: b, size } of shapes.map((k) => stand[k])) {
      const u = p.u - a,
        s = p.s - b,
        d = Math.hypot(u, s) || 1,
        clear = pad * size + 0.6
      if (d < clear) {
        p.u += (u / d) * (clear - d)
        p.s += (s / d) * (clear - d)
      }
    }
  }
  for (let k = 0; k < 220; k++)
    for (const p of spots) {
      for (const q of spots) {
        if (p === q) continue
        for (const e of [-0.6, 0.6])
          for (const f of [-0.6, 0.6]) {
            const x = p.u + Math.cos(p.turn) * p.half * e - q.u - Math.cos(q.turn) * q.half * f,
              z = p.s + Math.sin(p.turn) * p.half * e - q.s - Math.sin(q.turn) * q.half * f
            const d = Math.hypot(x, z) || 1
            if (d > 0.72) continue
            const push = (0.06 * (0.72 - d)) / d
            p.u += x * push
            p.s += z * push
            p.turn += 0.05 * push * e * (-Math.sin(p.turn) * x + Math.cos(p.turn) * z)
          }
      }
      inside(p)
    }
  const room = rooms[c]!
  return spots.map(({ u, s, turn, half }) => {
    const way = new Vector3().addScaledVector(room.u, Math.cos(turn)).addScaledVector(room.n, Math.sin(turn))
    const across = new Vector3(-way.z, 0, way.x)
    const middle = room.site(u, low, s)
    const at = (k: number, off: number, y: number) =>
      middle
        .clone()
        .addScaledVector(way, k * half)
        .addScaledVector(across, off * half)
        .setY(low + y)
    const w = 0.5 * (random() - 0.5) + 0.3 * Math.sign(random() - 0.5)
    return {
      curve: [
        at(-0.95, 0, 0),
        at(-0.35, w, 0.012),
        at(0.35, w * (0.9 * random() - 0.2), 0.012),
        at(0.95, 0, 0),
      ],
      drop: across
        .clone()
        .multiplyScalar(random() < 0.5 ? -1 : 1)
        .setY(-0.16)
        .normalize(),
    }
  })
})
