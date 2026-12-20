import { aligned, start, stroke } from '../src/levels/winter-quarters/rules.ts'

// A reference search for browser automation. No playthrough is embedded in
// the game and the tests do not assume a particular order of operations.
export function reachable(directions = [1]) {
  const queue = [{ state: [...start], path: [] }]
  const seen = new Set([start.join('')])
  for (const { state, path } of queue) {
    if (aligned(state)) continue
    state.forEach((_, key) => {
      for (const dir of directions) {
        const next = stroke(state, key, dir)
        if (seen.has(next.join(''))) continue
        seen.add(next.join(''))
        queue.push({ state: next, path: [...path, key] })
      }
    })
  }
  return queue
}
export const shortest = () => reachable().find((entry) => aligned(entry.state)).path
