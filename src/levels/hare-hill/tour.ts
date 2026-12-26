import type { Framing, Lighting, Opening } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'

export const opening: Opening = {
  target: [0, 6.6, 0],
  width: 33,
  height: 20.4,
  yaw: 0.1,
  pitch: 0.2,
  distance: 42,
  flyover: 9,
  panBounds: [
    [-13, 1, -9],
    [13, 15, 12],
  ],
  playView: { target: [0.2, 4.95, 0], width: 23.8, height: 15, yaw: 0, pitch: 0.27 },
}
export const views: Record<string, Framing> = {
  hill: { target: [0, 9.8, -1.4], width: 11.5, height: 7.6, yaw: 0.32, pitch: 0.1 },
  chalk: { target: [-1, 5.2, 5.4], width: 16.4, height: 9.6, yaw: 0, pitch: 0.62 },
  stones: { target: [0.2, 9.2, -1.5], width: 9.6, height: 7.2, yaw: -0.4, pitch: 0.46 },
  burrow: { target: [-0.2, 3.72, 10.4], width: 5.6, height: 3.9, yaw: 0.1, pitch: 0.1 },
  hedges: { target: [-4.7, 7.5, 2.7], width: 8.6, height: 5.6, yaw: -0.24, pitch: 0.22 },
  pond: { target: [10.2, 3.3, 7], width: 5.4, height: 3.6, yaw: 0.42, pitch: 0.36 },
  sky: { target: [0, 13.4, -4], width: 22, height: 14, yaw: 0, pitch: -0.1 },
}
export const light: Lighting = {
  extent: 18,
  key: [-14, 21, -16, 7.4, 0xe4e8ff],
  edge: [-9, 7, 12, 0.5, 0x9a8cff],
  fill: [0.86, 0x9fb0f0],
  sky: [0x8f9cf0, 0x4a4f86, 1.25],
  fog: [0x3a3a72, 0.0042],
  sea: [0x101a3a, 0x1c2048, 0xa9b4dc],
  shadows: 0xb6b4ff,
  shafts: 0x39407a,
  saturation: 1.1,
}
export const { tour, orbit } = cameras(
  opening,
  [
    [0, 7, 0, 30, 18.4, 0.3, 0.24],
    [0, 9.6, -1.4, 16, 10, 0.5, 0.2],
    [-1, 7, 3, 18, 11, 0.1, 0.4],
    [-1, 5.2, 5.4, 16, 9.8, -0.1, 0.55],
    [-5, 7, 3, 10, 7, -0.3, 0.3],
    [-0.4, 4.2, 8.8, 8, 5.4, -0.1, 0.18],
    [4, 4.4, 7.6, 10, 6.6, 0.2, 0.24],
    [8.6, 4.2, 6.8, 9, 6, 0.34, 0.28],
    [6, 7, 2, 14, 9, 0.4, 0.3],
    [0, 9, -1, 20, 13, 0.3, 0.2],
    [0, 7.4, 0, 28, 17.6, 0.16, 0.2],
  ],
  0.3,
  0.05,
)
