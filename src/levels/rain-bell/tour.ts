import type { Framing, Lighting } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'
export const opening: Framing = {
  target: [-0.537, 9.276, 0.168],
  width: 29.841,
  height: 29.941,
  yaw: 0.108,
  pitch: 0.272,
  distance: 39.214,
  flyover: 14,
  panBounds: [
    [-9.4, 0.72, -8.417],
    [9.719, 19.86, 8.341],
  ],
}
export const views: Record<string, Framing> = {
  canopy: { target: [-1.27, 15.746, 0.91], width: 18.461, height: 13.648, yaw: -0.219, pitch: 0.078 },
  grove: { target: [1.173, 7.584, 1.126], width: 23.842, height: 18.434, yaw: 0.341, pitch: 0.764 },
  fall: { target: [1.876, 3.261, 3.467], width: 7.114, height: 5.417, yaw: 0.318, pitch: 0.124 },
  nectar: { target: [-7.21, 12.82, 4.18], width: 5.71, height: 4.41, yaw: 0.716, pitch: 0.261 },
  hatch: { target: [-5.133, 3.989, 3.112], width: 5.817, height: 4.243, yaw: 0.161, pitch: 0.173 },
  ruin: { target: [4.863, 4.092, -0.792], width: 7.273, height: 5.682, yaw: 1.252, pitch: 0.227 },
  pool: { target: [-1.907, 1.316, 5.313], width: 6.617, height: 4.736, yaw: -0.186, pitch: 0.246 },
  roots: { target: [-0.232, 4.291, -3.997], width: 18.894, height: 11.791, yaw: 3.239, pitch: 0.344 },
}
export const light: Lighting = {
  key: [-11.414, 17.721, 8.541, 5.136, 0xffdfa4],
  edge: [9.491, 19.89, -8.177, 4.864, 0x9efef2],
  fill: [0.845, 0xffdeaf],
  sky: [0xbff3ff, 0x4e8e84, 1.057],
  fog: [0x73bdb1, 0.0068],
  sea: [0x145e56, 0x094249, 0xbdee92],
  shadows: 0x559dc3,
  shafts: 0x9fd96f,
  saturation: 1.13,
}
export const { tour, orbit } = cameras(
  opening,
  [
    [-0.529, 11.729, 0.791, 21, 19.831, 0.613, 0.087],
    [-1.44, 14.987, 0.317, 15.631, 11.241, 0.346, 0.048],
    [-2.33, 15.169, 0.771, 12.168, 8.061, -0.265, 0.102],
    [-6.244, 12.538, 3.126, 9.774, 6.571, -0.153, 0.166],
    [-6.41, 7.441, 1.307, 12.537, 8.659, -0.547, 0.319],
    [-5.193, 4.319, 2.878, 6.62, 4.241, -0.186, 0.139],
    [-4.296, 3.191, 3.946, 7.679, 5.417, 0.117, 0.184],
    [-1.644, 1.923, 5.48, 8.637, 5.411, 0.143, 0.319],
    [1.673, 2.811, 3.893, 8.367, 6.037, 0.21, 0.183],
    [4.368, 5.861, 2.419, 13.317, 8.471, 0.638, 0.277],
    [0.871, 8.617, 0.673, 19.273, 17.443, 0.916, 0.449],
  ],
  0.591,
  0.149,
)
