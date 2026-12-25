import { objects, records } from '../../world/isles/state.ts'
import city from './layout.json' with { type: 'json' }
export const { roads, points, labels, shrines } = city
export type Pilgrimage = {
  terrace: number
  bridges: number
  offerings: number
  // Roads crossed so far, in order. The sand has taken all but the last.
  trail: readonly number[]
}
export type Road = (typeof roads)[number]
export const initial = (): Pilgrimage => ({
  terrace: 0,
  bridges: city.initial,
  offerings: 0,
  trail: [],
})
export const all = (1 << shrines.length) - 1
export const complete = (s: Pilgrimage) => s.terrace === 0 && s.offerings === all
export const raised = (road: Road, s: Pilgrimage) =>
  !road.gate || Boolean(s.bridges & road.gate) === road.raised
export const other = (road: Road, i: number) => (road.a === i ? road.b : road.b === i ? road.a : -1)
export const exits = points.map((_, i) => roads.filter((r) => other(r, i) !== -1))
export const station = (i: number) => (1 << shrines.indexOf(i)) & all
export const between = (a: number, b: number) => roads.findIndex((r) => other(r, a) === b)
export const buried = (road: number, s: Pilgrimage) => s.trail.slice(0, -1).includes(road)
// A stride across an inlay changes only *other* walkways, so the road underfoot
// never moves.
function stride(s: Pilgrimage, k: number): Pilgrimage {
  const road = roads[k]!,
    terrace = other(road, s.terrace)
  return {
    terrace,
    bridges: s.bridges ^ road.switch,
    offerings: s.offerings | station(terrace),
    trail: [...s.trail, k],
  }
}
// The road just crossed stands until the next one is taken. Turning back on it
// takes the last stride back, with everything that stride has moved or found.
export const retreat = (s: Pilgrimage) => s.trail.slice(0, -1).reduce(stride, initial())
export function walk(s: Pilgrimage, i: number) {
  if (i < 0 || !points[i] || complete(s)) return s
  const k = between(s.terrace, i)
  if (k < 0) return s
  if (k === s.trail.at(-1)) return retreat(s)
  return s.trail.includes(k) || !raised(roads[k]!, s) ? s : stride(s, k)
}
// One digit for each stride: which of the roads at this terrace was taken.
function encode({ trail }: Pilgrimage) {
  let at = 0
  return trail
    .map((k) => {
      const turn = exits[at]!.indexOf(roads[k]!)
      at = other(roads[k]!, at)
      return turn
    })
    .join('')
}
function decode(code: string) {
  if (!/^\d+$/.test(code)) return null
  let s = initial()
  for (const turn of code) {
    const road = exits[s.terrace]![Number(turn)]
    if (!road) return null
    const next = walk(s, other(road, s.terrace))
    if (next.trail.length <= s.trail.length) return null
    s = next
  }
  return s
}
export const { pack, unpack, solved, valid } = records('sr', initial, encode, decode, complete)
// The old city let its walkways be crossed again and again. Its shrines and signs
// have moved since, so an unfinished journey starts afresh.
export const upgrade = (state: string) => (/^sx[0-9a-z]{1,3}[~!]?$/.test(state) ? '' : state)
const scenic = objects({
  city: 'Citadel',
  port: 'Oasis',
  roof: 'Crown',
  market: 'Souk',
  gate: 'Sun gate',
  pass: 'The pass',
  vault: 'Sand crypt',
  fox: 'Fennec',
  palm: 'Date palms',
  bargain: 'Spice trader',
  incense: 'Incense',
  falcon: 'River birds',
  felucca: 'Felucca',
  mask: 'Sphinx',
  jar: 'Crypt lattice',
})
export const signs = ['Sun', 'Wave', 'Kite', 'Moon', 'Reed']
export const sigil = (mask: number) => signs[Math.log2(mask)]
export function controls(text: string) {
  const state = unpack(text)
  const collected = shrines.filter((_, i) => state.offerings & (1 << i)).length
  return [
    ...scenic.map((c) =>
      c.id === 'fox'
        ? {
            ...c,
            description:
              labels[state.terrace] +
              '. ' +
              collected +
              ' of ' +
              shrines.length +
              ' scarabs in the gate.',
          }
        : c,
    ),
    ...labels.map((name, i) => {
      const e = exits[i]!.map((road) => {
        const target = labels[other(road, i)]
        const k = roads.indexOf(road)
        if (buried(k, state)) return target + ' under the sand'
        if (k === state.trail.at(-1)) return target + ' just crossed'
        return (
          target +
          (road.switch
            ? ' with ' + sigil(road.switch) + ' inlay'
            : road.gate
              ? ' ' + sigil(road.gate) + (raised(road, state) ? ' raised' : ' lowered')
              : '')
        )
      })
      return {
        id: 'walk-' + i,
        label: name + ' terrace',
        pressed: state.terrace === i,
        description: (station(i) & ~state.offerings ? 'Winged scarab. ' : '') + e.join('. ') + '.',
      }
    }),
  ]
}
