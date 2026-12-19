import { cameraPath } from '../../world/path.ts'
import type { Framing } from '../../game/types'

export const opening: Framing = {
  target: [0.164, 4.128, -0.02],
  yaw: 0.41,
  pitch: 0.396,
  width: 27.97,
  height: 20.346,
}
export const tour = cameraPath(
  [
    [0, ...opening.target, opening.width, opening.height, opening.yaw, opening.pitch],
    [4.8, -1.648, 4.479, -0.286, 18.13, 13.016, 0.625, 0.376],
    [9.6, -0.625, 4.084, 1.108, 9.334, 6.521, 0.527, 0.229],
    [14.4, -0.771, 3.071, 0.468, 4.853, 2.927, 0.486, 0.126],
    [19.2, -1.023, 3.294, 0.664, 7.064, 4.228, 0.416, 0.158],
    [24, -3.826, 2.584, 3.976, 8.746, 5.74, 0.587, 0.321],
    [28.8, -4.356, 2.749, 3.675, 12.131, 8.756, 0.831, 0.42],
    [33.6, -1.12, 3.932, 0.47, 22.394, 16.143, 0.704, 0.617],
    [38.4, ...opening.target, opening.width, opening.height, opening.yaw, opening.pitch],
  ],
  4.8,
)
