import { records, type Control } from '../../world/isles/state.ts'
import site from './layout.json' with { type: 'json' }

// Three goats on the ledges of a cliff, and six stones that whistle in the
// wind. The goats know what each call means, the player has to find out. One
// breath lasts for seven calls. With a new breath the goats trot back to where
// they started, so they have to be brought home in a single one.
export const { columns, rows, breath, start, home } = site
export const ledges = site.ledges.map(Boolean)
export const goats = start.length
export const calls = ['n', 'u', 's', 'r', 'a', 'e'] as const
export type Call = (typeof calls)[number]

// What the goats hear. The cliff gives back everything called so far (e).
export function heard(phrase: string) {
  let raw = ''
  for (const c of phrase) raw = c === 'e' ? raw + raw : raw + c
  return raw
}
export type Herd = { at: number[]; who: number; back: boolean; all: boolean }
export type Step = { goat: number; from: number; to: number } | { goat: number; balks: true }
export const flock = (): Herd => ({ at: start.slice(), who: 0, back: false, all: false })
// One sound: the next goat listens (n), up (u), one ledge along (s), the next
// sound is meant the other way round (r) or for the whole herd (a).
export function obey(h: Herd, sound: string): { herd: Herd; steps: Step[] } {
  if (sound === 'r') return { herd: { ...h, back: !h.back }, steps: [] }
  if (sound === 'a') return { herd: { ...h, all: true }, steps: [] }
  const herd = { ...h, at: h.at.slice(), back: false, all: false }
  const steps: Step[] = []
  if (sound === 'n') {
    herd.who = (h.who + (h.back ? goats - 1 : 1)) % goats
    return { herd, steps }
  }
  const way = h.back ? -1 : 1
  const called = h.all ? Array.from({ length: goats }, (_, i) => (h.who + i) % goats) : [h.who]
  for (const goat of called) {
    const from = herd.at[goat]!
    const x = (from % columns) + (sound === 's' ? way : 0),
      y = Math.floor(from / columns) + (sound === 'u' ? way : 0)
    const to = x + y * columns
    const free = x >= 0 && x < columns && y >= 0 && y < rows && ledges[to] && !herd.at.includes(to)
    if (free) herd.at[goat] = to
    steps.push(free ? { goat, from, to } : { goat, balks: true })
  }
  return { herd, steps }
}
export const after = (phrase: string) =>
  Array.from(heard(phrase)).reduce((h, sound) => obey(h, sound).herd, flock())

export type Breath = string
export const initial = (): Breath => ''
export const complete = (s: Breath) => after(s).at.every((at, i) => at === home[i])
// The echo of a long phrase would never end, so it is cut off with the breath.
export const longest = 1 << (breath - 1)
export function whistle(s: Breath, call: number): Breath {
  const c = calls[call]
  return !c || s.length >= breath || complete(s) || (c === 'e' && !s) ? s : s + c
}
export const inhale = (s: Breath): Breath => (complete(s) ? s : '')

export const { pack, unpack, valid, solved } = records<Breath>(
  'wc',
  initial,
  (s) => s,
  (code) => {
    if (!/^[nusrae]*$/.test(code) || code.length > breath || code[0] === 'e') return null
    for (let i = 0; i < code.length; i++) if (complete(code.slice(0, i))) return null
    return code
  },
  complete,
)

export const goatNames = ['White goat', 'Brown goat', 'Black goat']
export const ledgeName = (i: number) =>
  `ledge ${(i % columns) + 1}, ${['lowest', 'middle', 'highest'][Math.floor(i / columns)]} row`
export function controls(text: string): Control[] {
  const s = unpack(text),
    h = after(s),
    { at } = h
  // Everything that can be seen, and not a word about what it means.
  const herd = goatNames.map(
    (name, i) =>
      `${name} on ${ledgeName(at[i]!)}${at[i] === home[i] ? ', at its salt' : ''}${
        h.all || h.who === i ? ', ears up' : ''
      }.`,
  )
  const air = [h.back && 4, h.all && 5]
    .filter(Boolean)
    .map((n) => ` The wind still turns in stone ${n}.`)
    .join('')
  return [
    ...goatNames.map((label, i) => ({ id: 'goat-' + i, label, description: herd[i]! })),
    ...calls.map((_, i) => ({
      id: 'stone-' + i,
      label: 'Whistle stone ' + (i + 1),
      description: `${s.length} of ${breath} birds have flown.${air} ${herd.join(' ')}`,
    })),
    { id: 'breath', label: 'Take a new breath' },
    ...goatNames.map((name, i) => ({
      id: 'salt-' + i,
      label: 'Salt lick of the ' + name.toLowerCase(),
      description: 'On ' + ledgeName(home[i]!) + '.',
    })),
  ]
}
