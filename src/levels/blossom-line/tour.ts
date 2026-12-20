import { cameraPath } from '../../world/path.ts'
import type { Framing } from '../../game/types'

export const opening: Framing = {
  target: [0.424, 4.041, 0.531],
  width: 25.31,
  height: 18.21,
  pitch: 0.314,
  yaw: 0.337,
  flyover: 9.11,
  panBounds: [
    [-10, 0.26, -9],
    [10.7, 11, 8.51],
  ],
}

export const shots: Record<string, Framing> = {
  mill: { target: [-3.733, 2.308, -6.57], width: 9.722, height: 6.957, pitch: 0.219, yaw: -2.759 },
  jetty: { target: [-4.117, 0.971, 6.179], width: 7.516, height: 4.754, pitch: 0.56, yaw: 0.321 },
  sleeper: { target: [0.643, 7.105, -0.053], width: 3.35, height: 2.287, pitch: 0.209, yaw: 0.43 },
  tram: { target: [-2.39, 5.18, -0.22], width: 10.43, height: 6.74, pitch: 0.851, yaw: 0.23 },
  station: { target: [5.78, 4.97, -3.13], width: 6.644, height: 5.28, pitch: 0.908, yaw: 0.302 },
  passage: { target: [-0.76, 1.852, 0.066], width: 6.52, height: 5.013, pitch: 0.029, yaw: 0.061 },
  platform: {
    target: [5.514, 3.359, 3.23],
    width: 8.793,
    height: 8.414,
    pitch: 0.22,
    yaw: 0.037,
  },
}

export const orbitDuration = 12
export function orbit(t: number): Framing {
  const a = (t * Math.PI * 2) / orbitDuration,
    u = Math.sin(a),
    s = 0.5 - 0.5 * Math.cos(a)
  return {
    ...opening,
    yaw: opening.yaw + 0.269 * u,
    pitch: opening.pitch + 0.077 * s + 0.029 * u,
    target: [
      opening.target[0] - 0.18 * u,
      opening.target[1] + 0.151 * s,
      opening.target[2] + 0.077 * u,
    ],
    width: opening.width + 0.41 * s,
    height: opening.height + 0.212 * s,
  }
}
export const duration = 38.4
const path = cameraPath(
  [
    [0, ...opening.target, opening.width, opening.height, opening.yaw, opening.pitch],
    [3.2, -0.736, 4.483, 0.137, 22.573, 15.561, 0.57, 0.368],
    [6.4, -1.627, 6.326, 0.119, 11.337, 7.626, 0.712, 0.328],
    [9.6, 0.596, 6.993, 0.071, 4.747, 3.197, 0.572, 0.239],
    [12.8, 0.626, 7.062, 0.091, 3.053, 2.024, 0.246, 0.196],
    [16, -0.866, 6.431, 0.318, 8.124, 5.571, 0.113, 0.197],
    [19.2, 1.017, 5.157, 0.992, 7.978, 5.641, 0.474, 0.189],
    [22.4, 2.726, 4.262, 1.876, 4.944, 3.314, 0.092, 0.161],
    [25.6, 0.48, 3.119, 1.536, 9.066, 6.214, 0.139, 0.187],
    [28.8, -0.707, 1.84, 1.715, 6.619, 4.266, -0.04, 0.063],
    [32, -4.145, 1.009, 5.862, 8.518, 5.63, -0.336, 0.442],
    [35.2, -2.729, 2.936, 3.183, 18.786, 12.987, -0.02, 0.426],
    [duration, ...opening.target, opening.width, opening.height, opening.yaw, opening.pitch],
  ],
  3.2,
)
export function tour(seconds: number) {
  return seconds < 0 || seconds >= duration ? undefined : path(seconds)
}
