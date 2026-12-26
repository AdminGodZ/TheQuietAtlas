import type { Framing, Lighting, Opening } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'

const home: Framing = { target: [0.2, 6.8, 0], width: 29, height: 18.4, yaw: 0, pitch: 0.17 }
export const upright: Framing = { target: [0.1, 7.6, 0], width: 25.2, height: 18.4, yaw: 0, pitch: 0.45 }
export const opening: Opening = {
  target: [0, 7.4, 0],
  width: 43,
  height: 26.9,
  yaw: 0,
  pitch: 0.1,
  distance: 42,
  flyover: 9,
  panBounds: [
    [-15, 1, -9],
    [15, 17, 12],
  ],
  // An upright window stands closer and looks down more steeply, so that the hill fills it.
  get playView() {
    return globalThis.innerWidth < globalThis.innerHeight * 0.8 ? upright : home
  },
}
export const views: Record<string, Framing> = {
  hill: { target: [0, 11.9, -2.6], width: 12.5, height: 8.2, yaw: 0.3, pitch: 0.12 },
  chalk: { target: [-0.4, 7.4, 3.6], width: 14.6, height: 9, yaw: 0, pitch: 0.42 },
  stones: { target: [0, 12.2, -2.9], width: 12.4, height: 8.6, yaw: -0.4, pitch: 0.36 },
  burrow: { target: [0.2, 3.9, 10.6], width: 5.8, height: 4, yaw: 0.06, pitch: 0.12 },
  hedges: { target: [-4, 5, 8.2], width: 9.4, height: 6, yaw: -0.14, pitch: 0.18 },
  pond: { target: [11, 3.6, 3.7], width: 5.4, height: 3.6, yaw: 0.42, pitch: 0.36 },
  sky: { target: [0, 15.4, -4], width: 26, height: 16.4, yaw: 0, pitch: -0.12 },
}
// Moonlight and nothing else: silver from the side, blue-black where it does not reach.
export const light: Lighting = {
  extent: 18,
  key: [-14, 21, -16, 11.5, 0xe9f0ff],
  edge: [-15, 3.4, 9, 0.6, 0xa4bad8],
  fill: [0.26, 0x8fa6c6],
  sky: [0x89a2c8, 0x1b2430, 0.74],
  fog: [0x0b1220, 0.0012],
  sea: [0x0b1826, 0x0d1624, 0x000000],
  shadows: 0xd2ddf0,
  shafts: 0x000000,
  saturation: 0.94,
}
export const { tour, orbit } = cameras(
  opening,
  [
    [0, 7.4, 0, 34, 21, 0.3, 0.16],
    [0, 11.6, -2.6, 16, 10, 0.5, 0.16],
    [-1, 7, 3, 18, 11, 0.1, 0.4],
    [-0.4, 7.4, 3.6, 15, 9.4, -0.1, 0.45],
    [-5, 7, 3, 10, 7, -0.3, 0.3],
    [-0.4, 4.2, 8.8, 8, 5.4, -0.1, 0.18],
    [4, 4.4, 7.6, 10, 6.6, 0.2, 0.24],
    [8.6, 4.2, 6.8, 9, 6, 0.34, 0.28],
    [6, 7, 2, 14, 9, 0.4, 0.3],
    [0, 10, -1, 22, 14, 0.3, 0.16],
    [0, 7.6, 0, 36, 22.6, 0.16, 0.13],
  ],
  0.3,
  0.05,
)
