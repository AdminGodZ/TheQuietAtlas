import type { Framing, Lighting } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'
export const opening: Framing = {
  target: [0.171, 5.963, 0.561],
  width: 44.517,
  height: 31.716,
  yaw: 0.413,
  pitch: 0.396,
  distance: 51.8,
  flyover: 16,
  panBounds: [
    [-14, 0.241, -11.641],
    [14, 17.782, 12.991],
  ],
}
export const views: Record<string, Framing> = {
  city: { target: [0.327, 4.774, 0.561], width: 32.587, height: 25.496, yaw: 0.138, pitch: 1.094 },
  port: { target: [-11.619, 2.717, 10.941], width: 11.612, height: 7.327, yaw: -0.174, pitch: 0.27 },
  roof: { target: [-0.126, 12.584, 0.37], width: 14.446, height: 11.843, yaw: 0.235, pitch: 0.122 },
  market: { target: [9.361, 3.963, 3.981], width: 14.781, height: 10.784, yaw: 1.054, pitch: 0.611 },
  gate: { target: [0.106, 4.377, 9.583], width: 7.441, height: 5.783, yaw: 0.118, pitch: 0.25 },
  pass: { target: [-0.491, 6.193, -5.726], width: 26.711, height: 14.742, yaw: 3.166, pitch: 0.737 },
  vault: { target: [-15.381, 5.309, -4.416], width: 9.63, height: 9.633, yaw: -1.069, pitch: 0.233 },
}
export const light: Lighting = {
  key: [-14.641, 12.497, 10.173, 4.687, 0xffe0a7],
  edge: [11.141, 13.191, -12.713, 5.327, 0xff9356],
  fill: [0.727, 0xffebe6],
  sky: [0x8ad2ff, 0x9a86bb, 1.166],
  fog: [0xe2a565, 0.00571],
  sea: [0x22877c, 0x14576d, 0xffac4c],
  shadows: 0x6977b6,
  shafts: 0xe28751,
  saturation: 1.114,
}
export const { tour, orbit } = cameras(
  opening,
  [
    [-1.114, 8.126, 0, 32.74, 21.98, -0.211, 0.227],
    [-0.34, 12.187, 0.446, 16.74, 12.538, -0.599, 0.161],
    [-0.474, 12.421, 0.137, 12.861, 9.613, -0.026, 0.12],
    [3.612, 10.728, 1.632, 14.984, 11.972, 0.883, 0.217],
    [7.866, 5.192, -0.42, 18.421, 12.536, 1.621, 0.456],
    [5.838, 5.867, -6.483, 17.14, 12.416, 2.466, 0.561],
    [-6.147, 5.758, -4.961, 18.763, 11.561, 3.749, 0.463],
    [-14.176, 4.716, -2.373, 12.499, 9.016, 4.866, 0.217],
    [-11.746, 2.681, 9.932, 12.731, 7.862, 5.707, 0.29],
    [0, 3.871, 9.63, 8.943, 6.09, 6.142, 0.671],
    [2.51, 5.87, 6.47, 20.79, 14.517, 6.61, 0.433],
  ],
  0.667,
  0.22,
)
