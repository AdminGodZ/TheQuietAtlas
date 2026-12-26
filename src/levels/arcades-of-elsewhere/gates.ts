import { arches } from './rules.ts'
import site from './layout.json' with { type: 'json' }

// The measures of the twelve arcades. The rules say which of them are low.
interface Gate {
  at: [number, number, number]
  axis: 'x' | 'z'
  bays: number
  pitch: number
  half: number
  spring: number
  top: number
}
export const gates = (site.gates as Gate[]).map((g, i) =>
  // The two at the back of the middle square share one long wall with its own height.
  arches[i]!.low ? { ...g, ...site.low, top: i === 0 || i === 2 ? g.top : site.low.top } : g,
)
// How much of every arcade answers to a finger, from its floor upwards.
export const tall = 2.9
export type Square = {
  box: [number, number, number, number]
  y: number
  stand: [number, number]
  turn: number
  plinth: [number, number]
}
export const squares = site.squares as Square[]
export const middle = (n: number) => {
  const [x0, x1, z0, z1] = squares[n]!.box
  return [(x0 + x1) / 2, (z0 + z1) / 2] as const
}
export const facing = (i: number): [number, number] => (gates[i]!.axis === 'x' ? [1, 0] : [0, 1])
// How far in front of an arcade a point is, or behind it.
export function reach(i: number, x: number, z: number) {
  const [nx, nz] = facing(i),
    [a, , c] = gates[i]!.at
  return nx * (x - a) + nz * (z - c)
}
// The square on the positive side of an arcade.
const front = gates.map((_, i) => {
  const { a, b } = arches[i]!
  return reach(i, ...middle(a)) > reach(i, ...middle(b)) ? a : b
})
// The square on this side of an arcade.
export const side = (i: number, x: number, z: number) =>
  reach(i, x, z) > 0 ? front[i]! : arches[i]!.a + arches[i]!.b - front[i]!
