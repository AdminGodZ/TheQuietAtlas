import { objects, records, type Control } from '../../world/isles/state.ts'
import site from './layout.json' with { type: 'json' }

// An open pop-up book. A paper mouse follows the paths printed on both pages.
// Closing the book lays the pages on each other, and whoever stands on a path
// that meets a path over there gets off on the facing page.
export const columns = 4
export const rows = 5
export const spots = 2 * columns * rows
export const { paths, start, lamp, goal } = site
// Column 0 lies next to the fold, row 0 at the reader's end.
export const page = (spot: number) => Math.floor(spot / (columns * rows))
export const column = (spot: number) => spot % columns
export const row = (spot: number) => Math.floor((spot % (columns * rows)) / columns)
export const facing = (spot: number) => (spot + columns * rows) % spots

export const next = Array.from({ length: spots }, (_, i) =>
  paths.flatMap(([a, b]) => (a === i ? [b!] : b === i ? [a!] : [])),
)
export const printed = next.map((n) => n.length > 0)
export type Tale = { at: number; lamp: boolean }
export const initial = (): Tale => ({ at: start, lamp: false })
export const complete = (s: Tale) => s.at === goal && s.lamp

// The way along the printed paths, both ends included.
export function route(from: number, to: number) {
  const came = new Map([[from, -1]])
  for (const at of came.keys()) for (const n of next[at] ?? []) if (!came.has(n)) came.set(n, at)
  if (!came.has(to)) return []
  const way = []
  for (let at = to; at !== -1; at = came.get(at)!) way.unshift(at)
  return way
}
export function walk(s: Tale, to: number): Tale {
  const way = route(s.at, to)
  if (way.length < 2 || complete(s)) return s
  return { at: to, lamp: s.lamp || way.includes(lamp) }
}
// Without a path to step on over there, the mouse stays where it is.
export const lands = (spot: number) => printed[facing(spot)]!
export function close(s: Tale): Tale {
  if (!lands(s.at) || complete(s)) return s
  const at = facing(s.at)
  return { at, lamp: s.lamp || at === lamp }
}

export const { pack, unpack, valid, solved } = records<Tale>(
  'ph',
  initial,
  (s) => Number(s.lamp) + s.at.toString(36).padStart(2, '0'),
  (key) => {
    if (!/^[01][0-9a-z]{2}$/.test(key)) return null
    const at = parseInt(key.slice(1), 36)
    return printed[at] ? { at, lamp: key[0] === '1' } : null
  },
  complete,
)

const details = objects({})
const side = (spot: number) => (page(spot) ? 'right' : 'left')
export const where = (spot: number) =>
  `${side(spot)} page, row ${row(spot) + 1}, ${column(spot) + 1} from the fold`
export function controls(text: string): Control[] {
  const s = unpack(text)
  return [
    ...details,
    {
      id: 'book',
      label: 'Close the book',
      description: `The mouse stands on the ${where(s.at)}${s.lamp ? ', carrying a flame' : ''}.`,
    },
    ...next.flatMap((_, i) =>
      printed[i]
        ? [
            {
              id: 'spot-' + i,
              label: 'Path on the ' + where(i),
              description: i === lamp ? 'A flame burns here.' : i === goal ? 'The dark lighthouse.' : '',
            },
          ]
        : [],
    ),
  ]
}
