import { objects, records, type Control } from '../../world/isles/state.ts'
import site from './layout.json' with { type: 'json' }

// The island is a violin. While it sounds, its belly trembles, and sand only
// comes to rest along the lines that stay still. A crab can walk along these
// lines. To get across to another note, it has to stand where the lines of
// both notes meet. The lines are the plate's own resonances, see the art tools.
export type Place = { note: number; piece: number; x: number; z: number; to?: number }
export const places = site.places as Place[]
export const { sand, step, left, far, start } = site
export const notes = sand.length
export const things = site.things // the bridge, the soundpost and the rosin
export const all = (1 << things.length) - 1
// The part that lies at a place, or -1. Whichever line runs under it will do.
export const part = (at: number) =>
  things.findIndex((i) => places[i]!.x === places[at]?.x && places[i]!.z === places[at]?.z)

export type Air = { at: number; got: number }
export const initial = (): Air => ({ at: start, got: 0 })
export const note = (s: Air) => places[s.at]!.note
export const complete = (s: Air) => s.got === all && s.at === start
// The crab stands on a meeting of two notes, or on none (-1).
export const meets = (at: number) => {
  const to = places[at]!.to
  return to === undefined ? -1 : places[to]!.note
}
export const reach = (at: number) =>
  places.flatMap((p, i) => (p.note === places[at]!.note && p.piece === places[at]!.piece ? [i] : []))
export function walk(s: Air, to: number): Air {
  if (to === s.at || complete(s) || !places[to] || !reach(s.at).includes(to)) return s
  const k = part(to)
  return { at: to, got: k < 0 ? s.got : s.got | (1 << k) }
}
export function tune(s: Air, way: 1 | -1): Air {
  const { to } = places[s.at]!
  if (complete(s) || to === undefined || places[to]!.note !== note(s) + way) return s
  return { ...s, at: to }
}

// Often the lines of the notes above and below cross in the same spot, or a
// step apart. The crab then takes whichever leads the way it is asked to go.
export const underfoot = 1.1
export function footing(s: Air, way: 1 | -1) {
  const here = places[s.at]!
  let best = -1,
    least = underfoot
  for (const i of reach(s.at)) {
    const p = places[i]!,
      d = Math.hypot(p.x - here.x, p.z - here.z)
    if (d < least && meets(i) === here.note + way) [best, least] = [i, d]
  }
  return best
}

// Which line runs through a point of the belly, 0 where the plate trembles.
export function lineAt(n: number, x: number, z: number) {
  const r = Math.round((z - far) / step),
    c = Math.round((x - left) / step)
  return Number(sand[n]?.[r]?.[c] ?? 0)
}

export const { pack, unpack, valid, solved } = records<Air>(
  'sv',
  initial,
  (s) => s.got + s.at.toString(36).padStart(2, '0'),
  (key) => {
    if (!/^[0-7][0-9a-z]{2}$/.test(key)) return null
    const s = { got: Number(key[0]), at: parseInt(key.slice(1), 36) }
    const k = part(s.at)
    return places[s.at] && (k < 0 || s.got & (1 << k)) ? s : null
  },
  complete,
)

const details = objects({
  crab: 'Fiddler crab',
  hermit: 'Hermit crab',
  coils: 'Loose strings',
  crack: 'Mended crack',
  landing: 'Landing in the lagoon',
  nest: 'Cork raft',
  boat: 'Feather boat',
  'pine-north': 'Tall pine',
  'pine-south': 'Low pine',
})
export const thingNames = ['Bridge', 'Soundpost', 'Rosin']
export function controls(text: string): Control[] {
  const s = unpack(text)
  const here = places[s.at]!
  const side = (x: number) => (Math.abs(x) < 1.2 ? 'middle line' : x < 0 ? 'west side' : 'east side')
  const tuning = (way: 1 | -1) => {
    const n = here.note + way
    if (n < 0 || n >= notes) return `Note ${here.note + 1} of ${notes}. There is nothing beyond it.`
    return `Note ${here.note + 1} of ${notes}. Its line ${footing(s, way) < 0 ? 'does not run' : 'also runs'} under the crab.`
  }
  // Every crossing has its own number, so that no two of them sound alike.
  const count = { higher: 0, lower: 0 }
  const crossing = (kind: 'higher' | 'lower') => `Crossing ${++count[kind]} with the ${kind} note`
  return [
    ...details,
    { id: 'peg-up', label: 'Tune higher', description: tuning(1) },
    { id: 'peg-down', label: 'Tune lower', description: tuning(-1) },
    { id: 'listen-up', label: 'Listen to the note above' },
    { id: 'listen-down', label: 'Listen to the note below' },
    ...reach(s.at)
      .filter((i) => i !== s.at)
      .map((i) => {
        const p = places[i]!,
          k = part(i),
          m = meets(i)
        const what =
          k >= 0
            ? s.got & (1 << k)
              ? 'Where something lay'
              : thingNames[k]
            : i === start
              ? 'Home, by the cork raft'
              : crossing(m > here.note ? 'higher' : 'lower')
        return {
          id: 'sand-' + i,
          label: what!,
          description: `On the ${side(p.x)}, ${Math.round(p.z + 11)} steps from the neck.`,
        }
      }),
  ]
}
