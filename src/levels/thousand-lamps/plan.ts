import { Vector3 } from 'three'
import site from './layout.json' with { type: 'json' }
import { at, strings } from './rules.ts'

// The plan of the puzzle, hung up in the world. The model uses the same rules,
// so every string starts at the iron ring that was made for it.
const { x, middle, y, base, z, lean } = site.frame
export const places = at.map(([u, v]) => {
  const height = base + v! * y
  return new Vector3((u! - middle) * x, height, z - lean * (height - base))
})
const pull = site.pull as Record<string, number[]>
function hook(i: number, j: number) {
  const a = places[i]!,
    b = places[j]!
  const out = new Vector3(b.x - a.x, 0, b.z - a.z + 0.35 * a.distanceTo(b)).normalize()
  return a
    .clone()
    .addScaledVector(out, 0.37)
    .setY(a.y - 0.3)
}
// A string sags by its own weight, and the wind off the mountain blows it outwards.
export const lines = strings.map(([a, b]) => {
  const from = hook(a!, b!),
    to = hook(b!, a!)
  const length = from.distanceTo(to)
  const level = Math.hypot(to.x - from.x, to.z - from.z) / length
  // A few are tied tighter or blown aside, so that they keep clear of other lamps and of the gong.
  const [side = 0, more = 0] = pull[`${a}-${b}`] ?? []
  return {
    a: a!,
    b: b!,
    from,
    to,
    length,
    side,
    sag: 0.05 + 0.085 * length * level + more,
    bow: 0.16 + 0.035 * length,
  }
})
export type Line = (typeof lines)[number]
export function along(line: Line, s: number, out = new Vector3()) {
  const k = 4 * s * (1 - s)
  out.lerpVectors(line.from, line.to, s)
  out.x += line.side * k
  out.y -= line.sag * k
  out.z += line.bow * Math.min(1, 1.6 * k)
  return out
}
// The slow swing of a whole string. strings.ts has the same lines as a shader.
export function swing(p: Vector3, i: number, s: number, time: number, wind: number) {
  const k = 4 * s * (1 - s) * (0.6 + wind)
  p.x += k * 0.045 * Math.sin(0.9 * time + 1.7 * i)
  p.y += k * 0.03 * Math.sin(1.3 * time + i)
  p.z += k * 0.09 * Math.sin(0.7 * time + 2.3 * i)
  return p
}
