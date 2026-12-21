import { objects, records } from '../../world/isles/state.ts'
import city from './layout.json' with { type: 'json' }
export const { roads, points, labels, shrines } = city
export type Pilgrimage = { terrace: number; bridges: number; offerings: number }
export type Road = (typeof roads)[number]
export const initial = (): Pilgrimage => ({ terrace: 0, bridges: city.initial, offerings: 0 })
export const all = (1 << shrines.length) - 1
export const complete = (s: Pilgrimage) => s.terrace === 0 && s.offerings === all
export const raised = (road: Road, s: Pilgrimage) =>
  !road.gate || Boolean(s.bridges & road.gate) === road.raised
export const other = (road: Road, i: number) => (road.a === i ? road.b : road.b === i ? road.a : -1)
export const exits = points.map((_, i) => roads.filter((r) => other(r, i) !== -1))
export const station = (i: number) => (1 << shrines.indexOf(i)) & all
// A stride across a trigger changes only *other* walkways. By construction
// the same road always remains available for retracing that stride.
export function walk(s: Pilgrimage, i: number) {
  if (i < 0 || !points[i] || complete(s)) return s
  const r = exits[s.terrace]!.find((r) => other(r, s.terrace) === i)
  if (!r || !raised(r, s)) return s
  return { terrace: i, bridges: s.bridges ^ r.switch, offerings: s.offerings | station(i) }
}
const encode = (s: Pilgrimage) => ((s.offerings << 10) | (s.bridges << 5) | s.terrace).toString(36)
let reachable: Set<string> | undefined
function decode(code: string) {
  if (!/^[0-9a-z]{1,3}$/.test(code)) return null
  if (!reachable) {
    const queue = [initial()]
    reachable = new Set([encode(queue[0]!)])
    for (const step of queue)
      for (const road of exits[step.terrace]!) {
        const next = walk(step, other(road, step.terrace)),
          id = encode(next)
        if (reachable.has(id)) continue
        queue.push(next)
        reachable.add(id)
      }
  }
  if (!reachable.has(code)) return null
  const value = parseInt(code, 36)
  return { terrace: value & 31, bridges: (value >> 5) & 31, offerings: value >> 10 }
}
export const { pack, unpack, solved, valid } = records('sx', initial, encode, decode, complete)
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
