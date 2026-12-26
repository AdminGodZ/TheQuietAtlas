import type { Framing, Lighting, Opening } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'

export const opening: Opening = {
  target: [0, 10.75, -0.4],
  width: 31,
  height: 28.6,
  yaw: 0.13,
  pitch: 0.13,
  distance: 46,
  // On an upright phone the outer rocks touch the edges, but no lamp does.
  playView: { target: [0, 10.75, -0.4], width: 28.6, height: 28.6, yaw: 0.13, pitch: 0.13 },
  flyover: 9,
  panBounds: [
    [-15, 0.6, -8],
    [15, 25, 9],
  ],
}
export const views: Record<string, Framing> = {
  mountain: { target: [0.2, 11.4, -1], width: 31, height: 28.5, yaw: -0.62, pitch: 0.06 },
  court: { target: [-1.75, 2.45, 5.1], width: 7.6, height: 4.9, yaw: 0.2, pitch: 0.12 },
  hall: { target: [0.75, 6.85, 0], width: 5, height: 3.7, yaw: 0.05, pitch: 0.05 },
  stairs: { target: [0.2, 9.4, -4.9], width: 18, height: 20, yaw: Math.PI - 0.5, pitch: 0.26 },
  flags: { target: [-7.4, 13.4, 1.2], width: 11, height: 8.6, yaw: -0.95, pitch: 0.12 },
  kitchen: { target: [6.5, 2.02, 3.1], width: 5.5, height: 3.45, yaw: -0.62, pitch: 0.03 },
  summit: { target: [0.3, 19.7, -2], width: 10.5, height: 8.4, yaw: -0.42, pitch: 0.2 },
}
// Two hours of the same evening. The island moves from the first to the second.
export const dusk: Lighting = {
  extent: 17.5,
  key: [-18, 19, 12, 3.8, 0xdcdaff],
  edge: [15, 9, -13, 2.1, 0xff9aa6],
  fill: [0.3, 0xb7b2ff],
  sky: [0x8ea2f2, 0x8d7fbd, 0.94],
  fog: [0x6f75b8, 0.0028],
  sea: [0x3c4a8c, 0x5a62a8, 0xc9b6e6],
  shadows: 0xa3b0f2,
  shafts: 0x5b62a0,
  saturation: 1.16,
}
export const dark: Lighting = {
  ...dusk,
  key: [-18, 19, 12, 1.0, 0x8fa6ff],
  edge: [15, 9, -13, 0.62, 0x8a86ff],
  fill: [0.12, 0x9aa0ff],
  sky: [0x5064c8, 0x40407c, 0.62],
  fog: [0x1b2350, 0.0028],
  shadows: 0x8ea0f0,
}
export const { tour, orbit } = cameras(
  opening,
  [
    [0, 11, 0, 28, 24, 0.35, 0.16],
    [-1.8, 2.6, 5, 9, 6, 0.3, 0.14],
    [2, 5, 4, 12, 8, 0.5, 0.16],
    [6, 8, 2, 14, 10, 0.7, 0.18],
    [8, 14, 0, 15, 12, 0.4, 0.14],
    [1, 19, -2, 13, 10, -0.2, 0.2],
    [-6, 14, 0, 14, 11, -0.6, 0.14],
    [-9, 8, 1, 14, 10, -0.5, 0.12],
    [-5, 5, 3, 13, 9, -0.2, 0.14],
    [0, 8, 2, 20, 15, 0, 0.14],
    [0, 10, 0, 27, 23, 0.1, 0.13],
  ],
  0.42,
  0.05,
)
