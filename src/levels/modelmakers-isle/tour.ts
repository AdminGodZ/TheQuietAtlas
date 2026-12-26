import type { Framing, Lighting, Opening } from '../../game/types'
import { cameras } from '../../world/isles/camera'

export const opening: Opening = {
  target: [1.8, 3.6, -1.4],
  width: 35,
  height: 20.5,
  yaw: -0.3,
  pitch: 0.36,
  distance: 42,
  flyover: 13,
  panBounds: [
    [-13, 0.3, -11],
    [18, 13, 9],
  ],
  // The model lies large in front, and the island it shows stands behind it.
  playView: { target: [-0.6, 4.35, 3], width: 7.2, height: 8.3, yaw: -0.3, pitch: 0.3 },
}
export const views: Record<string, Framing> = {
  table: { target: [-0.85, 3.9, 2.85], width: 4.8, height: 3.75, yaw: -0.3, pitch: 0.62 },
  bench: { target: [-0.95, 2.95, 5.3], width: 5.2, height: 2.4, yaw: -0.12, pitch: 0.42 },
  garden: { target: [6.4, 3, -5.3], width: 8.6, height: 5.4, yaw: 0.28, pitch: 0.46 },
  harbour: { target: [7.5, 0.9, 1.9], width: 8.4, height: 7.2, yaw: 0.24, pitch: 0.5 },
  tower: { target: [14.6, 5.2, -3.7], width: 10, height: 8.4, yaw: 0.12, pitch: 0.16 },
  well: { target: [1.5, 4.3, -4.8], width: 6.8, height: 6.4, yaw: 0.24, pitch: 0.2 },
  maker: { target: [-1.5, 4.72, 1.2], width: 2.9, height: 2.5, yaw: 0.4, pitch: 0.12 },
}

export const noon: Lighting = {
  extent: 17.5,
  key: [12.6, 24, 12.9, 6.9, 0xfff0d2],
  edge: [-14, 9, -12, 0.7, 0xa8d4ff],
  fill: [1.5, 0xc6e0f7],
  sky: [0xc3e2ff, 0xa7a670, 1.5],
  fog: [0xbfe0ee, 0.0012],
  sea: [0x3fb7ad, 0x1c6f96, 0xd8f2ee],
  shafts: 0,
  shadows: 0xb4c6de,
  saturation: 1.04,
}

export const { tour, orbit } = cameras(
  opening,
  [
    [4.5, 3, -4.5, 18, 11, -0.1, 0.34],
    [6.4, 3, -5.3, 9, 5.8, 0.25, 0.42],
    [7.8, 1.6, 0.5, 9, 6.4, 0.2, 0.36],
    [2.5, 3.4, 2, 10, 7, -0.1, 0.32],
    [-0.9, 3.8, 3, 5, 3.8, -0.3, 0.5],
    [-2, 4.2, 1.4, 3.6, 2.8, 0, 0.2],
    [-0.35, 4, 3, 8, 7.8, -0.3, 0.36],
  ],
  0.2,
  0.05,
)
