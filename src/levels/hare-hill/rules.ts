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

const details = objects({})
export const signs = ['Spiral', 'Ladder', 'Moon', 'Wheel', 'Fern']
export function controls(text: string): Control[] {
  const s = unpack(text),
    open = choices(s)
  const name = (i: number) =>
    i === burrow
      ? 'Burrow'
      : i === summit
        ? 'Hilltop'
        : stones.includes(i)
          ? signs[stones.indexOf(i)] + ' stone'
          : 'Clearing ' + i
  return [
    ...details,
    ...open.map((to, i) => ({
      id: 'hop-' + to,
      label: i ? 'To the ' + name(to).toLowerCase() : 'Wait here',
      description: i ? '' : `${name(to)}. Hare ${s.length} of ${hares}, beat ${beat(s)} of ${beats}.`,
    })),
    { id: 'back', label: 'One beat back' },
    ...(over(s) && s.length < hares ? [{ id: 'dawn', label: 'Begin the night again' }] : []),
    ...s.map((_, i) => ({ id: 'recall-' + i, label: 'Call back hare ' + (i + 1) })),
  ]
}
