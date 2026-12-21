import type { Framing, Lighting } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'
export const opening: Framing = {
  target: [0.237, 4.979, 0.429],
  width: 29.036,
  height: 20.731,
  yaw: 0.378,
  pitch: 0.334,
  distance: 36,
  flyover: 12,
  panBounds: [
    [-11, 0.219, -8.21],
    [11.42, 13.41, 8.591],
  ],
}
export const views: Record<string, Framing> = {
  quay: { target: [0.047, 1.698, 5.721], width: 10.448, height: 6.889, pitch: 0.371, yaw: 0.401 },
  studio: { target: [7.672, 3.053, 2.469], width: 5.141, height: 4.047, pitch: 0.349, yaw: 0.131 },
  needle: { target: [-3.487, 5.921, 0.428], width: 8.376, height: 6.218, pitch: 0.222, yaw: -0.352 },
  terrace: { target: [2.149, 2.854, 4.064], width: 5.441, height: 3.521, pitch: 0.214, yaw: 0.117 },
  weave: { target: [0.31, 3.881, -5.807], width: 10.101, height: 6.917, pitch: 0.094, yaw: Math.PI },
  roof: { target: [3.974, 9.099, -0.453], width: 11.174, height: 8.896, pitch: 0.226, yaw: 1.123 },
  fountain: {
    target: [-6.311, 2.209, 4.412],
    width: 8.412,
    height: 6.093,
    pitch: 0.316,
    yaw: -0.741,
  },
}
export const light: Lighting = {
  key: [-11.126, 20.456, 11.78, 5.978, 0xffedc1],
  edge: [9.611, 9.23, -8.111, 2.686, 0xffdb92],
  fill: [1.136, 0xc2edf9],
  sky: [0xd3efff, 0x76b5b6, 1.119],
  fog: [0x84bfda, 0.00584],
  sea: [0x087785, 0x2877a2, 0xafccbb],
  shafts: 0x878477,
  shadows: 0xb8e2ff,
  saturation: 1.141,
}
export const { tour, orbit } = cameras(
  opening,
  [
    [0.347, 5.129, 0.49, 26.06, 18.418, 0.794, 0.311],
    [4.928, 8.638, -0.134, 11.321, 8.158, 1.286, 0.261],
    [2.337, 10.097, 0.13, 11.127, 7.637, 0.686, 0.207],
    [-2.737, 7.672, 0.719, 11.762, 7.561, -0.087, 0.256],
    [-4.021, 5.563, 0.928, 6.786, 4.711, -0.337, 0.257],
    [-6.417, 3.557, 3.315, 9.227, 6.673, -0.673, 0.219],
    [-3.896, 1.781, 5.139, 9.745, 6.918, -0.116, 0.318],
    [1.286, 2.461, 4.518, 7.091, 4.32, 0.11, 0.192],
    [2.23, 2.936, 4.226, 4.822, 3.331, 0.389, 0.227],
    [6.782, 3.383, 3.186, 9.51, 6.541, 0.651, 0.318],
    [2.349, 4.158, 0.56, 22.14, 15.427, 0.716, 0.364],
  ],
  0.286,
  0.077,
)
