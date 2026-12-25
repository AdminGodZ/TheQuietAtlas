import { objects, records } from '../../world/isles/state.ts'
import city from './layout.json' with { type: 'json' }
export const { aspects, turns, stations, names, notes } = city
export type Almanac = { score: number[]; night: boolean }
export const initial = (): Almanac => ({ score: [], night: false })
export const channel = (s: Almanac) => Number(s.night)
export function echo(s: Almanac, k: number) {
  return s.score[s.score.length - aspects[k]!.lag] ?? -1
}
export function connections(s: Almanac, k: number) {
  const { links, lag } = aspects[k]!
  return links.map(([a, b]) =>
    s.score.some(
      (x, j) =>
        j >= lag && ((x === a && s.score[j - lag] === b) || (x === b && s.score[j - lag] === a)),
    ),
  )
}
export const complete = (s: Almanac) =>
  s.score.length === turns && aspects.every((_, i) => connections(s, i).every(Boolean))
export function toll(s: Almanac, i: number) {
  return s.score.length >= turns || !Number.isInteger(i) || !stations[i]
    ? s
    : { ...s, score: s.score.concat(i) }
}
export function wind(s: Almanac, to = s.score.length - 1) {
  return to < 0 || to >= s.score.length || !Number.isInteger(to) || complete(s)
    ? s
    : { ...s, score: s.score.slice(0, to) }
}
export const eclipse = (s: Almanac) => (complete(s) ? s : { ...s, night: !s.night })
export const { pack, unpack, valid, solved } = records(
  'ls',
  initial,
  (s) => Number(s.night) + s.score.join(''),
  (k) => {
    if (!/^[01][0-7]*$/.test(k) || k.length > 1 + turns) return null
    return { night: k[0] === '1', score: Array.from(k.slice(1), Number) }
  },
  complete,
)
// Both skies were redrawn. Hours rung under the old constellations mean nothing
// under the new ones, so an unfinished evening starts afresh.
export const upgrade = (state: string) => (/^lm[01][0-7]*[~!]?$/.test(state) ? '' : state)
const objectsAt = objects({
  sun: 'High city',
  dawn: 'Dawn owl',
  moon: 'Moon garden',
  garden: 'Star stair',
  rings: 'Orrery',
  forge: 'Goldsmith',
  gate: 'Eastern gate',
  nadir: 'Undercroft',
  owl: 'Clock owls',
  tree: 'Celestial orchard',
  brass: 'Hammer',
  lights: 'Workshop lamps',
  telescope: 'Telescope',
  cloud: 'Cloud sea',
})
export const bell = (i: number) => names[i] + ' bell'
export function controls(text: string) {
  const s = unpack(text)
  const n = channel(s),
    sky = aspects[n]!,
    lit = connections(s, n)
  const last = s.score.length
  const sounding = echo(s, n)
  return [
    ...objectsAt,
    {
      id: 'eclipse',
      label: 'Sun and moon',
      pressed: s.night,
      description:
        sky.name +
        '. ' +
        lit.filter(Boolean).length +
        ' of ' +
        lit.length +
        ' stars alight. ' +
        sky.lag +
        ' feathers.',
    },
    {
      id: 'undo',
      label: 'Hourglass',
      description: last + ' of ' + turns + ' hours. ' + s.score.map((i) => names[i]).join(', ') + '.',
    },
    ...names.map((name, i) => {
      const paths = sky.links.flatMap(([a, b], j) =>
        a === i || b === i ? [names[a! + b! - i] + ' ' + (lit[j] ? 'lit' : 'dark')] : [],
      )
      return {
        id: 'note-' + i,
        label: bell(i),
        description: name + '. ' + (sounding === i ? 'Echo here. ' : '') + paths.join('. ') + '.',
      }
    }),
    ...s.score.map((i, j) => ({
      id: 'hour-' + j,
      label: 'Hour ' + (j + 1),
      description: names[i] + ' seal.',
    })),
  ]
}
