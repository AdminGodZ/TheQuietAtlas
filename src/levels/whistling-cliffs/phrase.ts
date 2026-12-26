import { calls, columns, flock, goats, heard, obey, start, type Herd, type Step } from './rules.ts'

// When things happen after a call, in seconds. No scene in here, so that the
// tests can ask the same clock.
// What one goat does about a call, and from when to when.
export type Act = Step & { begin: number; done: number }
export interface Beat {
  // The stone whose voice this is. In an echo it comes back out of the cave.
  stone: number
  echo: boolean
  before: Herd
  after: Herd
  steps: Act[]
  // Those who are meant: they get the wind, whether they can obey or not.
  ears: number[]
  // The voice, the moment the first goat begins to act, and the end.
  voice: number
  act: number
  end: number
}
const flight = 0.36,
  leap = 0.98,
  refusal = 1.28
// The echo first has to find its way into the cave.
export const detour = 0.62

export function beats(from: string, to: string): Beat[] {
  if (!to || to.length <= from.length || !to.startsWith(from)) return []
  const past = heard(from),
    fresh = Array.from(heard(to)).slice(past.length)
  let herd = Array.from(past).reduce((h, sound) => obey(h, sound).herd, flock())
  const echo = to.at(-1) === 'e'
  const plan = fresh.map((sound) => {
    const before = herd
    const { herd: after, steps } = obey(before, sound)
    herd = after
    // A shared call goes round: the one who listens goes first, and nobody
    // leaves before the one ahead has landed, or has given up.
    let begin = 0,
      done = 0
    const acts = steps.map((step): Act => {
      const balks = 'balks' in step
      const act = { ...step, begin, done: begin + (balks ? refusal : leap) }
      done = act.done
      begin += balks ? 0.95 * refusal : 0.76 * leap
      return act
    })
    const ears = sound === 'n' ? [after.who] : steps.map((s) => s.goat)
    const stone = calls.indexOf(sound as (typeof calls)[number])
    return { stone, echo, before, after, steps: acts, ears, voice: 0, act: 0, end: done || 0.42 }
  })
  // In an echo one call follows the other. A long one hurries, or nobody would
  // wait for it.
  const room = (beat: Beat) => (beat.steps.length ? 0.92 * beat.end : 0.7)
  const total = plan.reduce((sum, beat) => sum + room(beat), 0)
  const pace = echo ? Math.min(1, Math.max(0.18, 8 / total)) : 1
  let voice = echo ? detour : 0
  for (const beat of plan) {
    const length = room(beat) * pace
    beat.voice = voice
    beat.act = voice + (echo ? Math.min(flight, 0.4 * length) : flight)
    voice += length
  }
  plan.forEach((beat, i) => {
    const next = plan[i + 1]?.act ?? Infinity
    const share = Math.min(pace, (0.98 * (next - beat.act)) / beat.end)
    for (const step of beat.steps) {
      step.begin = beat.act + share * step.begin
      step.done = beat.act + share * step.done
    }
    beat.end = beat.act + share * beat.end
  })
  return plan
}

// A new breath: every goat trots home from ledge to ledge.
const hop = 0.4
export function homeward(at: number[]): { path: number[]; hop: number }[] {
  const routes = at.map((from, goat) => {
    const to = start[goat]!
    const along = (path: number[], first: 'x' | 'y') => {
      let here = path[0]!
      for (const way of first === 'x' ? ['x', 'y'] : ['y', 'x'])
        for (;;) {
          const gap =
            way === 'x'
              ? (to % columns) - (here % columns)
              : Math.floor(to / columns) - Math.floor(here / columns)
          if (!gap) break
          here += Math.sign(gap) * (way === 'x' ? 1 : columns)
          path.push(here)
        }
      return path
    }
    return [along([from], 'x'), along([from], 'y')] as const
  })
  // Of all ways home, take the one on which they get in each other's way least.
  let best: number[][] = [],
    least = Infinity
  for (let k = 0; k < 1 << goats; k++) {
    const paths = routes.map((r, i) => r[(k >> i) & 1]!)
    let clashes = 0
    const most = Math.max(...paths.map((p) => p.length))
    for (let i = 0; i < most; i++) {
      const now = paths.map((p) => p[Math.min(i, p.length - 1)]!)
      clashes += now.length - new Set(now).size
    }
    if (clashes < least) {
      least = clashes
      best = paths
    }
  }
  return best.map((path) => ({ path, hop }))
}
export function duration(from: string, to: string) {
  if (to) return Math.max(0, ...beats(from, to).map((b) => b.end)) + 0.04
  const at = Array.from(heard(from)).reduce((h, sound) => obey(h, sound).herd, flock()).at
  return Math.max(1.1, ...homeward(at).map((r) => (r.path.length - 1) * r.hop + 0.3))
}
