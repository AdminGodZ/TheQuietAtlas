import { objects, records } from '../../world/isles/state.ts'
import layout from './layout.json' with { type: 'json' }
const { mill } = layout
const parse = (s: string) => parseInt(s, 2)
// Mechanical lugs on a treadle lift a pair of heddles. A warp held up
// by either of its two lifters stays raised when the other drops.
export const tieUp = ['0001001', '0010100', '0100010', '1000001', '0001100', '0001010'].map(parse)
export const brocade = ['0011100', '0100010', '1010101', '1001001', '0101010', '0011100'].map(parse)
export const thread = (mask: number, i: number) => !!(mask & (1 << (mill.columns - 1 - i)))
export const cloth = (pressed: number) =>
  tieUp.reduce((row, mask, i) => (pressed & (1 << i) ? row | mask : row), 0)
export const legX = (i: number) => (i - (tieUp.length - 1) / 2) * mill.space
export type Weave = { treadles: number; rows: number[] }
export const initial = (): Weave => ({ treadles: 0, rows: [] })
export function matches(s: Weave) {
  return s.rows.length === mill.rows && s.rows.every((n, i) => cloth(n) === brocade[i])
}
export function toggle(s: Weave, index: number): Weave {
  if (index < 0 || !Number.isInteger(index) || index >= tieUp.length || s.rows.length === mill.rows)
    return s
  return { treadles: s.treadles ^ (1 << index), rows: s.rows }
}
export function throwShuttle(s: Weave): Weave {
  if (s.rows.length === mill.rows) return s
  return { treadles: s.treadles, rows: [...s.rows, s.treadles] }
}
export function unpick(s: Weave): Weave {
  if (!s.rows.length) return s
  return { treadles: s.rows.at(-1)!, rows: s.rows.slice(0, -1) }
}
const keys = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
export const { pack, unpack, valid, solved } = records(
  'sl',
  initial,
  (s) => [s.treadles, ...s.rows].map((n) => keys[n]).join(''),
  (key) => {
    if (!key.length || key.length > mill.rows + 1) return null
    const v = Array.from(key, (c) => keys.indexOf(c))
    if (v.includes(-1)) return null
    const [treadles, ...rows] = v
    if (rows.length === mill.rows && rows.at(-1) !== treadles) return null
    return { treadles: treadles!, rows }
  },
  matches,
)
const details = objects({
  quay: 'Old quay',
  studio: 'Fitting room',
  needle: 'Sewing bed',
  terrace: 'Tailors’ terrace',
  weave: 'Visit the textile mill',
  roof: 'Spool garden',
  fountain: 'Courtyard fountain',
  cat: 'Harbour cats',
  ball: 'Ball of wool',
  wheel: 'Handwheel',
  thread: 'Upper thread',
  blind: 'Awnings',
  lantern: 'Lanterns',
  lemon: 'Lemon tree',
  flag: 'Drying cloth',
  drawer: 'Sewing drawer',
  dress: 'Dress form',
  scissors: 'Tailor scissors',
  bell: 'Town bell',
  gulls: 'Sea birds',
  pedal: 'Sewing treadle',
  faucet: 'Brass tap',
})
const describe = (n: number) =>
  Array.from({ length: mill.columns }, (_, i) => (thread(n, i) ? 'gold' : 'indigo')).join(' ')
export function controls(saved: string) {
  const s = unpack(saved)
  return [
    ...details,
    ...tieUp.map((mask, i) => ({
      id: 'finger-' + i,
      label: 'Wooden treadle ' + (i + 1),
      pressed: !!(s.treadles & (1 << i)),
      description: 'Pins ' + describe(mask),
    })),
    {
      id: 'shuttle',
      label: 'Shuttle',
      description:
        'Threads ' +
        describe(cloth(s.treadles)) +
        '. Cloth ' +
        s.rows.map((p) => describe(cloth(p))).join(', '),
    },
    { id: 'unpick', label: 'Return crank' },
    { id: 'sample', label: 'Pattern', description: brocade.map(describe).join(', ') },
  ]
}
