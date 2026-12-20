import { cameraPath } from '../../world/path.ts'
import type { Framing } from '../../game/types'

export const opening: Framing = {
  target: [0.164, 4.128, -0.02],
  yaw: 0.367,
  pitch: 0.344,
  width: 27.97,
  height: 19.871,
}
export const orbitDuration = 12
export function orbit(seconds: number): Framing {
  const phase = (2 * Math.PI * seconds) / orbitDuration
  const turn = Math.sin(phase),
    rise = (1 - Math.cos(phase)) * 0.5
  return {
    yaw: opening.yaw + 0.252 * turn,
    pitch: opening.pitch + 0.079 * rise - 0.029 * turn,
    width: opening.width * (1 + 0.029 * turn + 0.012 * rise),
    height: opening.height * (1 + 0.041 * turn + 0.047 * rise),
    target: [
      opening.target[0] + 0.34 * turn,
      opening.target[1] - 0.062 * rise,
      opening.target[2] + 0.25 * rise,
    ],
  }
}

const glide = cameraPath(
  [
    [0, ...opening.target, opening.width, opening.height, opening.yaw, opening.pitch],
    [3.2, 0.416, 4.053, 0.012, 23.17, 16.922, 0.557, 0.369],
    [6.4, -0.566, 4.248, 0.011, 14.319, 9.918, 0.811, 0.352],
    [9.6, -0.866, 4.651, 1.129, 8.486, 5.466, 0.659, 0.283],
    [12.8, -0.877, 2.979, 0.331, 6.277, 3.66, 0.454, 0.322],
    [16, -0.832, 2.891, 0.269, 4.78, 2.521, 0.335, 0.369],
    [19.2, -1.193, 2.842, 0.508, 5.86, 3.362, 0.312, 0.334],
    [22.4, -2.312, 2.925, 2.329, 8.32, 5.313, 0.301, 0.316],
    [25.6, -3.134, 2.563, 4.627, 8.672, 5.294, 0.506, 0.318],
    [28.8, -2.667, 2.481, 4.683, 10.127, 6.426, 0.706, 0.437],
    [32, 0.412, 2.779, 3.961, 15.64, 10.274, 0.617, 0.571],
    [35.2, 0.726, 3.691, 1.631, 22.51, 16.136, 0.414, 0.477],
    [38.4, ...opening.target, opening.width, opening.height, opening.yaw, opening.pitch],
  ],
  3.2,
)
export function tour(seconds: number) {
  if (seconds < 0 || seconds >= 38.4) return
  return glide(seconds)
}
