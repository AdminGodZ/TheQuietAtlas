import type { Framing, Lighting } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'
export const opening: Framing = {
  target: [0.316, 5.497, 0.469],
  width: 49.654,
  height: 33.677,
  yaw: -0.191,
  pitch: 0.382,
  distance: 57.9,
  flyover: 17,
  panBounds: [
    [-20.61, 0.011, -14.42],
    [20.61, 19.631, 14.779],
  ],
}
export const views: Record<string, Framing> = {
  sound: { target: [0.217, 1.44, 5.831], width: 43.726, height: 22.654, yaw: 0.043, pitch: 0.831 },
  deck: { target: [-7.213, 6.347, -0.231], width: 11.274, height: 7.876, yaw: -0.653, pitch: 0.266 },
  cove: { target: [-0.709, 2.338, 5.418], width: 8.251, height: 5.127, yaw: -0.132, pitch: 0.191 },
  ice: { target: [0.217, 2.716, -6.317], width: 44.111, height: 21.748, yaw: 3.076, pitch: 0.91 },
  tent: { target: [-9.779, 3.636, 2.371], width: 7.972, height: 5.971, yaw: -0.631, pitch: 0.196 },
  bones: { target: [9.247, 5.343, 1.286], width: 15.927, height: 13.743, yaw: 0.781, pitch: 0.289 },
  top: { target: [0.373, 1.671, 0.724], width: 46.527, height: 33.983, yaw: 0.037, pitch: 1.396 },
}
export const light: Lighting = {
  key: [-16.214, 16.646, 9.161, 4.199, 0xb9e7ff],
  edge: [12.483, 11.736, -10.937, 4.871, 0x59febf],
  fill: [0.719, 0xffb39c],
  sky: [0xa6c9ff, 0x677eaf, 0.787],
  fog: [0x5b89be, 0.00549],
  sea: [0x09436d, 0x0b213e, 0x2c6475],
  shafts: 0x7194cb,
  shadows: 0x799bee,
  saturation: 1.13,
}
export const { tour, orbit } = cameras(
  opening,
  [
    [-1.754, 8.93, -0.448, 32.912, 21.761, -0.571, 0.137],
    [-4.578, 11.472, 0.963, 17.781, 12.434, -0.287, 0.121],
    [-6.379, 7.091, 1.341, 12.172, 8.413, -0.371, 0.223],
    [-9.357, 4.231, 1.647, 9.12, 6.32, -0.663, 0.184],
    [-6.732, 3.156, 3.717, 9.873, 6.921, -0.281, 0.139],
    [-0.351, 2.169, 5.42, 9.876, 6.133, 0.171, 0.234],
    [4.981, 3.241, 4.384, 12.85, 7.39, 0.239, 0.166],
    [9.938, 4.403, 3.191, 13.053, 9.314, 0.936, 0.224],
    [9.636, 8.141, -1.976, 16.435, 11.876, 1.62, 0.274],
    [4.126, 7.468, -1.199, 26.631, 18.931, 1.21, 0.659],
    [1.747, 5.014, 0.026, 37.31, 24.641, 0.552, 0.616],
  ],
  0.751,
  0.226,
)
