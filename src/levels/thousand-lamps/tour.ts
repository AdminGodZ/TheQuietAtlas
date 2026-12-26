import type { Framing, Lighting, Opening } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'

export const opening: Opening = {
  target: [0, 10.75, -0.4],
  width: 31,
  height: 28.6,
  yaw: -0.16,
  pitch: 0.13,
  distance: 46,
  playView: { target: [0, 10.75, -0.4], width: 28.6, height: 28.6, yaw: -0.16, pitch: 0.13 },
  // Held upright, the lamps reach from one edge of the picture to the other.
  tallView: { target: [0.28, 10.4, -0.4], width: 29.2, height: 28.6, yaw: -0.16, pitch: 0.13 },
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
  stairs: { target: [-1.2, 10.2, -4.9], width: 17, height: 16.5, yaw: Math.PI + 0.36, pitch: 0.33 },
  flags: { target: [-7.4, 13.4, 1.2], width: 11, height: 8.6, yaw: -0.95, pitch: 0.12 },
  kitchen: { target: [6.5, 2.02, 3.1], width: 5.5, height: 3.45, yaw: -0.62, pitch: 0.03 },
  summit: { target: [0.3, 19.7, -2], width: 10.5, height: 8.4, yaw: -0.42, pitch: 0.2 },
}
// Three hours of the same evening: the last minute of sun, its afterglow, and night.
export const dusk: Lighting = {
  extent: 17.5,
  key: [-20, 8, 6.5, 5.2, 0xffb765],
  edge: [15, 9, -13, 1.1, 0x9dc6ff],
  fill: [0.34, 0xb4d0ff],
  sky: [0x9fc6ff, 0x93a2c4, 1.02],
  fog: [0xa9b6d4, 0.0024],
  sea: [0x4a6aa0, 0x90a8cc, 0xffe0b4],
  shadows: 0xb4cbf7,
  shafts: 0xd8a868,
  saturation: 1.12,
}
export const glowing: Lighting = {
  ...dusk,
  key: [-19, 13, 9, 2.0, 0xffa98c],
  edge: [15, 9, -13, 0.95, 0x8fb0ff],
  fill: [0.24, 0xa6c0ff],
  sky: [0x7ea4f0, 0x6474a8, 0.86],
  fog: [0x5a74ac, 0.0026],
  shadows: 0xa6bff4,
  shafts: 0x8a80a0,
}
export const dark: Lighting = {
  ...dusk,
  key: [-18, 19, 12, 1.0, 0x8fabff],
  edge: [15, 9, -13, 0.62, 0x86a0ff],
  fill: [0.12, 0x9ab0ff],
  sky: [0x5070c8, 0x3c4880, 0.62],
  fog: [0x182650, 0.0028],
  shadows: 0x8ea6f0,
  shafts: 0x5b6ea0,
  saturation: 1.16,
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
    [0, 10, 0, 27, 23, -0.12, 0.13],
  ],
  0.42,
  0.05,
)
