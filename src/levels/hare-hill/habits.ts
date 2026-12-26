import { beats, type Nights } from './rules'

// Hares are creatures of habit. Whoever has been called back still knows the way it ran, and
// runs it again if the player lets the night run on. Where the new night differs from the
// old one, it goes on from the beat closest to now at which it has been here before.
export function habits() {
  const ways: (readonly number[] | undefined)[] = []
  // The place it would leap to next, or undefined if it has never been any further.
  function next(hare: number, run: readonly number[]) {
    const old = ways[hare],
      now = run.length - 1
    if (!old) return
    let near = -1
    old.forEach((place, beat) => {
      if (place === run[now] && (near < 0 || Math.abs(beat - now) < Math.abs(near - now))) near = beat
    })
    return near < 0 ? undefined : old[near + 1]
  }
  // The whole night as it would become.
  function ahead(hare: number, run: readonly number[]) {
    const all = [...run]
    while (all.length <= beats) {
      const to = next(hare, all)
      if (to === undefined) break
      all.push(to)
    }
    return all
  }
  return {
    next,
    ahead,
    knows: (hare: number) => !!ways[hare],
    // Before the hares from this one on are called back.
    keep(s: Nights, from: number) {
      const runs = s.map((run, hare) => ahead(hare, run))
      for (let hare = from; hare < s.length; hare++) if (runs[hare]!.length > 1) ways[hare] = runs[hare]
    },
    forget: () => (ways.length = 0),
  }
}
