import layout from './layout.json' with { type: 'json' }
import { objects, records } from '../../world/isles/state.ts'
const s = layout.score
export const pairs = s.arches.map(([a, h, b, k]) => ({ a: a!, h: h!, b: b!, k: k! }))
export const marks = s.marks
export const initial = () => s.starts.slice()
export const distance = (lengths: number[], i: number) =>
  lengths.slice(0, i + 1).reduce((sum, n) => sum + n, 0)
export const xAt = (n: number) => (n - 0.5 * s.length) * s.fret
export function travel(lengths: number[], i: number) {
  const a = lengths[i]!,
    b = lengths[i + 1]!
  return [Math.max(s.min - a, b - s.max), Math.min(s.max - a, b - s.min)] as const
}
export function shift(lengths: number[], i: number, steps: number) {
  if (!Number.isInteger(i) || !Number.isFinite(steps) || i < 0 || i + 1 >= lengths.length)
    return lengths
  const [low, high] = travel(lengths, i)
  const delta = Math.min(high, Math.max(low, Math.round(steps)))
  if (!delta) return lengths
  const next = lengths.slice()
  next[i] = lengths[i]! + delta
  next[i + 1] = lengths[i + 1]! - delta
  return next
}
// Transverse wave speed is sqrt(tension / linear mass density).
// A shared wire makes both constant. Compare harmonics by cross-multiplying,
// keeping pitch tolerance independent of audio hardware and frame rate.
export const speed = Math.sqrt(241.92 / 0.00175)
export const hz = (length: number, mode = 1) => (speed * mode) / (2 * length * s.fret)
export function chord(lengths: number[]) {
  return pairs.map(({ a, h, b, k }) => h * lengths[b]! === k * lengths[a]!)
}
export const complete = (lengths: number[]) => chord(lengths).every(Boolean)
export const { pack, unpack, valid, solved } = records(
  'sd',
  initial,
  (v) => v.map((n) => n.toString(16)).join(''),
  (key) => {
    if (key.length !== marks.length) return null
    const lengths = Array.from(key, (c) => parseInt(c, 16))
    return lengths.every((n) => n >= s.min && n <= s.max) &&
      distance(lengths, lengths.length - 1) === s.length
      ? lengths
      : null
  },
  complete,
)
export const interval = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24]
const details = objects({
  tide: 'Tide pools',
  hall: 'Concert hall',
  jetty: 'Breakwater',
  instruments: 'Rehearsal room',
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
export function controls(text: string) {
  const v = unpack(text)
  return [
    ...details,
    ...marks.map((name, i) => ({
      id: 'wire-' + i,
      label: name + ' string',
      description: v[i] + ' divisions',
    })),
    ...pairs.flatMap(({ a, h, b, k }, i) => [
      {
        id: 'duet-' + i,
        label: 'Window ' + (i + 1),
        description:
          marks[a] +
          ' ' +
          h +
          ' arches. ' +
          marks[b] +
          ' ' +
          k +
          ' arches. ' +
          (chord(v)[i] ? 'Steady pearl' : 'Dark pearl'),
      },
      ...[-1, 1].map((d) => ({
        id: (d === 1 ? 'right-' : 'left-') + i,
        label: 'Bridge ' + (i + 1) + (d === 1 ? ' right' : ' left'),
        description: 'Division ' + distance(v, i),
      })),
    ]),
    ...interval.flatMap((n, i) =>
      interval[i + 1] === n + 2 ? [{ id: 'sharp-' + i, label: 'Upper key ' + (i + 1) }] : [],
    ),
    ...Array.from({ length: layout.hall.keys }, (_, i) => ({
      id: 'ivory-' + i,
      label: 'Organ key ' + (i + 1),
    })),
  ]
}
