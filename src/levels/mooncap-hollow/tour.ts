import type { Framing, Lighting } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'
export const opening: Framing = {
  target: [-0.264, 5.013, 0.384],
  yaw: 0.318,
  pitch: 0.269,
  distance: 35,
  width: 27.713,
  height: 20.203,
  flyover: 12,
  panBounds: [
    [-11, 0.18, -8.6],
    [11, 13, 8.77],
  ],
}
export const views: Record<string, Framing> = {
  village: { target: [-1.084, 4.561, 1.583], yaw: 0.273, pitch: 0.157, width: 9.711, height: 6.117 },
  shop: { target: [-1.132, 4.314, 0.487], yaw: 0, pitch: 0.152, width: 5.649, height: 3.674 },
  brook: { target: [-5.56, 1.91, 4.94], yaw: 0.171, pitch: 0.326, width: 7.74, height: 5.02 },
  hollow: { target: [5.826, 2.733, 2.648], yaw: 0.089, pitch: 0.151, width: 5.344, height: 3.267 },
  nursery: {
    target: [-0.043, 4.119, -7.746],
    yaw: Math.PI,
    pitch: 0.057,
    width: 7.91,
    height: 7.196,
  },
  perch: { target: [-1.07, 8.238, -0.222], yaw: -0.736, pitch: 0.089, width: 12.047, height: 7.556 },
  ferry: { target: [5.056, 1.007, 6.51], yaw: 0.148, pitch: 0.429, width: 7.477, height: 4.976 },
}
export const light: Lighting = {
  key: [-11.81, 17.651, 7.26, 4.612, 0xc8daff],
  edge: [10.167, 9, -8, 3.962, 0x75f7fc],
  fill: [0.772, 0xffb9b3],
  sky: [0x949ddd, 0x456073, 0.816],
  fog: [0x3b567e, 0.00641],
  sea: [0x12485a, 0x213966, 0x378889],
  shafts: 0x80a2e9,
  shadows: 0xaccaef,
  saturation: 1.113,
}
export const { orbit, tour } = cameras(opening, [
  [-0.31, 5.331, -0.172, 24.272, 16.713, -0.107, 0.34],
  [-3.481, 7.743, -0.297, 13.476, 9.942, -0.436, 0.258],
  [-6.127, 4.163, 1.797, 9.164, 6.711, -0.426, 0.313],
  [-5.657, 1.813, 4.971, 7.737, 5.314, 0.076, 0.353],
  [-1.457, 4.363, 2.019, 8.154, 5.127, -0.131, 0.177],
  [0.201, 5.346, 2.144, 9.575, 6.226, 0.312, 0.104],
  [4.481, 2.989, 2.772, 8.227, 5.606, 0.114, 0.156],
  [5.792, 2.787, 2.923, 5.544, 3.528, 0.113, 0.161],
  [5.377, 0.978, 6.735, 7.637, 5.283, 0.286, 0.377],
  [4.326, 3.107, 3.151, 14.615, 9.451, 0.67, 0.369],
  [1.266, 5.079, 0.952, 23.987, 16.822, 0.491, 0.368],
])
