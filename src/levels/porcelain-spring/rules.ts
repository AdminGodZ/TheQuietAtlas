import { records, objects } from '../../world/isles/state.ts'
import site from './layout.json' with { type: 'json' }

// Three pictures were painted across the whole island, one over the other. Each
// comes together from a single spot. Some of its strokes lie on paper screens
// and lanterns, and those have to stand the way they stood when it was painted.
export const paintings = ['crane', 'carp', 'dragon'] as const
export type Painting = (typeof paintings)[number]
export interface State {
  found: number
  screens: readonly number[]
  lanterns: readonly number[]
}
export const { slots } = site.screens
export const { steps } = site.lanterns
type Homes = readonly (number | null)[]
const nowhere = {
  screens: site.screens.start.map(() => null),
  lanterns: site.lanterns.start.map(() => null),
}
// Where a painting needs its movable pieces. Null for a piece it leaves out.
export const homes = (painting: number): { screens: Homes; lanterns: Homes } => ({
  screens: site.screens.homes[painting] ?? nowhere.screens,
  lanterns: site.lanterns.homes[painting] ?? nowhere.lanterns,
})

export const initial = (): State => ({
  found: 0,
  screens: site.screens.start,
  lanterns: site.lanterns.start,
})
const agree = (have: readonly number[], want: Homes) =>
  want.every((home, i) => home === null || home === have[i])
export const fits = (s: State) => {
  const { screens, lanterns } = homes(s.found)
  return s.found < paintings.length && agree(s.screens, screens) && agree(s.lanterns, lanterns)
}
export const complete = (s: State) => s.found === paintings.length

const put = (list: readonly number[], i: number, value: number) =>
  list.map((old, j) => (j === i ? value : old))
export function slide(s: State, i: number, slot: number): State {
  const to = Math.max(0, Math.min(slots - 1, Math.round(slot)))
  return complete(s) || s.screens[i] === undefined || s.screens[i] === to
    ? s
    : { ...s, screens: put(s.screens, i, to) }
}
export function turn(s: State, i: number, by = 1): State {
  const old = s.lanterns[i]
  if (complete(s) || old === undefined || by % steps === 0) return s
  return { ...s, lanterns: put(s.lanterns, i, (((old + by) % steps) + steps) % steps) }
}
export const find = (s: State): State => (fits(s) ? { ...s, found: s.found + 1 } : s)

const encode = ({ found, screens, lanterns }: State) => [found, ...screens, ...lanterns].join('')
function decode(key: string): State | null {
  if (!/^\d{6}$/.test(key)) return null
  const [found, ...rest] = Array.from(key, Number) as [number, ...number[]]
  const screens = rest.slice(0, 2),
    lanterns = rest.slice(2)
  const real =
    found <= paintings.length && screens.every((n) => n < slots) && lanterns.every((n) => n < steps)
  return real ? { found, screens, lanterns } : null
}
export const { pack, valid, solved, unpack } = records('bp', initial, encode, decode, complete)
// The old workshop with its glass vessels is gone. Its unfinished games start over.
export const upgrade = (state: string) => (/^p[0-9a-f]{4}[~!]?$/.test(state) ? '' : state)

const details = objects({
  veranda: 'Bathhouse veranda',
  grove: 'Citrus garden',
  springs: 'Hot pools',
  rooms: 'Inside the teahouse',
  cascade: 'Terraces',
  roof: 'Upper gallery',
  shoji: 'Sliding doors',
  capybara: 'Capybaras',
  yuzu: 'Floating yuzu',
  pour: 'Painted spout',
  blossoms: 'Flowering shrubs',
  tree: 'Tangerine tree',
  bucket: 'Cedar bucket',
  rocker: 'Bamboo fountain',
  bell: 'Porch bell',
  lamp: 'Eave lanterns',
  drawer: 'Cabinet drawer',
  pot: 'Stoneware kettle',
  fan: 'Hanging scroll',
  lid: 'Porcelain finial',
  flute: 'Chimes',
})
export const screenNames = ['Rear paper screen', 'Front paper screen']
export const lanternNames = [
  'Lantern by the hot pools',
  'Lantern by the grove',
  'Lantern by the terraces',
]
export function controls(text: string) {
  const s = unpack(text)
  return [
    ...screenNames.map((label, i) => ({
      id: 'screen-' + i,
      label,
      description: `Stands at ${s.screens[i]! + 1} of ${slots}`,
    })),
    ...lanternNames.map((label, i) => ({
      id: 'globe-' + i,
      label,
      description: `Turned to ${s.lanterns[i]! + 1} of ${steps}`,
    })),
    ...details,
  ]
}
