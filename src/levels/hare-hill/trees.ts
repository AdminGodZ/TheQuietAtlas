import { ground, lie } from './ground'
import { gateCount, type Hawthorn } from './hawthorn'

const { sin, cos, PI, hypot } = Math
type Point = [number, number, number]
// Old hawthorns, bent by the wind that combs the grass: x, z and height.
const sites: Point[] = [
  [-10.2, -3.6, 2.7],
  [12.6, 1.7, 2.1],
  [9.2, -4.6, 2.1],
]
export function trees(may: Hawthorn, software = false) {
  const { r } = may
  for (const [x, z, tall] of sites) {
    const [wx, wz] = lie(x, z),
      base = ground(x, z)
    may.plant(gateCount, (a, b, c) => ({ p: [x + a, base + b, z + c], h: [0, 0, 0] }))
    const tips: Point[] = []
    // Every limb starts out its own way and is slowly turned by the wind.
    const branch = (from: Point, way: Point, long: number, thick: number, depth: number) => {
      const line: Point[] = [from],
        n = depth ? 6 : 9
      const d = [...way] as Point
      for (let i = 1; i <= n; i++) {
        const last = line.at(-1)!
        const push = 0.16 + 0.08 * depth
        d[0] += wx * push + (r() - 0.5) * 0.42
        d[1] += (depth ? -0.02 : 0.1) + (r() - 0.5) * 0.3
        d[2] += wz * push + (r() - 0.5) * 0.42
        const l = hypot(...d)
        line.push([
          last[0] + (d[0] / l) * (long / n),
          last[1] + (d[1] / l) * (long / n),
          last[2] + (d[2] / l) * (long / n),
        ])
      }
      may.limb(line, (t) => thick * (1 - 0.62 * t) + 0.004, 0, {
        sides: depth > 1 ? 4 : 12,
        tint: 0x6f685d,
        ribs: depth ? 0.05 : 0.16,
      })
      if (depth === 3) return tips.push(...line.slice(2))
      if (depth === 2) tips.push(...line.slice(3))
      const forks = depth ? 4 : 6
      for (let i = 0; i < forks; i++) {
        const at = line[Math.min(n, Math.round(n * (0.42 + (0.58 * (i + 0.6)) / forks)))]!
        const a = r() * 2 * PI
        branch(
          at,
          [cos(a) * 0.9 + wx * 0.5, 0.42 + 0.5 * r(), sin(a) * 0.9 + wz * 0.5],
          long * (0.52 + 0.16 * r()),
          thick * (0.5 - 0.04 * depth),
          depth + 1,
        )
      }
    }
    branch([0, -0.25, 0], [-0.25 * wx, 1, -0.25 * wz], tall * 0.62, 0.05 * tall, 0)
    const keep = software ? 0.25 : 1
    for (const [a, b, c] of tips) {
      if (r() > keep) continue
      const out = [a * 0.5 + wx * 0.4, 0.6, c * 0.5 + wz * 0.4]
      if (r() < 0.55) may.grow(may.leaves, a, b, c, 0, out, 0.2 + 0.07 * r())
      if (r() < 0.42) may.grow(may.may, a, b + 0.03, c, 0, out, 0.17 + 0.05 * r())
    }
  }
}
