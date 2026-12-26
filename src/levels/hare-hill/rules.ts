import { objects, records, type Control } from '../../world/isles/state.ts'
import site from './layout.json' with { type: 'json' }

// A night has eleven beats. When it is over, it begins again, and the hare
// that ran through it runs exactly the same way once more, as a ghost. A
// thorn hedge stands open as long as somebody sits on the stone that bears its
// sign. Nobody can hold a hedge open for themselves.
export const { beats, hares, stones } = site
export const places = site.at.length
export const burrow = 0
export const summit = places - 1
export type Trail = readonly [number, number, number]
export const trails = site.paths as unknown as Trail[]
export const next = Array.from({ length: places }, (_, i) =>
  trails.flatMap(([a, b, hedge]) => (a === i ? [{ to: b, hedge }] : b === i ? [{ to: a, hedge }] : [])),
)
// Each run lists the places of one hare, beat by beat. The last one is awake.
export type Nights = readonly (readonly number[])[]
export const initial = (): Nights => [[burrow]]
export const run = (s: Nights) => s.at(-1)!
export const beat = (s: Nights) => run(s).length - 1
export const complete = (s: Nights) => run(s).at(-1) === summit

// Where every ghost is at a beat. A run that ended early stays where it ended.
export const ghosts = (s: Nights, t: number) => s.slice(0, -1).map((r) => r[Math.min(t, r.length - 1)]!)
export const held = (s: Nights, t: number) => {
  const at = ghosts(s, t)
  return stones.map((stone) => at.includes(stone))
}
export function choices(s: Nights) {
  if (complete(s) || beat(s) >= beats) return []
  const open = held(s, beat(s)),
    at = run(s).at(-1)!
  return [at, ...next[at]!.flatMap(({ to, hedge }) => (hedge < 0 || open[hedge] ? [to] : []))]
}
export function hop(s: Nights, to: number): Nights {
  if (!choices(s).includes(to)) return s
  return [...s.slice(0, -1), [...run(s), to]]
}
export const over = (s: Nights) => beat(s) >= beats && !complete(s)
// At the end of a night the next hare wakes up, unless they are all out.
export function dawn(s: Nights): Nights {
  return over(s) && s.length < hares ? [...s, [burrow]] : s
}
export function back(s: Nights): Nights {
  if (complete(s) || beat(s) === 0) return s
  return [...s.slice(0, -1), run(s).slice(0, -1)]
}
// Later hares relied on the earlier ones, so they are called back together.
export function recall(s: Nights, hare: number): Nights {
  if (complete(s) || !s[hare]) return s
  return [...s.slice(0, hare), [burrow]]
}

const encodeRun = (r: readonly number[]) =>
  r
    .slice(1)
    .map((to, i) => (to === r[i] ? 0 : 1 + next[r[i]!]!.findIndex((n) => n.to === to)))
    .join('')
export const { pack, unpack, valid, solved } = records<Nights>(
  'hh',
  initial,
  (s) => s.map(encodeRun).join('.'),
  (code) => {
    if (!/^[\d.]*$/.test(code)) return null
    const parts = code.split('.')
    if (parts.length > hares) return null
    let s = initial()
    for (const [i, part] of parts.entries()) {
      if (part.length > beats || (i < parts.length - 1 && part.length < beats)) return null
      for (const c of part) {
        const at = run(s).at(-1)!
        const to = c === '0' ? at : next[at]![Number(c) - 1]?.to
        const after = to === undefined ? s : hop(s, to)
        if (after === s) return null
        s = after
      }
      if (i < parts.length - 1) {
        if (complete(s)) return null
        s = [...s, [burrow]]
      }
    }
    return s
  },
  complete,
)

const details = objects({
  needle: 'Tall stone',
  ring: 'Old stones',
  sleepers: 'Sleeping hares',
  dew: 'Dew pond',
  owl: 'Barn owl',
  boat: 'Rowing boat',
})
export const signs = ['Spiral', 'Ladder', 'Moon', 'Wheel', 'Fern']
export const name = (i: number) =>
  i === burrow
    ? 'Burrow'
    : i === summit
      ? 'Hilltop'
      : stones.includes(i)
        ? signs[stones.indexOf(i)] + ' stone'
        : 'Clearing ' + i
const small = (i: number) => name(i).toLowerCase()
// The night of one hare in words: where it is, and until which beat it stays there.
function story(r: readonly number[]) {
  const parts: string[] = []
  for (let i = 0, from = 0; i < r.length; i++) {
    if (r[i + 1] === r[i]) continue
    parts.push(`${small(r[i]!)} ${from === i ? 'at beat ' + i : `from beat ${from} to ${i}`}`)
    from = i + 1
  }
  return parts.join(', ') + '.'
}
// When the ghosts hold the gates of each sign open.
function plan(s: Nights) {
  const parts = stones.flatMap((place, sign) => {
    const spans: string[] = []
    for (let t = 0, from = -1; t <= beats + 1; t++) {
      const here = t <= beats && ghosts(s, t).includes(place)
      if (here && from < 0) from = t
      if (here || from < 0) continue
      spans.push(from === t - 1 ? `at beat ${from}` : `from beat ${from} to ${t - 1}`)
      from = -1
    }
    return spans.length ? [`${signs[sign]} gates are open ${spans.join(' and ')}.`] : []
  })
  return parts.join(' ') || 'No ghost holds a gate open tonight.'
}
// Everything that can be seen on the hill, in words, for whoever plays without looking.
export function controls(text: string): Control[] {
  const s = unpack(text),
    t = beat(s),
    open = held(s, t),
    at = run(s).at(-1)!,
    free = choices(s)
  const gate = (hedge: number) => signs[hedge]!.toLowerCase() + ' gate'
  const shut = next[at]!.filter(({ hedge }) => hedge >= 0 && !open[hedge])
  const others = ghosts(s, t).map((place, i) => `hare ${i + 1} at the ${small(place)}`)
  const scene = [
    `${name(at)}. Hare ${s.length} of ${hares}, beat ${t} of ${beats}.`,
    others.length ? `Ghosts: ${others.join(', ')}.` : '',
    ...shut.map(({ to, hedge }) => `The ${gate(hedge)} to the ${small(to)} is shut.`),
  ]
  const later = (i: number) => (i < s.length - 1 ? ` and all after it` : '')
  return [
    ...details,
    ...free.map((to, i) => {
      const hedge = i ? next[at]!.find((n) => n.to === to)!.hedge : -1
      return {
        id: i ? 'place-' + to : 'wait',
        label: i ? 'To the ' + small(to) : 'Wait here',
        description: i
          ? hedge < 0
            ? ''
            : `Through the ${gate(hedge)}, which stands open.`
          : scene.filter(Boolean).join(' '),
      }
    }),
    ...(free.length
      ? [
          {
            id: 'run',
            label: 'Let the night run on',
            description:
              'A hare that has been called back runs as it did before, as long as the gates stand open. Any other one stays here until dawn.',
          },
        ]
      : []),
    { id: 'back', label: 'Take back one beat' },
    ...(over(s)
      ? [
          {
            id: 'dawn',
            label: 'Begin the night again',
            description: `The night is over. ${s.length < hares ? 'The next hare wakes up.' : 'All hares are out.'}`,
          },
        ]
      : []),
    {
      id: 'moon',
      label: 'Watch the night go by',
      description: 'Shows the rest of the night. Nothing is lost.',
    },
    {
      id: 'later',
      label: 'Look one beat later',
      description: `Shows where everybody will be, and plays nothing. ${plan(s)}`,
    },
    { id: 'earlier', label: 'Look one beat earlier', description: 'Takes nothing back.' },
    ...s.map((r, i) => ({
      id: 'recall-' + i,
      label: `Call back hare ${i + 1}${later(i)}`,
      description: `Its night: ${story(r)}`,
    })),
  ]
}
