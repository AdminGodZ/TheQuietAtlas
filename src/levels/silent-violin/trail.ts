import { sand, step, left, far } from './rules.ts'

type Point = readonly [number, number]
const wide = sand[0]![0]!.length,
  long = sand[0]!.length

// The way along a line of sand from one place to another. It keeps to the crest
// where it can, since "height" says how much sand lies at a point.
export function trail(n: number, from: Point, to: Point, height: (x: number, z: number) => number) {
  const at = ([x, z]: Point) => Math.round((z - far) / step) * wide + Math.round((x - left) / step)
  const spot = (i: number): Point => [left + (i % wide) * step, far + Math.floor(i / wide) * step]
  const rows = sand[n]!
  const dry = (i: number) => rows[Math.floor(i / wide)]?.[i % wide] ?? '0'
  const a = at(from),
    b = at(to)
  const piece = dry(a)
  const cost = new Map<number, number>([[a, 0]]),
    back = new Map<number, number>()
  const open = new Set([a])
  // The figures are small. A plain search through a few hundred cells is enough.
  while (open.size) {
    let i = -1,
      least = Infinity
    for (const k of open) if (cost.get(k)! < least) [i, least] = [k, cost.get(k)!]
    if (i === b) break
    open.delete(i)
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        const k = i + dz * wide + dx
        if ((!dx && !dz) || k < 0 || k >= wide * long || dry(k) !== piece) continue
        const next = least + Math.hypot(dx, dz) * (1 + 1.6 * Math.exp(-height(...spot(k)) * 26))
        if (next < (cost.get(k) ?? Infinity) - 1e-9) {
          cost.set(k, next)
          back.set(k, i)
          open.add(k)
        }
      }
  }
  const way: Point[] = [to]
  for (let i = back.get(b); i !== undefined && i !== a; i = back.get(i)) way.push(spot(i))
  way.push(from)
  way.reverse()
  return soft(way)
}

// Rounds the corners off and measures the length up to every point.
function soft(way: Point[]) {
  let p = way.map((q) => [...q] as [number, number])
  for (let k = 0; k < 6; k++)
    p = p.map((q, i) =>
      i && i < p.length - 1
        ? [(p[i - 1]![0] + 2 * q[0] + p[i + 1]![0]) / 4, (p[i - 1]![1] + 2 * q[1] + p[i + 1]![1]) / 4]
        : q,
    )
  const run = [0]
  for (let i = 1; i < p.length; i++)
    run.push(run[i - 1]! + Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]))
  const length = run.at(-1)!
  return {
    length,
    at(s: number): [number, number] {
      let i = 1
      while (i < p.length - 1 && run[i]! < s) i++
      const f = Math.min(1, Math.max(0, (s - run[i - 1]!) / Math.max(1e-6, run[i]! - run[i - 1]!)))
      return [p[i - 1]![0] + f * (p[i]![0] - p[i - 1]![0]), p[i - 1]![1] + f * (p[i]![1] - p[i - 1]![1])]
    },
  }
}
export type Trail = ReturnType<typeof trail>
