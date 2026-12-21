import site from './layout.json' with { type: 'json' }
import { g } from '../../world/motion.ts'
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
