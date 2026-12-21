import { objects, records } from '../../world/isles/state.ts'
import site from './layout.json' with { type: 'json' }
export const { market, stock, posts } = site
export const names = ['Harbour', 'Lagoon', 'Vent', 'Spire', 'Trench', 'Shell']
export type Cargo = { load: number[]; held: number }
export const initial = (): Cargo => ({ load: stock.slice(), held: -1 })
// Read the reactions at two supports, in half units of ballast. The
// middle chamber has equal leverage on both and each outer one acts
// directly above its own support.
export function pressures(load: number[], i: number) {
  const a = load[i * 3]!,
    b = load[i * 3 + 1]!,
    c = load[i * 3 + 2]!
  return [a * 2 + b, b + c * 2]
}
export const aligned = (s: Cargo, i: number) =>
  pressures(s.load, i).every((n, j) => n === market[i]![j])
export const complete = (s: Cargo) => market.every((_, i) => aligned(s, i))
const available = (i: number) => Number.isInteger(i) && i >= 0 && i < stock.length
export function transfer(s: Cargo, i: number, j: number) {
  if (!available(i) || !available(j) || complete(s)) return s
  if (i === j) return s.held === -1 ? s : { ...s, held: -1 }
  const load = s.load.slice()
  load[i] = s.load[j]!
  load[j] = s.load[i]!
  return { load, held: -1 }
}
export function select(s: Cargo, i: number) {
  if (!available(i) || complete(s)) return s
  return s.held === -1 ? { ...s, held: i } : transfer(s, s.held, i)
}
const token = (v: number) => v.toString(36)
export const { pack, unpack, valid, solved } = records(
  'sc',
  initial,
  (s) => token(s.held + 1) + s.load.map(token).join(''),
  (code) => {
    if (code.length !== stock.length + 1 || !/^[0-9a-z]+$/.test(code)) return null
    const values = Array.from(code, (k) => parseInt(k, 36)),
      held = values.shift()! - 1
    if (
      held >= stock.length ||
      new Set(values).size !== stock.length ||
      values.some((n) => !stock.includes(n))
    )
      return null
    const s = { load: values, held }
    return held >= 0 && complete(s) ? null : s
  },
  complete,
)
const landmarks = objects({
  reef: 'Coral garden',
  grotto: 'Octopus den',
  trench: 'The trench',
  ruin: 'Sapphire ruins',
  pearl: 'Pearl beds',
  vent: 'Chimneys',
  bell: 'Diving bell',
  royal: 'Octopus king',
  shoal: 'Reef fish',
  current: 'Sea fans',
  prop: 'Propeller',
  lantern: 'Cabin lamps',
  jelly: 'Moon jellies',
  clam: 'Giant clam',
})
export const label = (i: number) => names[Math.floor(i / 3)] + ' chamber ' + (1 + (i % 3))
export function controls(text: string) {
  const s = unpack(text)
  return [
    ...landmarks,
    ...names.flatMap((name, i) => {
      const [a, b] = pressures(s.load, i)
      const [u, v] = market[i]!
      return [
        {
          id: 'read-' + i,
          label: name + ' gauge',
          description:
            'First needle ' + a + ', mark ' + u + '. Second needle ' + b + ', mark ' + v + '.',
        },
        ...[i * 3, i * 3 + 1, i * 3 + 2].map((j) => ({
          id: 'load-' + j,
          label: label(j),
          pressed: s.held === j,
          description: 'Ballast ' + s.load[j] + '.',
        })),
      ]
    }),
  ]
}
