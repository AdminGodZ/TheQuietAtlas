import type { Framing } from '../../game/types'
import { cameraPath } from '../../world/path.ts'
export const opening: Framing = {
  target: [0, 4.37, 1.026],
  yaw: -0.329,
  pitch: 0.293,
  width: 29.143,
  height: 20.21,
  distance: 35,
  flyover: 7.42,
}
export const views: Record<string, Framing> = {
  stage: { target: [0, 4.394, 1.704], yaw: 0, pitch: 0.067, width: 12.13, height: 7.48 },
  back: { target: [0, 3.225, -2.588], yaw: Math.PI, pitch: 0.078, width: 11.597, height: 5.927 },
  loft: { target: [0, 6.332, -2.821], yaw: 3.061, pitch: 0.131, width: 8.162, height: 5.278 },
  drawing: { target: [0, 6.257, -3.388], yaw: Math.PI, pitch: 0.061, width: 6.365, height: 3.246 },
  audience: { target: [0.49, 1.474, 6.243], yaw: -0.283, pitch: 0.226, width: 3.97, height: 2.983 },
  quay: { target: [3.717, 1.803, 6.091], yaw: 0.217, pitch: 0.467, width: 10.456, height: 6.971 },
  wheel: { target: [-5.853, 1.47, 4.794], yaw: -0.391, pitch: 0.482, width: 10.443, height: 7.919 },
  salon: { target: [7.662, 2.767, -1.127], yaw: 1.563, pitch: 0.326, width: 5.689, height: 4.567 },
}
export const orbitDuration = 12
export function orbit(t: number): Framing {
  const a = (t * Math.PI * 2) / orbitDuration
  const sway = Math.sin(a),
    rise = (1 - Math.cos(a)) * 0.5
  return {
    ...opening,
    target: [
      opening.target[0] + 0.283 * sway,
      opening.target[1] + 0.192 * rise,
      opening.target[2] - 0.146 * sway,
    ],
    yaw: opening.yaw + 0.229 * sway,
    pitch: opening.pitch + 0.054 * rise + 0.027 * sway,
    width: opening.width * (1 + 0.019 * sway + 0.013 * rise),
    height: opening.height * (1 + 0.025 * rise),
  }
}

export const duration = 38.4
const dolly = cameraPath(
  [
    [0, ...opening.target, opening.width, opening.height, opening.yaw, opening.pitch],
    [3.2, -1.316, 4.373, 1.346, 24.7, 16.372, -0.668, 0.354],
    [6.4, -6.277, 2.217, 3.721, 11.388, 7.775, -0.564, 0.219],
    [9.6, -3.816, 1.138, 5.11, 9.61, 6.136, -0.258, 0.247],
    [12.8, 0.159, 1.492, 6.266, 4.818, 3.004, -0.224, 0.288],
    [16, 0.495, 1.431, 6.328, 3.614, 2.268, 0.091, 0.204],
    [19.2, 2.927, 1.917, 6.214, 7.71, 4.994, 0.391, 0.376],
    [22.4, 6.629, 2.253, 5.926, 5.916, 3.934, 0.302, 0.254],
    [25.6, 5.443, 5.606, 1.968, 10.276, 6.967, 0.527, 0.231],
    [28.8, 2.14, 7.731, 2.179, 8.615, 5.447, 0.274, 0.194],
    [32, -0.287, 8.136, 2.738, 7.852, 4.939, -0.211, 0.158],
    [35.2, -1.063, 6.173, 1.482, 19.659, 13.144, -0.517, 0.317],
    [duration, ...opening.target, opening.width, opening.height, opening.yaw, opening.pitch],
  ],
  3.2,
)
export function tour(t: number) {
  if (t < 0 || t >= duration) return
  const f = dolly(t)
  if (!f) return
  // Hold the dolly above the dock when moving between its two close views.
  f.pitch = Math.max(0.093, f.pitch)
  return f
}
