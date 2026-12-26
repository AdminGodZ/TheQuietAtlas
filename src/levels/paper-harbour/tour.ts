import type { Framing, Lighting, Opening } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'

export const opening: Opening = {
  target: [0.1, 1.85, 0.35],
  width: 27.4,
  height: 17.6,
  yaw: 0.24,
  pitch: 0.63,
  distance: 40,
  flyover: 9,
  panBounds: [
    [-12, 0.1, -9],
    [12, 9, 10],
  ],
}
export const views: Record<string, Framing> = {
  book: { target: [0, 1.2, -0.35], width: 20.4, height: 15.4, yaw: 0, pitch: 1.16 },
  town: { target: [0.05, 3.68, -4.2], width: 9.6, height: 8, yaw: 0.2, pitch: 0.26 },
  harbour: { target: [7.0, 2.55, -3.6], width: 7.4, height: 6.1, yaw: -0.42, pitch: 0.24 },
  light: { target: [-6.9, 3.75, -4.2], width: 7.6, height: 8.3, yaw: 0.42, pitch: 0.17 },
  mouse: { target: [-7.4, 1.6, 5.0], width: 4.2, height: 2.9, yaw: 0.5, pitch: 0.24 },
  fold: { target: [0.25, 0.98, 3.5], width: 5.0, height: 3.3, yaw: -0.3, pitch: 0.44 },
  desk: { target: [-1.5, 0.5, 8.1], width: 7.0, height: 4.6, yaw: -0.34, pitch: 0.36 },
}
export const light: Lighting = {
  extent: 15.2,
  key: [-17, 12.8, 2.6, 6.3, 0xffe9c8],
  edge: [10, 9, 13, 0.95, 0xd9e9ff],
  fill: [0.72, 0xfff0df],
  sky: [0xdcecff, 0xf5e4c9, 1.2],
  fog: [0xd6ebee, 0.0035],
  sea: [0x3dbcc0, 0x7ed6df, 0x8f8a74],
  shafts: 0x2c2a24,
  shadows: 0xe9efff,
  saturation: 1.2,
}
export const { tour, orbit } = cameras(
  opening,
  [
    [0.1, 1.9, 0.1, 22, 14, 0.5, 0.52],
    [0.1, 2.9, -2.6, 13, 9, 0.62, 0.36],
    [0.2, 3.0, -3.8, 9.6, 6.6, 0.12, 0.27],
    [6.4, 2.4, -3.2, 9.2, 6.2, -0.34, 0.33],
    [7.2, 1.7, 0.6, 8.2, 5.6, -0.62, 0.42],
    [3.6, 1.4, 3.8, 9.4, 6.4, -0.2, 0.52],
    [-0.4, 1.0, 6.4, 8.6, 5.8, -0.1, 0.44],
    [-6.2, 1.5, 4.0, 7.4, 5.2, 0.4, 0.4],
    [-7.0, 2.6, -1.6, 8.8, 6.6, 0.66, 0.32],
    [-6.6, 3.5, -3.6, 9.4, 7.6, 0.5, 0.26],
    [-1.6, 2.4, -0.8, 19, 12.4, 0.34, 0.5],
  ],
  0.24,
  0.05,
)
