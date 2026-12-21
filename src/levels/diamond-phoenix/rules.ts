import { objects, records } from '../../world/isles/state.ts'
import art from './layout.json' with { type: 'json' }
export type Flight = { from: number; over: number; to: number }
export type Flock = { line: number[]; cursor: number; held: number }
export const initial = (): Flock => ({ line: [], cursor: 0, held: -1 })
export const { birth, cradle, rows, nests } = art
export const ashes = birth.filter(Boolean).length
export const ages = ['Empty', 'Dawn', 'Noon', 'Dusk']
export const coordinates = rows.flatMap((n, j) =>
  Array.from({ length: n }, (_, i) => ({
    u: 2 * i - (n - 1),
    v: j,
    label: String.fromCharCode(65 + j) + (i + 1),
  })),
)
export const flights: Flight[] = []
for (const [from, { u, v }] of coordinates.entries()) {
  for (const [a, b] of [
    [2, 0],
    [-2, 0],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ] as const) {
    const at = (k: number) => coordinates.findIndex((p) => p.u === u + a * k && p.v === v + b * k)
    const over = at(1),
      to = at(2)
    if (over >= 0 && to >= 0) flights.push({ from, over, to })
  }
}
export function canFly(birds: number[], { from, over, to }: Flight) {
  return !!birds[from] && birds[from] === birds[over] && birds[to] === 0
}
export function hatch(birds: number[], { from, over, to }: Flight) {
  const next = birds.slice()
  next[to] = (birds[from]! % 3) + 1
  next[over] = next[from] = 0
  return next
}
export function read(s: Flock) {
  let birds = birth
  for (let i = 0; i < s.cursor; i++) birds = hatch(birds, flights[s.line[i]!]!)
  return birds
}
export const complete = (s: Flock) => s.cursor === ashes - 1 && read(s)[cradle] === 1
export const destinations = (birds: number[], i: number) =>
  flights.filter((f) => f.from === i && canFly(birds, f)).map((f) => f.to)
export function fly(s: Flock, from: number, to: number): Flock {
  const index = flights.findIndex((h) => h.from === from && h.to === to)
  if (index < 0 || !canFly(read(s), flights[index]!)) return s
  return { line: s.line.slice(0, s.cursor).concat(index), cursor: s.cursor + 1, held: -1 }
}
export function choose(s: Flock, i: number) {
  if (complete(s) || !Number.isInteger(i) || !nests[i]) return s
  if (read(s)[i]) return { ...s, held: s.held === i ? -1 : i }
  return fly(s, s.held, i)
}
export function recall(s: Flock, dir: 1 | -1) {
  if (complete(s)) return s
  const cursor = s.cursor + dir
  if (cursor < 0 || cursor > s.line.length) return s.held < 0 ? s : { ...s, held: -1 }
  return { ...s, cursor, held: -1 }
}
const digit = (i: number) => i.toString(36)
export const { pack, valid, solved, unpack } = records(
  'dp',
  initial,
  (s) => digit(s.cursor) + digit(s.held + 1) + s.line.map((n) => digit(n).padStart(2, '0')).join(''),
  (code) => {
    if (!/^[0-9a-z]+$/.test(code) || code.length < 2 || code.length % 2 || code.length > 2 * ashes)
      return null
    const cursor = parseInt(code[0]!, 36),
      held = parseInt(code[1]!, 36) - 1
    const line: number[] = []
    let birds = birth
    // Future flights belong to the same legal history after a rewind.
    for (let i = 2; i < code.length; i += 2) {
      const n = parseInt(code.slice(i, i + 2), 36)
      const hop = flights[n]
      if (!hop || !canFly(birds, hop)) return null
      line.push(n)
      birds = hatch(birds, hop)
    }
    if (cursor > line.length) return null
    const state = { cursor, held, line }
    if (held !== -1 && (!read(state)[held] || complete(state))) return null
    // A completed history is sealed at once. It cannot sit in redo.
    if (line.length === ashes - 1 && birds[cradle] === 1 && line.length !== cursor) return null
    return state
  },
  complete,
)
const landmarks = objects({
  peak: 'Phoenix in flight',
  wings: 'Raised wings',
  aerie: 'The eyrie',
  falls: 'Opal falls',
  crown: 'The crest',
  shrine: 'Inner shrine',
  cradle: 'Crystal cradle',
  call: 'Diamond phoenix',
  quill: 'Crystal plumage',
  bells: 'Wind chime',
  wheel: 'Sun wheel',
  air: 'Snow petals',
  water: 'Waterfall',
  undo: 'Returning feather',
  redo: 'Rising feather',
})
export const label = (i: number) => (i === cradle ? 'Royal nest ' : 'Nest ') + coordinates[i]!.label
export function controls(text: string) {
  const s = unpack(text),
    birds = read(s),
    open = destinations(birds, s.held)
  return [
    ...landmarks,
    ...nests.map((_, i) => ({
      id: 'nest-' + i,
      label: label(i),
      pressed: s.held === i,
      description: ages[birds[i]!]! + (open.includes(i) ? ', shining.' : '.'),
    })),
  ]
}
