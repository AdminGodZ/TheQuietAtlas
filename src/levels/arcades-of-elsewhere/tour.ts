import type { Framing, Lighting, Opening } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'

export const opening: Opening = {
  target: [0.5, 3.2, -1],
  width: 27,
  height: 17.4,
  yaw: 0.6,
  pitch: 0.37,
  distance: 25,
  flyover: 9,
  panBounds: [
    [-12, 0.1, -12],
    [12, 12, 11],
  ],
}
export const views: Record<string, Framing> = {
  square: { target: [-1.2, 3.6, -3], width: 17, height: 10, yaw: 0.34, pitch: 0.1 },
  tower: { target: [0.6, 7.4, -9.6], width: 11, height: 12, yaw: 0.5, pitch: 0.06 },
  fountain: { target: [1.9, 1.95, 4.9], width: 7, height: 4.4, yaw: 0.26, pitch: 0.24 },
  station: { target: [0.7, 4.3, -6.4], width: 12, height: 7.6, yaw: 1.2, pitch: 0.42 },
  stairs: { target: [4.9, 2.7, -1.2], width: 7.4, height: 5.6, yaw: 0.42, pitch: 0.3 },
  statue: { target: [7.0, 1.75, 5.5], width: 4.6, height: 3.1, yaw: 0.6, pitch: 0.2 },
  peacock: { target: [0.72, 2.66, -0.45], width: 3.7, height: 2.35, yaw: 0.34, pitch: 0.17 },
}
// The island lights itself. The stage only grades the finished picture, so it
// is asked to leave the colours alone.
export const light: Lighting = {
  extent: 4,
  key: [9, 12, -10, 0, 0xffffff],
  edge: [5, 8, 8, 0, 0xffffff],
  fill: [0, 0xffffff],
  sky: [0xffffff, 0xffffff, 0],
  fog: [0xffffff, 0],
  sea: [0x000000, 0x000000, 0x000000],
  shafts: 0x000000,
  shadows: 0xf4fbff,
  saturation: 1.08,
}
export const { tour, orbit } = cameras(
  opening,
  [
    [0, 2.4, -1, 21, 13.6, 0.5, 0.44],
    [-0.5, 3.6, -3, 16, 10.5, 0.34, 0.24],
    [-4, 5, -7.6, 11, 7.6, 0.3, 0.2],
    [0.4, 7.2, -9, 12, 11, 0.5, 0.12],
    [3.8, 3, -2, 10, 7.2, 0.5, 0.32],
    [7.2, 2, 4.8, 8, 5.4, 0.74, 0.3],
    [3.2, 1.8, 5.2, 7.2, 4.8, 0.66, 0.36],
    [0.9, 2.6, 1, 6.4, 4.4, 0.7, 0.34],
    [-3.6, 1.8, 5.6, 8, 5.4, 0.62, 0.42],
    [-6, 2.8, 0.4, 9.4, 6.4, 0.56, 0.44],
    [-1.4, 2.2, -0.4, 19, 12.4, 0.56, 0.5],
  ],
  0.24,
  0.05,
)
