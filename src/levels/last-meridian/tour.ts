import type { Framing, Lighting } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'
export const opening: Framing = {
  target: [0.317, 14.227, -0.717],
  width: 48.718,
  height: 45.317,
  yaw: 0.104,
  pitch: 0.297,
  distance: 63.841,
  flyover: 18,
  panBounds: [
    [-19.7, 0.41, -17.731],
    [19.71, 31.72, 16.619],
  ],
}
export const views: Record<string, Framing> = {
  sun: { target: [0.164, 10.371, 0.237], width: 39.317, height: 34.117, yaw: 0.027, pitch: 0.991 },
  dawn: { target: [-10.94, 19.17, -10.26], width: 6.617, height: 5.62, yaw: -0.17, pitch: 0.081 },
  moon: { target: [11.736, 18.719, -10.711], width: 9.468, height: 7.517, yaw: 0.327, pitch: 0.163 },
  garden: {
    target: [-6.181, 5.334, -0.914],
    width: 12.361,
    height: 9.813,
    yaw: -0.413,
    pitch: 0.577,
  },
  rings: {
    target: [0.547, 22.697, -12.026],
    width: 24.576,
    height: 22.831,
    yaw: -0.132,
    pitch: 0.061,
  },
  forge: { target: [-15.654, 6.417, 9.147], width: 8.433, height: 6.194, yaw: -0.263, pitch: 0.174 },
  gate: { target: [16.129, 6.761, 6.921], width: 8.961, height: 7.153, yaw: 0.71, pitch: 0.211 },
  nadir: { target: [-2.941, 5.147, 12.864], width: 8.671, height: 6.729, yaw: -0.194, pitch: 0.168 },
}
export const light: Lighting = {
  extent: 29.6,
  key: [-22.117, 32.17, 18.7, 5.66, 0xffdfa2],
  edge: [21.134, 18.537, -16.317, 4.391, 0xff9673],
  fill: [0.801, 0xffd5af],
  sky: [0xbcdfff, 0x846892, 1.243],
  fog: [0xc088af, 0.00454],
  sea: [0x3a366c, 0x36264e, 0xffca83],
  shadows: 0x6e8cec,
  shafts: 0xffb991,
  saturation: 1.087,
}
export const dark: Lighting = {
  extent: 29.6,
  key: [-22.117, 32.17, 18.7, 3.011, 0x9eb7ff],
  edge: [21.134, 18.537, -16.317, 4.461, 0x59ccff],
  fill: [0.517, 0xb2a9ff],
  sky: [0x9d9cff, 0x5961a2, 0.883],
  fog: [0x353687, 0.00537],
  sea: [0x1b1a51, 0x0e1b42, 0x7a8df4],
  shadows: 0x91acff,
  shafts: 0x758aff,
  saturation: 1.124,
}
export const { tour, orbit } = cameras(
  opening,
  [
    [-0.463, 16.714, -3.441, 38.626, 32.623, -0.413, 0.187],
    [-4.713, 22.632, -10.741, 26.768, 17.741, -0.627, 0.132],
    [0.521, 22.716, -11.861, 18.667, 12.149, -0.053, 0.023],
    [10.519, 19.418, -10.268, 13.339, 9.078, 0.342, 0.134],
    [12.726, 13.266, -4.652, 18.243, 12.416, 0.933, 0.231],
    [15.343, 7.964, 5.632, 12.391, 8.389, 0.889, 0.29],
    [8.661, 7.631, 8.462, 17.635, 11.151, 0.417, 0.291],
    [0, 5.647, 11.813, 15.351, 9.461, -0.044, 0.194],
    [-12.453, 6.462, 9.167, 14.914, 9.013, -0.364, 0.261],
    [-13.113, 9.168, 2.983, 19.681, 13.813, -0.791, 0.671],
    [-0.734, 11.118, 0.362, 31.017, 28.517, -0.251, 0.783],
  ],
  0.531,
  0.157,
)
