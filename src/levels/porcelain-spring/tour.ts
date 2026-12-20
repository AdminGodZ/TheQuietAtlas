import type { Framing } from '../../game/types'
import { cameraPath } from '../../world/path.ts'
export const opening: Framing = {
  target: [-0.336, 4.96, 0.29],
  yaw: 0.252,
  pitch: 0.289,
  width: 28.17,
  height: 20.573,
  distance: 36,
  flyover: 12.58,
  panBounds: [
    [-11, 0.31, -8.65],
    [11, 14, 9],
  ],
}
export const views: Record<string, Framing> = {
  veranda: { target: [0.1, 4.686, 3.132], yaw: 0.265, pitch: 0.094, width: 9.389, height: 5.996 },
  rooms: { target: [0, 4.704, 1.133], yaw: 0, pitch: 0.085, width: 5.51, height: 3.342 },
  springs: { target: [-1.756, 1.98, 5.663], yaw: 0.086, pitch: 0.223, width: 6.008, height: 4.148 },
  cascade: { target: [-6.797, 3.621, 1.981], yaw: -0.606, pitch: 0.403, width: 10.43, height: 7.876 },
  grove: { target: [6.662, 2.808, 2.085], yaw: 0.474, pitch: 0.331, width: 8.84, height: 6.59 },
  works: {
    target: [-0.275, 2.932, -7.191],
    yaw: Math.PI,
    pitch: 0.088,
    width: 10.321,
    height: 6.586,
  },
  roof: { target: [0, 10.736, -1], yaw: -0.399, pitch: 0.26, width: 12.084, height: 8.881 },
}
export const orbitDuration = 12
export function orbit(t: number): Framing {
  const a = (t * Math.PI * 2) / orbitDuration,
    u = Math.sin(a),
    v = (1 - Math.cos(a)) * 0.5
  return {
    ...opening,
    yaw: opening.yaw + 0.265 * u,
    pitch: opening.pitch + 0.102 * v - 0.018 * u,
    height: opening.height + 0.449 * v,
    width: opening.width + 0.862 * v,
    target: [-0.336 + 0.295 * u, 4.96 + 0.122 * v, 0.29 + 0.133 * u],
  }
}
export const duration = 38.4
const dolly = cameraPath(
  [
    [0, ...opening.target, opening.width, opening.height, opening.yaw, opening.pitch],
    [3.2, -0.33, 5.34, 0.31, 26.861, 19.556, -0.187, 0.344],
    [6.4, -5.054, 4.95, 0.277, 14.8, 10.676, -0.495, 0.407],
    [9.6, -7.483, 4.123, 1.151, 7.38, 5.914, -0.769, 0.369],
    [12.8, -4.514, 2.321, 4.397, 9.013, 6.26, -0.481, 0.341],
    [16, -1.998, 1.921, 5.583, 5.623, 3.778, -0.143, 0.201],
    [19.2, -1.754, 1.983, 5.715, 4.892, 3.278, 0.244, 0.227],
    [22.4, 1.786, 4.178, 4.031, 10.118, 6.691, 0.06, 0.137],
    [25.6, 6.725, 2.344, 2.636, 5.971, 4.312, 0.264, 0.256],
    [28.8, 5.52, 5.411, 1.02, 12.65, 8.601, 0.703, 0.23],
    [32, 0.451, 10.17, -0.638, 12.222, 8.31, 0.583, 0.169],
    [35.2, -0.327, 8.966, 0.11, 19.956, 13.815, 0.088, 0.356],
    [duration, ...opening.target, opening.width, opening.height, opening.yaw, opening.pitch],
  ],
  3.2,
)
export function tour(t: number) {
  return t >= 0 && t < duration ? dolly(t) : undefined
}
