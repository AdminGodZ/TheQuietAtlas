import type { Framing, Lighting, Opening } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'

export const opening: Opening = {
  target: [-1.75, 6.15, 1],
  width: 36,
  height: 24.4,
  yaw: 0.3,
  pitch: 0.145,
  distance: 42,
  flyover: 13,
  panBounds: [
    [-12.5, 0.4, -7],
    [11.5, 15.5, 9.5],
  ],
  playView: { target: [-0.35, 4.2, 2.6], width: 20.6, height: 13.4, yaw: 0.1, pitch: 0.2, distance: 34 },
  // Upright, the stones, the branch and the ledges share the whole width.
  tallView: { target: [-0.6, 5.0, 4], width: 18.1, height: 21, yaw: 0.1, pitch: 0.22, distance: 25 },
}
export const views: Record<string, Framing> = {
  cliff: { target: [-9.6, 5.6, 0.2], width: 15.5, height: 12.5, yaw: -0.42, pitch: 0.06 },
  stones: { target: [1.75, 1.35, 6.4], width: 12.2, height: 5.6, yaw: 0.06, pitch: 0.24 },
  goats: { target: [-1.6, 6.15, 1.4], width: 11.8, height: 8.6, yaw: 0.12, pitch: 0.12 },
  trees: { target: [-3.6, 14.4, -2.7], width: 11.5, height: 7.4, yaw: 0.52, pitch: 0.2 },
  cave: { target: [-5.72, 1.08, -2], width: 4.5, height: 3, yaw: 0.03, pitch: 0.03, distance: 6.4 },
  cove: { target: [9.35, 0.7, 6.9], width: 6.4, height: 4.6, yaw: 0.4, pitch: 0.36 },
  top: { target: [8.2, 7.55, -2.6], width: 5.8, height: 4.2, yaw: 0.5, pitch: 0.3 },
}
export const light: Lighting = {
  extent: 18.5,
  key: [-20.5, 23.1, 15, 7.9, 0xffefd4],
  edge: [12, 9, -14, 1.5, 0xbfe6ff],
  fill: [0.3, 0xd8f0ff],
  sky: [0x8fc3f7, 0x9fb6a4, 1.2],
  fog: [0xb9dfe8, 0.0016],
  sea: [0x2fb5b2, 0x0d5f8c, 0xffffff],
  shafts: 0x6b7c80,
  shadows: 0xd9ecf6,
  saturation: 1.12,
  bias: 0.034,
}
export const { tour, orbit } = cameras(
  opening,
  [
    [-5.2, 8.2, 0.6, 27, 18.5, 0.05, 0.11],
    [-8.6, 9.6, 0, 17, 12, -0.3, 0.08],
    [-3.8, 14, -2.6, 12.5, 8.4, 0.24, 0.17],
    [1.6, 13, -2.2, 13.5, 9, 0.56, 0.24],
    [7.6, 8, -2.4, 9, 6.6, 0.6, 0.32],
    [8.6, 2.6, 3.6, 9.5, 7, 0.48, 0.32],
    [4.2, 1.7, 6, 9.4, 5.8, 0.2, 0.25],
    [-0.6, 3.2, 4.2, 9.6, 6.6, 0.06, 0.18],
    [-4, 3.6, 3.4, 8.2, 5.6, 0.08, 0.14],
    [-6, 1.6, 3.4, 7.4, 5.2, 0.02, 0.13],
    [-3.6, 5.2, 1.8, 24, 16, 0.12, 0.14],
  ],
  0.24,
  0.05,
)
