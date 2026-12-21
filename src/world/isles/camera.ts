import type { Framing } from '../../game/types'
import { cameraPath } from '../path.ts'

export const orbitDuration = 12,
  duration = 38.4
// Twelve cubic segments. The last key shares the pose and zero velocity
// of the entrance. No action in the tour may affect puzzle progress.
export function cameras(
  opening: Framing,
  middle: [number, number, number, number, number, number, number][],
  turn = 0.231,
  rise = 0.057,
) {
  const home = [...opening.target, opening.width, opening.height, opening.yaw, opening.pitch]
  // A complete orbit returns to the equivalent heading in the final
  // revolution. Interpolating straight to zero would spin the lens back.
  const exit = home.slice()
  const lastYaw = middle.at(-1)?.[5] ?? opening.yaw
  const tau = Math.PI * 2
  exit[5] = opening.yaw + Math.round((lastYaw - opening.yaw) / tau) * tau
  const keys = [home, ...middle, exit]
  const interval = duration / (keys.length - 1)
  const path = cameraPath(
    keys.map((pose, i) => [i * interval, ...pose]),
    interval,
  )
  return {
    tour: (t: number) => (t >= 0 && t < duration ? path(t) : undefined),
    orbit(t: number): Framing {
      const a = (Math.PI * 2 * t) / orbitDuration,
        u = Math.sin(a),
        s = (1 - Math.cos(a)) * 0.5
      return {
        ...opening,
        yaw: opening.yaw + u * turn,
        pitch: opening.pitch + s * rise + 0.011 * u,
        width: opening.width * (1 + 0.018 * s),
        height: opening.height * (1 + 0.023 * s),
        target: [
          opening.target[0] + 0.217 * u,
          opening.target[1] + 0.138 * s,
          opening.target[2] - 0.126 * u,
        ],
      }
    },
  }
}
