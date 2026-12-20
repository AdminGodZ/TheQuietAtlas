import { original, trace, exchange } from '../src/levels/velvet-tide/rules.ts'
// Enumerate exchange paths independently. Neither the website nor the
// browser tests need a stored answer.
export function arrangements() {
  const q = [{ order: original, path: [] }]
  const seen = new Set([original])
  for (const { order, path } of q) {
    for (let i = 0; i < order.length; i++)
      for (let j = i + 1; j < order.length; j++) {
        const next = exchange(order, i, j)
        if (seen.has(next)) continue
        q.push({ order: next, path: [...path, [i, j]] })
        seen.add(next)
      }
  }
  return q
}
export const answer = () => arrangements().find((a) => trace(a.order).complete)
