import { Vector3 } from 'three'
import site from './layout.json' with { type: 'json' }
import { g } from '../../world/motion.ts'
import { s as shore, top } from './shore.ts'
const { magma: s } = site
export const flight = Math.sqrt((2 * (s.start[1]! - s.shore[1]!)) / g)
export function pouring(t: number) {
  const speed = Math.hypot(s.speed, g * t)
  const ratio = s.speed / speed
  // Surface tension rounds the edges as the stream falls. Stretching
  // has to preserve the transported cross-sectional area per second.
  const width = s.width * ratio ** 0.228
  return {
    speed,
    width,
    depth: s.depth * ratio ** 0.772,
    y: s.start[1]! - 0.5 * g * t * t,
    z: s.start[2]! + s.speed * t,
    ny: ratio,
    nz: (g * t) / speed,
  }
}

const { trough } = shore
export const gateX = shore.sluices.map((c) => top(c, 0)[0])
type Bead = { p: Vector3; w: number }
// The way of one pour, from the chute across the columns to where it rests.
export function route(sluice: number, path: readonly number[], heights: readonly number[]) {
  const film = 0.052
  const spot = (i: number) => {
    const [x, y, z] = top(i, heights[i]!)
    return new Vector3(x, y + film, z)
  }
  const x = gateX[sluice]!
  const beads: Bead[] = [
    { p: new Vector3(x, trough.y + 0.05, trough.z + 0.12), w: 0.13 },
    { p: new Vector3(x, trough.y + 0.012, trough.z + 0.46), w: 0.135 },
    { p: new Vector3(x, trough.y - 0.035, trough.z + trough.lip + 0.03), w: 0.135 },
  ]
  const lip = beads.at(-1)!.p,
    first = spot(path[0]!)
  const fall = Math.sqrt((2 * (lip.y - first.y)) / g),
    speed = (first.z - lip.z) / fall
  for (let k = 1; k <= 4; k++) {
    const t = (fall * k) / 4.4
    beads.push({ p: new Vector3(x, lip.y - 0.5 * g * t * t, lip.z + speed * t), w: 0.13 - 0.004 * k })
  }
  const reached = [0]
  path.forEach((cell, j) => {
    const a = spot(cell)
    if (!j) beads.push({ p: a.clone(), w: 0.3 })
    else beads.push({ p: a, w: j === path.length - 1 ? 0.45 : 0.41 })
    reached[j] = beads.length - 1
    const next = path[j + 1]
    if (next === undefined) return
    const b = spot(next),
      way = new Vector3(b.x - a.x, 0, b.z - a.z),
      reach = way.length()
    way.normalize()
    const at = (d: number, y: number, w: number) =>
      beads.push({ p: new Vector3(a.x + way.x * d, y, a.z + way.z * d), w })
    at(reach * 0.36, a.y, 0.38)
    at(reach * 0.5 - 0.02, a.y - 0.018, 0.32)
    at(reach * 0.5 + 0.055, a.y - 0.13, 0.29)
    if (a.y - b.y > 0.5) at(reach * 0.5 + 0.085, (a.y + b.y) / 2, 0.275)
    at(reach * 0.5 + 0.115, b.y + 0.07, 0.3)
    at(reach * 0.5 + 0.24, b.y, 0.38)
  })
  return { beads, reached }
}
