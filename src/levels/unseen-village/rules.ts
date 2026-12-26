import { objects, records, type Control } from '../../world/isles/state.ts'
import site from './layout.json' with { type: 'json' }

// Nobody can see the village, but the weather can feel it. Snow settles on
// roofs and steps, rain runs along gutters, fog leaves doorways and arches
// open. Rain also fills the canal, sunshine drains it and frost holds it.
export const skies = ['sun', 'rain', 'snow', 'fog'] as const
export type Way = 'snow' | 'rain' | 'fog' | 'low' | 'high' | 'ford' | 'raft'
export type Path = [number, number, Way]
export const paths = site.paths as Path[]
export const { lamps } = site
export const places = site.banks.length
export const tower = places - 1

export type Night = { at: number; sky: number; high: boolean; lit: number }
export const initial = (): Night => ({ at: 0, sky: 0, high: false, lit: 0 })
export const all = (1 << lamps.length) - 1
export const complete = (s: Night) => s.at === tower && s.lit === all
export const frozen = (s: Night) => skies[s.sky] === 'snow'

// A lit lamp gives its house back to the eye, whatever the weather.
export const glows = (s: Night, place: number) =>
  lamps.includes(place) && Boolean(s.lit & (1 << lamps.indexOf(place)))
export function open(s: Night, [a, b, way]: Path) {
  if (way === 'low') return frozen(s) && !s.high
  if (way === 'high') return frozen(s) && s.high
  if (way === 'ford') return skies[s.sky] === 'sun' && !s.high
  if (way === 'raft') return s.high && !frozen(s)
  return way === skies[s.sky] || glows(s, a) || glows(s, b)
}
export function route(s: Night, to: number) {
  const came = new Map([[s.at, -1]])
  for (const at of came.keys())
    for (const path of paths) {
      const n = path[0] === at ? path[1] : path[1] === at ? path[0] : -1
      if (n >= 0 && !came.has(n) && open(s, path)) came.set(n, at)
    }
  if (!came.has(to)) return []
  const way = []
  for (let at = to; at !== -1; at = came.get(at)!) way.unshift(at)
  return way
}
export function walk(s: Night, to: number): Night {
  const way = route(s, to)
  if (way.length < 2 || complete(s)) return s
  // Every lamp on the way is lit in passing.
  const lit = way.reduce((m, at) => (lamps.includes(at) ? m | (1 << lamps.indexOf(at)) : m), s.lit)
  return { ...s, at: to, lit }
}
export function turn(s: Night, sky: number): Night {
  if (!skies[sky] || sky === s.sky || complete(s)) return s
  const high = skies[sky] === 'rain' || (skies[sky] !== 'sun' && s.high)
  return { ...s, sky, high }
}

export const { pack, unpack, valid, solved } = records<Night>(
  'uv',
  initial,
  (s) => s.sky + (s.high ? 'h' : 'l') + s.at.toString(36) + s.lit.toString(36),
  (key) => {
    if (!/^[0-3][hl][0-9a-z]{2}$/.test(key)) return null
    const s = {
      sky: Number(key[0]),
      high: key[1] === 'h',
      at: parseInt(key[2]!, 36),
      lit: parseInt(key[3]!, 36),
    }
    const real = s.at < places && s.lit <= all && s.high === (s.sky === 1 || (s.sky > 1 && s.high))
    return real ? s : null
  },
  complete,
)

const details = objects({
  cat: 'Cat',
  gull: 'Gull',
  hedgehog: 'Hedgehog',
  washing: 'Washing on the line',
  well: 'Well',
})
const mornings = ['Sunshine', 'Rain', 'Snow', 'Fog']
const names = [
  'The pier',
  'The landing by the raft',
  'The yard behind the gatehouse',
  'The red house',
  'The square',
  'The blue house',
  'The mouth of the tunnel',
  'The yellow house',
  'The green house',
  'The rock behind the green house',
  'The landing by the lighthouse',
  'The cottage',
  'The steps of the lighthouse',
]
const small = (name: string) => name[0]!.toLowerCase() + name.slice(1)
// The names stand in for what the eye would see: which ways the weather shows
// at the moment, where a lamp hangs, and where nothing can be made out.
export function controls(text: string): Control[] {
  const s = unpack(text)
  const ways = paths.filter((p) => open(s, p)).map(([a, b]) => `${small(names[a]!)} and ${small(names[b]!)}`)
  const canal = `The canal is ${s.high ? 'full' : 'low'}${frozen(s) ? ' and frozen' : ''}.`
  const seen = ways.length ? `Ways can be seen between ${ways.join(', between ')}.` : 'No way can be seen.'
  return [
    ...mornings.map((label, i) => ({
      id: 'sky-' + i,
      label,
      pressed: s.sky === i,
      description: i === s.sky ? `${canal} ${seen}` : '',
    })),
    ...names.map((label, i) => {
      const lamp = lamps.includes(i) ? (glows(s, i) ? 'Its lamp is lit.' : 'A dark lamp hangs here.') : ''
      const light = i === tower ? 'The great lamp above is dark.' : ''
      const way = i === s.at ? 'He is here.' : route(s, i).length ? 'There is a way.' : 'No way to be seen.'
      return {
        id: 'place-' + i,
        label,
        pressed: i === s.at,
        description: [way, lamp, light].filter(Boolean).join(' '),
      }
    }),
    ...details,
  ]
}
