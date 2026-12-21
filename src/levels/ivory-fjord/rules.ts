import { records, objects } from '../../world/isles/state.ts'
import site from './layout.json' with { type: 'json' }
export const { posts, floats } = site
export const point = (i: number) => 1 << i
export const all = point(posts.length) - 1
export type Survey = { on: number; notes: number; seen: number; focus: number }
export const initial = (): Survey => ({ on: 0, notes: 0, seen: 0, focus: -1 })
export const distances = posts.map((m) => floats.map(([x, z]) => Math.hypot(x! - m.x, z! - m.z)))
// Every receiver has a near return and a second, more distant return.
// Classify from the mooring coordinates, never from a list of correct flags.
export const bands = posts.map(({ ranges }, j) =>
  distances[j]!.map((d) => (d <= ranges[0]! ? 0 : d <= ranges[1]! ? 1 : -1)),
)
export const sectors = bands.flatMap((groups) =>
  [0, 1].map((g) => groups.reduce<number>((mask, x, i) => (x === g ? mask | point(i) : mask), 0)),
)
export function count(bits: number) {
  let n = 0
  while (bits) {
    bits &= bits - 1
    n++
  }
  return n
}
export const returns = (s: Survey, index: number) => count(sectors[index]! & s.on)
export const match = (s: Survey, i: number) =>
  posts[i]!.counts.every((goal, k) => returns(s, i * 2 + k) === goal)
export const complete = (s: Survey) => s.seen === all && posts.every((_, i) => match(s, i))
export function listen(s: Survey, i: number) {
  if (!Number.isInteger(i) || !posts[i] || complete(s)) return s
  return { ...s, focus: s.focus === i ? -1 : i, seen: s.seen | point(i) }
}
export function flag(s: Survey, i: number, note = false) {
  if (!Number.isInteger(i) || !floats[i] || complete(s)) return s
  const b = point(i)
  return note
    ? { ...s, notes: s.notes ^ b, on: s.on & ~b }
    : { ...s, on: s.on ^ b, notes: s.notes & ~b }
}
const five = (n: number) => n.toString(36).padStart(5, '0')
export const { pack, unpack, valid, solved } = records(
  'if',
  initial,
  (s) => five(s.on) + five(s.notes) + s.seen.toString(36) + (s.focus + 1),
  (k) => {
    if (!/^[0-9a-z]{11}[0-5]$/.test(k)) return null
    const on = parseInt(k.slice(0, 5), 36),
      notes = parseInt(k.slice(5, 10), 36),
      seen = parseInt(k[10]!, 36),
      focus = Number(k[11]) - 1
    if (
      (on & notes) !== 0 ||
      (on | notes) >= point(floats.length) ||
      seen > all ||
      (focus >= 0 && !(seen & point(focus)))
    )
      return null
    return { on, notes, seen, focus }
  },
  complete,
)
const nearby = objects({
  sound: 'Wide bay',
  deck: 'Quarterdeck',
  cove: 'Seal cove',
  ice: 'Ice tongue',
  tent: 'Expedition hut',
  bones: 'Rib cage',
  top: 'Crow’s nest',
  seal: 'Fur seals',
  glass: 'Cabin lamps',
  horn: 'Ship horn',
  weather: 'Anemometer',
  shutter: 'Shelter door',
  pole: 'Signal pennants',
  snow: 'Snow shelf',
  aurora: 'North light',
  ivory: 'Whalebone chimes',
})
export const echo = (i: number) => posts[i]!.name + ' horn'
export const label = (i: number) => 'Mooring ' + (i + 1)
const what = ['Near, turquoise', 'Far, amber']
export function controls(text: string) {
  const s = unpack(text)
  return [
    ...nearby,
    ...posts.map(({ counts }, i) => ({
      id: 'sound-' + i,
      label: echo(i),
      pressed: s.focus === i,
      description:
        s.seen & point(i)
          ? counts
              .map(
                (target, j) => what[j] + ', ' + returns(s, 2 * i + j) + ' of ' + target + ' filled',
              )
              .join('. ') + '.'
          : 'A sleeping horn.',
    })),
    ...floats.flatMap(([x, z], i) => {
      const active = !!(s.on & point(i)),
        mark = !!(s.notes & point(i))
      const bearings = posts.flatMap((m, j) =>
        s.seen & point(j) && bands[j]![i]! >= 0 ? [m.name + ' ' + what[bands[j]![i]!]] : [],
      )
      const description =
        (x! > 0 ? 'East ' : 'West ') +
        Math.abs(x!) +
        ', ' +
        (z! < 0 ? 'north ' : 'south ') +
        Math.abs(z!) +
        '. ' +
        (active ? 'Flag up. ' : mark ? 'Crossed. ' : 'Flag stowed. ') +
        bearings.join('. ')
      return [
        { id: 'float-' + i, label: label(i), pressed: active, description },
        { id: 'note-' + i, label: 'Mark ' + label(i), pressed: mark, description },
      ]
    }),
  ]
}
