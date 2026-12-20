import site from './layout.json' with { type: 'json' }

const { capacity, empty, head, slope, section, spacing } = site.mill
export const vessels = capacity.length
export const start = capacity.map((n, i) => (i === 0 ? n : 0))
export const center = (i: number) => (i - (vessels - 1) / 2) * spacing
export const rail = (x: number) => head - slope * x
export const level = (i: number, amount: number) => empty[i]! + section * amount
// A bore is stopped by its top or bottom seat. Water is conserved even
// at the endpoints, where an empty source or full receiver does nothing.
export const levers = Array.from({ length: 2 * (vessels - 1) }, (_, i) => {
  const b = Math.floor(i / 2)
  return { from: b + (i % 2 ? 0 : 1), to: b + (i % 2 ? 1 : 0) }
})
export function turn(volumes: readonly number[], index: number) {
  const v = volumes.slice()
  const pair = levers[index]
  if (pair) {
    const { from, to } = pair
    const amount = Math.min(v[from]!, capacity[to]! - v[to]!)
    v[from] = v[from]! - amount
    v[to] = v[to]! + amount
  }
  return v
}
// The sleeve lengths and the two fixed ends determine alignment. The
// simulation uses these exact dimensions when it lays out the running surface.
export function aligned(volumes: readonly number[]) {
  return (
    volumes.length === vessels &&
    volumes.every((v, i) => Math.abs(level(i, v) - rail(center(i))) < 0.0001)
  )
}
export const code = (v: readonly number[]) => v.map((n) => n.toString(16)).join('')
export const unpack = (s: string) =>
  s ? Array.from(s.slice(1, 1 + vessels), (c) => parseInt(c, 16)) : start.slice()

// Only positions reachable from the filled apparatus may appear in a save.
// Each has a legal way back. The return handle operates the same valves.
const states = new Map<string, number[]>()
const inward = new Map<string, { from: string; key: number }[]>()
states.set(code(start), start)
for (const [key, v] of states) {
  for (let i = 0; i < levers.length; i++) {
    const next = turn(v, i),
      id = code(next)
    if (id === key) continue
    if (!states.has(id)) states.set(id, next)
    const edges = inward.get(id) ?? []
    edges.push({ from: key, key: i })
    inward.set(id, edges)
  }
}
const home = new Map([[code(start), [] as number[]]])
for (const [id, steps] of home)
  for (const edge of inward.get(id) ?? []) {
    if (!home.has(edge.from) && !aligned(states.get(edge.from)!))
      home.set(edge.from, [edge.key, ...steps])
  }
export const backToStart = (v: readonly number[]) => home.get(code(v))?.slice() ?? []

export function pack(v: readonly number[], ended = false) {
  const key = code(v)
  if (key === code(start)) return ''
  return 'p' + key + (aligned(v) ? (ended ? '!' : '~') : '')
}
export function valid(state: string) {
  const key = state.slice(1, 1 + vessels),
    v = states.get(key)
  if (!v || key === code(start)) return false
  return state === pack(v) || state === pack(v, true)
}
export const solved = (state: string) => state.endsWith('!') && valid(state)
const furniture = [
  ['veranda', 'Bathhouse veranda'],
  ['grove', 'Citrus garden'],
  ['springs', 'Hot pools'],
  ['rooms', 'Inside the teahouse'],
  ['works', 'Maintenance shed'],
  ['cascade', 'Terraces'],
  ['roof', 'Upper gallery'],
  ['shoji', 'Paper screens'],
  ['capybara', 'Capybaras'],
  ['yuzu', 'Floating yuzu'],
  ['pour', 'Painted spout'],
  ['blossoms', 'Flowering shrubs'],
  ['tree', 'Tangerine tree'],
  ['bucket', 'Cedar bucket'],
  ['rocker', 'Bamboo fountain'],
  ['bell', 'Porch bell'],
  ['lamp', 'Paper lanterns'],
  ['drawer', 'Cabinet drawer'],
  ['pot', 'Stoneware kettle'],
  ['fan', 'Hanging scroll'],
  ['lid', 'Porcelain finial'],
  ['flute', 'Chimes'],
  ['reset', 'Brass return handle'],
] as const

export function controls(state: string) {
  const v = unpack(state)
  return [
    ...furniture.map(([id, label]) => ({ id, label })),
    ...capacity.map((c, i) => ({
      id: 'tube-' + i,
      label: 'Vessel ' + (i + 1),
      description: v[i] + ' of ' + c + ' divisions',
    })),
    ...levers.map((_, i) => ({
      id: 'valve-' + i,
      label: 'Rocker ' + (Math.floor(i / 2) + 1) + ', ' + (i % 2 ? 'right' : 'left'),
    })),
  ]
}
