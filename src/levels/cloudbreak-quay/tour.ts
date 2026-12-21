import type { Framing, Lighting } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'
export const opening: Framing = {
  target: [0, 6.701, 0.628],
  width: 35.866,
  height: 24.287,
  yaw: 0.133,
  pitch: 0.237,
  distance: 42,
  flyover: 16,
  panBounds: [
    [-13.7, 0.226, -7.01],
    [13.7, 16.841, 9.121],
  ],
}
export const views: Record<string, Framing> = {
  aerie: { target: [0, 8.847, 3.751], width: 30.27, height: 16.081, yaw: 0, pitch: 0.113 },
  west: { target: [-9.074, 6.246, 4.693], width: 9.557, height: 5.976, yaw: -0.082, pitch: 0.181 },
  east: { target: [9.108, 6.016, 4.341], width: 9.861, height: 6.532, yaw: 0.176, pitch: 0.214 },
  envelope: {
    target: [-3.721, 11.971, 2.214],
    width: 15.644,
    height: 8.987,
    yaw: 0.139,
    pitch: 0.178,
  },
  cabin: { target: [10.093, 6.674, 0.127], width: 5.737, height: 3.741, yaw: 0.056, pitch: 0.183 },
  ridge: {
    target: [-11.397, 11.011, -5.441],
    width: 10.626,
    height: 10.816,
    yaw: -2.754,
    pitch: 0.117,
  },
  valley: { target: [-0.121, 3.121, 4.519], width: 11.133, height: 6.363, yaw: 0.451, pitch: 0.257 },
}
export const light: Lighting = {
  key: [-11.17, 17.624, 11.128, 5.746, 0xffdfad],
  edge: [11.931, 12.416, -10.331, 3.719, 0xffbc80],
  fill: [0.921, 0xffefc4],
  sky: [0xc9f0ff, 0x9d8480, 1.069],
  fog: [0x98b6c1, 0.00767],
  sea: [0x29677a, 0x244a7a, 0xeac582],
  shadows: 0x96cdf1,
  shafts: 0xba9385,
  saturation: 1.12,
}
export const { tour, orbit } = cameras(
  opening,
  [
    [-0.32, 7.614, 0.753, 29, 20, 0.56, 0.361],
    [-3.471, 12.057, 0.927, 19.663, 12.161, 0.769, 0.201],
    [-4.034, 12.321, 1.672, 13.148, 9.371, 0.009, 0.158],
    [-8.341, 10.261, 0.728, 11.264, 8.819, -0.931, 0.219],
    [-9.717, 6.143, 3.816, 10.431, 6.164, -0.549, 0.226],
    [-9.263, 6.181, 4.635, 8.761, 5.273, -0.107, 0.211],
    [-5.351, 5.226, 4.349, 12.439, 7.147, 0.016, 0.185],
    [0.403, 3.405, 4.73, 11.414, 7.774, 0.209, 0.171],
    [8.719, 5.466, 2.971, 12.453, 9.79, 0.361, 0.241],
    [9.336, 9.246, -0.227, 16.726, 11.613, 1.04, 0.323],
    [3.173, 6.379, 0.733, 25.356, 17.841, 0.846, 0.313],
  ],
  0.327,
  0.071,
)
