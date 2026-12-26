import { acts, along, beside, size, views } from './rules.ts'
import type { Three } from './space.ts'

// Where everything stands in the body of the island. Lengths in cells, heights in
// metres over the court. Each thing says what it is, which stone it is cut from
// and which season it belongs to; the slice decides how much of it is seen.
export interface Thing {
  name: string
  at: Three
  // Half its size, for boxes only.
  reach?: Three
  season: number
  stone: number
  size: number
  turn: number
  lift: number
  glow?: number
  // Things let into a wall: the direction the wall faces, and how wide they are.
  wall?: number
  wide?: number
}
export const seasons = ['Winter', 'Spring', 'Summer', 'Gold', 'Autumn'] as const
const centre = (c: number): Three => [along(c, 0) + 0.5, along(c, 1) + 0.5, along(c, 2) + 0.5]
const step = (x: number) => Math.max(0, Math.min(size - 1, Math.floor(x)))
export const thing = (name: string, at: Three, more: Partial<Thing> = {}): Thing => ({
  name,
  at,
  season: step(at[0]),
  stone: step(at[1]),
  size: 1,
  turn: 0,
  lift: 0,
  ...more,
})
// The same garden on every visit.
const chance = (...seed: number[]) => {
  let h = 2166136261
  for (const s of seed) h = Math.imul(h ^ (s + 17), 16777619)
  h ^= h >>> 13
  h = Math.imul(h, 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32
}
const others = (axis: number) => [0, 1, 2].filter((i) => i !== axis) as [number, number]
const spot = (axis: number, a: number, j: number, k: number): Three => {
  const [u, v] = others(axis)
  const p: Three = [0, 0, 0]
  p[axis] = a
  p[u] = j
  p[v] = k
  return p
}

// How high the middle of a round opening lies, and how far the two circles of a
// window stand apart.
export const openings = { gate: 1.06, window: 1.2, apart: 0.14, gateWide: 0.84, windowWide: 0.55 }
export const outside = 0.7
// Every row of a wall has one gate, two windows and two closed panels.
export const kindOf = (j: number, k: number) => (((k - 2 * (j - 2)) % 5) + 5) % 5

// Which cell of the wall at the back has the gate, in the row that is visible.
export function gateOf(view: number, hidden: number) {
  const [x, , h] = views[view]!
  return [0, 1, 2, 3, 4].find((i) => !(x < h ? kindOf(i, hidden) : kindOf(hidden, i)))!
}

// The long low branch of each great tree points away from the court.
const lean = [3.52, 3.44, 3.47, 0, 3.4]
function walls() {
  const list: Thing[] = []
  const deep = 0.15
  for (const axis of [0, 1, 2]) {
    for (let j = 0; j < size; j++)
      for (let k = 0; k < size; k++) {
        const at = spot(axis, size + outside, j + 0.5, k + 0.5)
        const kind = kindOf(j, k)
        const type = kind === 0 ? 2 : kind === 2 || kind === 3 ? 1 : 0
        list.push(
          thing(type ? 'WallOpen' : 'Wall', at, {
            reach: spot(axis, deep, 0.5, 0.5),
            // The browser cuts the openings: it needs their kind and the wall.
            season: type,
            size: axis,
          }),
        )
        const { gate, window, apart, gateWide, windowWide } = openings
        if (type === 2) list.push(thing('GateRing', at, { lift: gate, wall: axis, wide: gateWide }))
        if (type === 1)
          for (const [name, d] of [
            ['RoseRing', -apart],
            ['DewRing', apart],
          ] as const)
            list.push(
              thing(name, spot(axis, size + outside, j + 0.5 + d, k + 0.5 + d), {
                lift: window,
                wall: axis,
                wide: windowWide,
              }),
            )
      }
    // Two walls meet in the bed of an old tree. The open ends come down in steps.
    for (const next of others(axis)) {
      const last = 3 - axis - next
      for (let k = 0; k < size; k++) {
        const end: Three = [0, 0, 0]
        end[axis] = size + outside
        end[next] = -0.29
        end[last] = k + 0.5
        const reach: Three = [0, 0, 0]
        reach[axis] = reach[next] = 0.26
        reach[last] = 0.26
        list.push(thing('Pier', end, { reach }), thing('Bowl', end, { lift: 1.38 }))
        if (next < axis) continue
        const meet: Three = [0, 0, 0]
        meet[axis] = meet[next] = size + 0.5
        meet[last] = k + 0.5
        const box: Three = [0, 0, 0]
        box[axis] = box[next] = 0.495
        box[last] = 0.495
        const season = seasons[step(meet[0])]!
        list.push(
          thing('CornerBed', meet, { reach: box }),
          thing('CornerMoss', meet, { reach: box }),
          thing(season + 'Great', meet, {
            lift: 0.76,
            turn: lean[step(meet[0])]! + 0.2 * (k - 2),
            size: 0.97 + 0.04 * (k % 3),
          }),
        )
      }
    }
  }
  return list
}

export interface Hollow {
  at: Three
  y: number
  turn: number
}
// One hollow full of crystals and one stair for every row of an open side.
export const hollows: Hollow[] = []
function flanks() {
  const list: Thing[] = []
  for (const axis of [0, 1, 2])
    for (let k = 0; k < size; k++) {
      const j = (((3 * k + (axis === 1 ? 1 : 2)) % 5) + 5) % 5
      const at = spot(axis, -0.81, j + 0.5, k + 0.5)
      hollows.push({ at, y: -1.56, turn: axis })
      list.push(
        thing(['GeodeRose', 'GeodeMoss', 'GeodeSmoke'][(k + axis) % 3]!, at, {
          lift: -1.56,
          wall: axis,
          wide: -0.92,
        }),
      )
      if (!axis) continue
      const s = (((3 * k + 3) % 5) + 5) % 5
      list.push(
        thing('Stair', spot(axis, -0.97 - 0.625, s + 0.5, k + 0.5), {
          reach: spot(axis, 0.625, 0.435, 0.435),
        }),
      )
    }
  // The water leaves shells on the lowest step.
  for (const axis of [0, 1, 2])
    for (let k = 0; k < size; k++)
      for (let n = 0; n < 3; n++) {
        const j = -0.9 + 6.4 * chance(axis, k, n, 40)
        const at = spot(axis, -1.32, j, k + 0.5)
        list.push(
          thing('Tide' + 'ABC'[(k + n) % 3]!, at, {
            lift: -3.2,
            turn: 6.28 * chance(axis, k, n, 41),
            size: 0.9 + 0.5 * chance(axis, k, n, 42),
          }),
        )
      }
  return list
}
const around = [...walls(), ...flanks()]

// The planters are the walls of the puzzle, so what grows on them stays low. A
// small tree stands only where nothing lies behind it, whichever way one looks.
export function grown(act: number) {
  const { walls, seals } = acts[act]!
  const list: Thing[] = []
  walls.forEach((wall, c) => {
    const at = centre(c)
    const [x, y, h] = at.map(step) as Three
    const r = (n: number) => chance(x, y, h, n)
    const turn = r(1) * Math.PI * 2
    if (!wall) {
      if (!seals.includes(c)) list.push(thing('Paver' + 'ABC'[Math.floor(r(2) * 3)]!, at, { turn }))
      return
    }
    const reach: Three = [0.5, 0.5, 0.5]
    const name = seasons[x]!
    const free = [0, 1, 2].every((axis) => {
      const b = beside(c, axis, 1)
      return b < 0 || walls[b]
    })
    const pick = r(3)
    if (!free && pick > 0.86) {
      list.push(thing('Basin', at, { reach }))
      return
    }
    list.push(thing('Planter', at, { reach }), thing(name + 'Bed', at, { reach, turn: r(4) < 0.5 ? 0 : 1 }))
    const lift = x === 0 ? 0.95 : 0.9
    if (free && pick < 0.7) list.push(thing(name + 'Tree', at, { turn, lift, size: 1.15 + 0.25 * r(5) }))
    else if (pick < 0.46) list.push(thing(name + 'Plant', at, { turn, lift, size: 0.85 + 0.3 * r(5) }))
    else if (pick < 0.66)
      list.push(
        thing(r(6) < 0.55 ? 'CragA' : 'CragB', at, { turn, lift: lift - 0.03, size: 0.82 + 0.25 * r(5) }),
      )
  })
  return [...around, ...list]
}
// What moves, and the seals, which shine once they carry what they wait for. A
// lantern on its way is somewhere between two cells.
export function lit(act: number, lanterns: readonly Three[]) {
  const seals = acts[act]!.seals.map(centre)
  const near = (a: Three, b: Three) => Math.max(...a.map((v, i) => Math.abs(v - b[i]!)))
  const home = (a: Three, list: readonly Three[]) =>
    list.reduce((most, b) => Math.max(most, 1 - 2.5 * near(a, b)), 0)
  return [
    ...lanterns.map((at) => thing('Lantern', at, { glow: 0.8 + 0.2 * home(at, seals) })),
    ...seals.map((at) => thing('Seal', at, { glow: home(at, lanterns) })),
  ]
}
