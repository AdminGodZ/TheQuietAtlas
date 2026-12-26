import { objects, records, type Control } from '../../world/isles/state.ts'
import site from './layout.json' with { type: 'json' }

// The island has one more direction than the eye can follow. Its courts are
// five steps wide, five steps deep, and five steps in the direction that
// cannot be seen. A turn swaps that direction with one of the visible ones.
// Stone lanterns can be pushed, one at a time, never pulled, onto the seals.
export const size = 5
export const cells = size ** 3
export const acts = site.acts.map(({ walls, seals, lanterns, start }) => ({
  walls: Array.from(walls, (c) => c === '#'),
  seals,
  lanterns,
  start,
}))
// The axes shown across and into the picture, and the hidden one.
export type View = readonly [number, number, number]
export const views: readonly View[] = [
  [0, 1, 2],
  [2, 1, 0],
  [0, 2, 1],
  [1, 2, 0],
  [1, 0, 2],
  [2, 0, 1],
]
export type Shore = { act: number; at: number; lanterns: readonly number[]; view: number }
const begin = (act: number, view = 0): Shore =>
  acts[act]
    ? { act, at: acts[act].start, lanterns: acts[act].lanterns, view }
    : { act, at: 0, lanterns: [], view }
export const initial = () => begin(0)
export const complete = (s: Shore) => s.act === acts.length

const stride = [1, size, size * size] as const
export const along = (cell: number, axis: number) => Math.floor(cell / stride[axis]!) % size
export const cellAt = (p: readonly number[]) => p.reduce((sum, v, axis) => sum + v * stride[axis]!, 0)
// The next cell along an axis, or -1 at the edge of the island.
export function beside(cell: number, axis: number, way: number) {
  const p = along(cell, axis) + way
  return p < 0 || p >= size ? -1 : cell + way * stride[axis]!
}
export const wall = (act: number, cell: number) => cell < 0 || acts[act]!.walls[cell]!
export const rests = (s: Shore) => !complete(s) && s.lanterns.every((c) => acts[s.act]!.seals.includes(c))

// One step along a visible axis: 0 across the picture, 1 into it.
export function go(s: Shore, across: 0 | 1, way: 1 | -1): Shore {
  if (complete(s)) return s
  const axis = views[s.view]![across]
  const to = beside(s.at, axis, way)
  if (wall(s.act, to)) return s
  const pushed = s.lanterns.indexOf(to)
  if (pushed < 0) return { ...s, at: to }
  const over = beside(to, axis, way)
  if (wall(s.act, over) || s.lanterns.includes(over)) return s
  const lanterns = s.lanterns.slice()
  lanterns[pushed] = over
  const next = { ...s, at: to, lanterns }
  return rests(next) ? begin(s.act + 1, s.view) : next
}
// Swap the hidden axis with the one that runs across the picture, or into it.
export function turn(s: Shore, across: 0 | 1): Shore {
  if (complete(s)) return s
  const [x, y, hidden] = views[s.view]!
  const next = across ? [x, hidden, y] : [hidden, y, x]
  return { ...s, view: views.findIndex((v) => v.every((axis, i) => axis === next[i])) }
}
// A walk through the visible courtyard without touching a lantern.
export function route(s: Shore, to: number) {
  if (complete(s) || s.lanterns.includes(to) || wall(s.act, to)) return []
  const [x, y, hidden] = views[s.view]!
  if (along(to, hidden) !== along(s.at, hidden)) return []
  const came = new Map([[s.at, -1]])
  for (const at of came.keys())
    for (const axis of [x, y])
      for (const way of [1, -1]) {
        const n = beside(at, axis, way)
        if (!wall(s.act, n) && !s.lanterns.includes(n) && !came.has(n)) came.set(n, at)
      }
  if (!came.has(to)) return []
  const path = []
  for (let at = to; at !== -1; at = came.get(at)!) path.unshift(at)
  return path
}
export const walk = (s: Shore, to: number): Shore => (route(s, to).length > 1 ? { ...s, at: to } : s)

const code = (cell: number) => cell.toString(36).padStart(2, '0')
export const { pack, unpack, valid, solved } = records<Shore>(
  'fs',
  initial,
  (s) => s.act.toString() + s.view + (complete(s) ? '' : [s.at, ...s.lanterns].map(code).join('')),
  (text) => {
    if (!/^\d[0-5]([0-9a-z]{2})*$/.test(text)) return null
    const act = Number(text[0]),
      view = Number(text[1])
    if (act === acts.length) return text.length === 2 ? begin(act, view) : null
    const [at, ...lanterns] = (text.slice(2).match(/../g) ?? []).map((n) => parseInt(n, 36))
    if (at === undefined || !acts[act] || lanterns.length !== acts[act].lanterns.length) return null
    const all = [at, ...lanterns]
    if (new Set(all).size < all.length || all.some((c) => c >= cells || wall(act, c))) return null
    const s = { act, at, lanterns, view }
    return rests(s) ? null : s
  },
  complete,
)
// Only the court somebody stands in starts over.
export const restart = (text: string) => {
  const s = unpack(text)
  return complete(s) ? text : pack(begin(s.act))
}

const details = objects({})
const direction = ['east', 'north', 'elsewhere']
export function controls(text: string): Control[] {
  const s = unpack(text)
  if (complete(s)) return details
  const [x, y] = views[s.view]!
  const place = (c: number) => [0, 1, 2].map((axis) => `${along(c, axis) + 1} ${direction[axis]}`).join(', ')
  const { seals } = acts[s.act]!
  return [
    ...details,
    ...(
      [
        [0, 1, 'right', x],
        [0, -1, 'left', x],
        [1, 1, 'away', y],
        [1, -1, 'near', y],
      ] as const
    ).map(([across, way, id, axis]) => ({
      id: 'go-' + id,
      label: `Step ${way > 0 ? '' : 'back from '}${direction[axis]}`,
      description:
        across || way < 0 ? '' : `Court ${s.act + 1} of ${acts.length}. Traveller at ${place(s.at)}.`,
    })),
    { id: 'turn-0', label: 'Turn the island sideways' },
    { id: 'turn-1', label: 'Turn the island inwards' },
    { id: 'back', label: 'One step back' },
    ...s.lanterns.map((c, i) => ({
      id: 'lantern-' + i,
      label: 'Stone lantern ' + (i + 1),
      description: `At ${place(c)}${seals.includes(c) ? ', on a seal' : ''}.`,
    })),
    ...seals.map((c, i) => ({ id: 'seal-' + i, label: 'Seal ' + (i + 1), description: `At ${place(c)}.` })),
  ]
}
