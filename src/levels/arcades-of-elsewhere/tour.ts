import type { Framing, Lighting, Opening } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'

// The shape of the picture. In the book it lies on its side even on an upright
// phone, so the window alone would not tell.
function shape(): [number, number] {
  const canvas = typeof document === 'object' ? document.querySelector('#world-canvas') : null
  if (canvas?.clientWidth) return [canvas.clientWidth, canvas.clientHeight]
  return typeof innerWidth === 'number' ? [innerWidth, innerHeight] : [1440, 900]
}
// An upright phone shows little to the sides, so there the picture comes closer
// and looks down more steeply. The island then fills it from top to bottom.
const upright = () => shape()[0] < shape()[1]
// A phone lying on its side has little height, so there everything around the
// squares is cut away while one plays.
const lying = () => !upright() && shape()[1] < 560
export const opening: Opening = {
  get target(): [number, number, number] {
    return upright() ? [0, 2.2, -0.8] : [0.7, 2.0, -1.0]
  },
  get width() {
    return upright() ? 14.4 : 33.8
  },
  height: 21.8,
  get yaw() {
    return upright() ? 0.5 : 0.6
  },
  get pitch() {
    return upright() ? 0.72 : 0.42
  },
  distance: 27,
  // Closer and steeper for playing: the squares behind the long wall have to be
  // seen, and the arches still show what lies behind them.
  playView: {
    get target(): [number, number, number] {
      return lying() ? [0, 2.3, -0.3] : [0.2, 2.3, -0.7]
    },
    get width() {
      return lying() ? 29 : 36.4
    },
    get height() {
      return lying() ? 17.8 : 22.2
    },
    yaw: 0.5,
    get pitch() {
      return lying() ? 0.74 : 0.62
    },
  },
  tallView: { target: [0.25, 2.2, -0.9], width: 15.8, height: 22.2, yaw: 0.5, pitch: 0.78 },
  panBounds: [
    [-12, 0.1, -12],
    [12, 12, 11],
  ],
}
export const views: Record<string, Framing> = {
  square: { target: [-0.7, 3.5, -3], width: 17, height: 10, yaw: 0.27, pitch: 0.13 },
  tower: { target: [0.9, 7.35, -9.6], width: 11, height: 8.9, yaw: 0.5, pitch: 0.06 },
  fountain: { target: [1.9, 1.95, 4.9], width: 7, height: 4.4, yaw: 0.26, pitch: 0.24 },
  station: { target: [-3.3, 5.2, -8.3], width: 10, height: 6.4, yaw: 0.06, pitch: 0.36 },
  stairs: { target: [4.9, 2.7, -1.2], width: 7.4, height: 5.6, yaw: 0.42, pitch: 0.3 },
  statue: { target: [6.95, 1.6, 5.15], width: 4.5, height: 3, yaw: 0.52, pitch: 0.2 },
  peacock: { target: [0.25, 3.1, -0.05], width: 5.4, height: 3.5, yaw: 0.92, pitch: 0.27 },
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
    [3.1, 1.8, 5.2, 7.6, 5, 0.6, 0.47],
    [0.8, 2.7, 0.6, 7, 4.7, 0.74, 0.45],
    [-3.6, 1.8, 5.6, 8, 5.4, 0.62, 0.42],
    [-6, 2.8, 0.4, 9.4, 6.4, 0.56, 0.44],
    [-1.4, 2.2, -0.4, 19, 12.4, 0.56, 0.5],
  ],
  0.24,
  0.05,
)
