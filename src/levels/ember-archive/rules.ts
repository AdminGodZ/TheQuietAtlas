import { records, objects } from '../../world/isles/state.ts'
import { cells, pour, s, untouched, type Land } from './shore.ts'
// The sluices opened so far, in order. The land follows from them.
export type Pours = readonly number[]
export const initial = (): Pours => []
export function land(state: Pours): Land | null {
  let at: Land | undefined = untouched()
  for (const sluice of state) {
    if (!(sluice in s.sluices) || at.lit.every(Boolean)) return null
    at = pour(at, sluice)
    if (!at) return null
  }
  return at
}
export const complete = (state: Pours) => land(state)?.lit.every(Boolean) ?? false
export function open(state: Pours, sluice: number): Pours {
  const next = [...state, sluice]
  return land(next) ? next : state
}
export const recall = (state: Pours): Pours => (complete(state) ? state : state.slice(0, -1))
export const { pack, unpack, valid, solved } = records<Pours>(
  'el',
  initial,
  (state) => state.join(''),
  (key) => {
    if (!/^\d+$/.test(key)) return null
    const state = Array.from(key, Number)
    return land(state) ? state : null
  },
  complete,
)
// The lantern vault was replaced by the basalt steps. Nothing on the old wall
// corresponds to a pour, so an unfinished visit starts afresh.
export const upgrade = (state: string) => (/^ea[\da-f]{16}[~!]?$/.test(state) ? '' : state)

export const names = ['First', 'Second', 'Third', 'Fourth'].map((n) => n + ' sluice')
const details = objects({
  crater: 'Kiln',
  steps: 'Basalt steps',
  ledge: 'Ore railway',
  crystal: 'Crystal cave',
  workshop: 'Glass studio',
  stream: 'Lava falls',
  lookout: 'Lookout',
  dragon: 'Bronze dragon',
  breath: 'Crucible',
  wheel: 'Vent wheel',
  cart: 'Ore cart',
  geode: 'Geodes',
  newt: 'Salamanders',
  tail: 'Tail fan',
  tool: 'Blowpipe',
  cabinet: 'Display case',
  lamp: 'Workshop lamps',
  wind: 'Chimney vane',
  glass: 'Cut glass',
  book: 'Pattern book',
  tongs: 'Tongs',
  bell: 'Forge bell',
  ember: 'Banks of fireweed',
})
const places = ['Below the sluices', 'Second row', 'Third row', 'By the sea']
function survey(at: Land) {
  return places
    .map(
      (place, row) =>
        place +
        ', from left to right: ' +
        cells
          .flatMap((c, i) => {
            if (c.row !== row) return []
            const bowl = s.bowls.indexOf(i)
            return at.heights[i] + (bowl < 0 ? '' : at.lit[bowl] ? ' with a burning bowl' : ' with a cold bowl')
          })
          .join(', '),
    )
    .join('. ')
}
export function controls(text: string) {
  const state = unpack(text),
    at = land(state)!
  return [
    ...details.map((k) =>
      k.id === 'steps' ? { ...k, description: 'Heights of the columns. ' + survey(at) + '.' } : k,
    ),
    ...names.map((label, i) => ({
      id: 'sluice-' + i,
      label,
      description: 'Lets lava onto column ' + (s.sluices[i]! + 1) + ' below the sluices.',
    })),
    {
      id: 'horn',
      label: 'Dragon horn',
      description: state.length
        ? 'The dragon draws in the last of ' + state.length + (state.length > 1 ? ' pours.' : ' pour.')
        : 'Nothing to draw in yet.',
    },
  ]
}
