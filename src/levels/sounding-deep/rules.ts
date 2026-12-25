import { objects, records, type Control } from '../../world/isles/state.ts'
import site from './layout.json' with { type: 'json' }

// The moon moves the sea, and the sea moves the floats. Rising water carries
// them towards the shore, falling water carries them out again. They only
// cross a rim that is under water, and a pool has room for one.
export const { marks } = site.sea
export const { homes } = site.reef
export type Gate = { sea: number; shore: number; rim: number }
export const gates: readonly Gate[] = site.reef.gates.map(([sea, shore, rim]) => ({
  sea: sea!,
  shore: shore!,
  rim: rim!,
}))
export const places = site.reef.pools.length
export const names = ['Rose', 'Turquoise', 'Amber'] as const
export type Sea = { tide: number; floats: number[] }
export type Hop = { float: number; gate: number; from: number; to: number }

// A gate is open once the tide has passed its rim.
export const open = (gate: Gate, tide: number) => gate.rim < tide
// The shells lie at the end of every channel, so nothing leads on from them.
export const shell = (place: number) => gates.every(({ sea }) => sea !== place)

// How far inland a pool lies, counted in gates.
const depth = Array.from({ length: places }, () => 0)
for (let i = 0; i < places; i++)
  for (const { sea, shore } of gates) depth[shore] = Math.max(depth[shore]!, depth[sea]! + 1)

// Whoever is ahead goes first, and takes the lowest rim that leads anywhere.
export function drift(floats: readonly number[], tide: number, way: 1 | -1): Hop[] {
  const now = floats.slice(),
    hops: Hop[] = []
  for (;;) {
    let next: (Hop & { rank: number }) | undefined
    now.forEach((from, float) => {
      const ways = gates
        .map((g, gate) => ({
          gate,
          rim: g.rim,
          to: way > 0 ? g.shore : g.sea,
          at: way > 0 ? g.sea : g.shore,
        }))
        .filter(({ rim, to, at }) => at === from && rim < tide && !now.includes(to))
        .sort((a, b) => a.rim - b.rim)
      if (!ways[0]) return
      const { gate, rim, to } = ways[0]
      const rank = rim - 10 * way * depth[from]!
      if (!next || rank < next.rank) next = { float, gate, from, to, rank }
    })
    if (!next) return hops
    const { float, gate, from, to } = next
    now[float] = to
    hops.push({ float, gate, from, to })
  }
}
export const home = (s: Sea, float: number) => s.floats[float] === homes[float]
export const complete = (s: Sea) => s.floats.every((_, i) => home(s, i))
export const initial = (): Sea => ({ tide: 0, floats: site.reef.start.slice() })

// The moon goes one mark up or down.
export function pull(s: Sea, way: 1 | -1): Sea {
  const tide = s.tide + way
  if (tide < 0 || tide > marks || complete(s)) return s
  const floats = s.floats.slice()
  for (const { float, to } of drift(floats, tide, way)) floats[float] = to
  return { tide, floats }
}

const code = (s: Sea) => s.tide + s.floats.map((n) => n.toString(16)).join('')
// Every sea the moon can make. There are few enough to know them all.
export function voyages() {
  const seen = new Map([[code(initial()), initial()]])
  for (const s of seen.values())
    for (const way of [1, -1] as const) {
      const next = pull(s, way),
        key = code(next)
      if (!seen.has(key)) seen.set(key, next)
    }
  return seen
}
let known: Map<string, Sea> | undefined
export const { pack, unpack, valid, solved } = records<Sea>(
  'mt',
  initial,
  code,
  (key) => {
    known ??= voyages()
    const s = known.get(key)
    return s ? { ...s, floats: s.floats.slice() } : null
  },
  complete,
)
// The harp behind the organ is gone. Its strings say nothing about the tide.
export const upgrade = (state: string) => (/^sd[0-9a-f]*[~!]?$/.test(state) ? '' : state)

export const interval = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24]
const details = objects({
  tide: 'Tide pools',
  hall: 'Concert hall',
  jetty: 'Breakwater',
  bellows: 'Bellows room',
  choir: 'Choir loft',
  studio: 'Study',
  arch: 'Sea arch',
  iris: 'Rose window',
  puffin: 'Puffins',
  bell: 'Harbour bell',
  globe: 'Celestial globe',
  book: 'Captain’s folio',
  drawer: 'Chart drawer',
  swell: 'Swell shutters',
  buoy: 'Bell buoy',
  lanterns: 'Pier lamps',
  wind: 'Weather vane',
  star: 'Sea stars',
  birds: 'Fulmars',
  kelp: 'Coast flowers',
  strings: 'String lights',
})
export const title = (place: number) =>
  shell(place) ? names[homes.indexOf(place)] + ' shell' : 'Pool ' + (place + 1)
export function controls(text: string): Control[] {
  const s = unpack(text)
  const level = s.tide ? 'Tide at mark ' + s.tide + ' of ' + marks : 'Low tide'
  return [
    { id: 'moon-up', label: 'Raise the moon', description: level },
    { id: 'moon-down', label: 'Lower the moon', description: level },
    ...details,
    ...Array.from({ length: places }, (_, place) => {
      const guest = s.floats.indexOf(place)
      const ways = gates.flatMap((g) =>
        g.sea === place
          ? [title(g.shore) + ' from mark ' + (g.rim + 1)]
          : g.shore === place
            ? ['out to ' + title(g.sea) + ' from mark ' + (g.rim + 1)]
            : [],
      )
      return {
        id: 'pool-' + place,
        label: title(place),
        description: (guest < 0 ? 'Empty' : names[guest] + ' float') + '. Opens: ' + ways.join(', '),
      }
    }),
    ...interval.flatMap((n, i) =>
      interval[i + 1] === n + 2 ? [{ id: 'sharp-' + i, label: 'Upper key ' + (i + 1) }] : [],
    ),
    ...Array.from({ length: site.hall.keys }, (_, i) => ({
      id: 'ivory-' + i,
      label: 'Organ key ' + (i + 1),
    })),
  ]
}
