import type { Framing, Lighting } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'
import site from './layout.json' with { type: 'json' }
export const opening: Framing = {
  target: [-0.317, 8.774, 0.294],
  width: 43.627,
  height: 31.817,
  yaw: -0.237,
  pitch: 0.223,
  distance: 51.72,
  flyover: 17,
  panBounds: [
    [-19.9, 0.331, -13.44],
    [19.86, 21.457, 14.918],
  ],
}
export const views: Record<string, Framing> = {
  reef: { target: [-0.134, 5.043, 10.383], width: 23.641, height: 11.714, yaw: 0.092, pitch: 0.113 },
  grotto: {
    target: [-0.691, 15.121, -0.481],
    width: 15.417,
    height: 12.163,
    yaw: -0.231,
    pitch: 0.037,
  },
  trench: { target: [-0.07, 7.116, -10.511], width: 23.41, height: 11.821, yaw: 3.109, pitch: 0.114 },
  ruin: { target: [-15.173, 6.196, -0.341], width: 12.414, height: 9.521, yaw: -1.52, pitch: 0.138 },
  pearl: { target: [3.317, 3.461, 5.851], width: 5.571, height: 3.84, yaw: -0.297, pitch: 0.283 },
  vent: { target: [14.931, 6.231, 0.216], width: 13.327, height: 10.317, yaw: 1.311, pitch: 0.301 },
  bell: { target: [-2.617, 3.889, 4.167], width: 5.917, height: 4.461, yaw: -0.013, pitch: 0.116 },
}
export const inspection: Record<string, Framing> = { ...views }
site.posts.forEach(([x, y, z, yaw], i) => {
  inspection['read-' + i] = {
    target: [x!, y! + 0.619, z!],
    width: 10.576,
    height: 8.466,
    yaw: yaw!,
    pitch: 0.058,
  }
})
export const light: Lighting = {
  extent: 24,
  key: [-12.47, 26.317, 12.266, 5.14, 0xacf8ff],
  edge: [13.7, 17.4, -12.1, 5.131, 0x629fff],
  fill: [1.174, 0xffbd92],
  sky: [0x9febfc, 0x226288, 1.108],
  fog: [0x0b5282, 0.008014],
  sea: [0x072b35, 0x052044, 0x509ab2],
  shafts: 0x359aaa,
  shadows: 0x224277,
  saturation: 1.191,
}
export const { tour, orbit } = cameras(
  opening,
  [
    [-0.361, 11.629, -0.419, 33.117, 21.348, 0.483, 0.116],
    [-0.766, 16.897, -1.271, 22.811, 15.913, 0.431, 0.084],
    [-1.613, 14.816, 0.773, 16.826, 11.631, -0.141, 0.096],
    [-6.532, 12.614, -1.377, 19.148, 13.127, -0.789, 0.149],
    [-11.921, 8.771, 1.117, 17.21, 11.87, -1.127, 0.127],
    [-11.411, 6.073, 1.579, 14.312, 8.819, -1.227, 0.163],
    [-6.477, 5.523, 10.971, 10.114, 7.611, -0.413, 0.096],
    [1.648, 6.131, 7.914, 16.471, 8.431, 0.041, 0.369],
    [9.18, 11.377, 2.061, 16.417, 11.843, 0.712, 0.139],
    [9.267, 11.57, -1.367, 22.937, 15.886, 1.337, 0.37],
    [1.571, 9.663, -0.161, 34.331, 24.136, 0.795, 0.401],
  ],
  0.711,
  0.186,
)
