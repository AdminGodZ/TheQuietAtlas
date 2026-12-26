import { calls, columns, flock, goats, heard, obey, start, type Herd, type Step } from './rules.ts'

// When things happen after a call, in seconds. No scene in here, so that the
// tests can ask the same clock.
export interface Beat {
  // The stone whose voice this is. In an echo it comes back out of the cave.
  stone: number
  echo: boolean
  before: Herd
  after: Herd
  steps: Step[]
  // Those who are meant: they get the wind, whether they can obey or not.
  ears: number[]
  // The voice, the moment the goats begin to act, and the end.
  voice: number
  act: number
  end: number
}
const flight = 0.36,
  leap = 0.98
// The echo first has to find its way into the cave.
export const detour = 0.62

export function beats(from: string, to: string): Beat[] {
  if (!to || to.length <= from.length || !to.startsWith(from)) return []
  const past = heard(from),
    fresh = Array.from(heard(to)).slice(past.length)
  let herd = Array.from(past).reduce((h, sound) => obey(h, sound).herd, flock())
  const echo = to.at(-1) === 'e'
  // A long echo hurries, or nobody would wait for it.
  const pace = echo ? Math.max(0.16, Math.min(0.86, 6 / fresh.length)) : 0
  return fresh.map((sound, i) => {
    const before = herd
    const { herd: after, steps } = obey(before, sound)
    herd = after
    const voice = echo ? detour + i * pace : 0
    const act = voice + (echo ? Math.min(flight, pace * 0.4) : flight)
    const refused = steps.some((s) => 'balks' in s)
    const busy = steps.length ? leap + (refused ? 0.3 : 0) : 0.42
    const end = echo ? act + Math.min(busy, pace * 0.98) : act + busy
    const ears = sound === 'n' ? [after.who] : steps.map((s) => s.goat)
    return {
      stone: calls.indexOf(sound as (typeof calls)[number]),
      echo,
      before,
      after,
      steps,
      ears,
      voice,
      act,
      end,
    }
  })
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
