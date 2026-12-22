import type { Framing, Lighting, Opening } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'

export const opening: Opening = {
  playView: { target: [0, 6.05, 8.6], width: 27.8, height: 22.8, yaw: 0, pitch: 0.671 },
  target: [0, 24.544, -0.991],
  width: 55.783,
  height: 70.33,
  yaw: -0.066,
  pitch: 0.143,
  distance: 89.139,
  flyover: 21,
  panBounds: [
    [-21.331, 0.174, -16.17],
    [22.771, 57.061, 18.316],
  ],
}
export const views: Record<string, Framing> = {
  peak: { target: [0, 30.331, -3.273], width: 43.43, height: 55.173, yaw: 0.008, pitch: 0.011 },
  wings: { target: [0, 41.281, -4.347], width: 42.741, height: 28.83, yaw: -0.011, pitch: 0.052 },
  crown: {
    target: [-0.437, 45.998, -3.157],
    width: 15.317,
    height: 12.419,
    yaw: -0.163,
    pitch: 0.061,
  },
  aerie: { target: [-0.117, 5.931, 8.616], width: 27.517, height: 19.536, yaw: 0.028, pitch: 0.792 },
  falls: {
    target: [-13.971, 5.837, -1.244],
    width: 16.137,
    height: 12.117,
    yaw: -0.817,
    pitch: 0.18,
  },
  shrine: {
    target: [-0.416, 6.214, -12.381],
    width: 20.767,
    height: 14.699,
    yaw: 3.107,
    pitch: 0.18,
  },
  cradle: { target: [-0.083, 6.518, 8.746], width: 12.467, height: 9.486, yaw: 0.167, pitch: 0.159 },
}
export const light: Lighting = {
  extent: 53.8,
  key: [-20.416, 47.941, 23.633, 4.24, 0xffe3d1],
  edge: [19.221, 19.719, -22.61, 4.174, 0xbdd8ff],
  fill: [1.133, 0xcfc5ff],
  sky: [0xdaddff, 0x866095, 1.294],
  fog: [0x192448, 0.002715],
  sea: [0x27649d, 0x132361, 0x7ed9ff],
  shafts: 0x384277,
  shadows: 0x7381b3,
  saturation: 1.073,
}
export const { tour, orbit } = cameras(
  opening,
  [
    [-5.433, 12.311, 4.616, 37.871, 24.51, -0.42, 0.276],
    [-13.217, 6.583, -2.817, 19.167, 11.167, -1.151, 0.261],
    [-3.171, 6.136, -10.431, 24.123, 16.233, -2.598, 0.24],
    [0.336, 5.431, -12.56, 15.187, 9.127, -3.377, 0.153],
    [10.287, 7.078, -10.516, 28.641, 17.233, -4.671, 0.317],
    [6.13, 6.874, 7.734, 25.017, 16.377, -5.681, 0.377],
    [-0.773, 16.112, -1.553, 19.71, 13.333, -6.266, 0.124],
    [-0.314, 32.127, -3.288, 25.731, 18.161, -6.726, 0.163],
    [-0.314, 44.799, -3.071, 19.646, 13.17, -6.658, 0.091],
    [-0.171, 45.404, -3.916, 14.313, 9.814, -6.413, 0.076],
    [1.174, 39.68, -4.47, 46.614, 32.389, -5.877, 0.183],
  ],
  0.547,
  0.112,
)
