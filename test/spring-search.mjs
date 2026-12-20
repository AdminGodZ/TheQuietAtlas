import { start, levers, code, aligned, turn } from '../src/levels/porcelain-spring/rules.ts'
// Independent traversal for completion and resume tests.
export function reachable() {
  const q = [{ v: start.slice(), path: [] }],
    seen = new Set([code(start)])
  for (const { v, path } of q) {
    if (aligned(v)) continue
    for (const i of levers.keys()) {
      const next = turn(v, i),
        id = code(next)
      if (seen.has(id)) continue
      seen.add(id)
      q.push({ v: next, path: [...path, i] })
    }
  }
  return q
}
export const finish = () => reachable().find((s) => aligned(s.v))
