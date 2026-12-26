import type { Framing, Lighting, Opening } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'
import { Vector3 } from 'three'
import { look } from './frame.ts'

// The belly fills a wide screen best when it lies across it, and a tall one
// when the strings run away from the player.
const across = look([-0.2, 1.3, 2.3], -1.12, 0.84, 28.2, 17.2)
const along = look([0, 1.5, 1.1], 0, 0.98, 15.9, 24.5)
const tall = () => typeof innerWidth === 'number' && innerWidth < innerHeight
export const opening: Opening = {
  ...look([1.6, 0.9, -2.9], -0.87, 0.36, 42, 26),
  distance: 34,
  flyover: 10,
  panBounds: [
    [-24, 0.2, -16],
    [20, 9, 16],
  ],
  get playView() {
    return tall() ? along : across
  },
}
// Where the crab is at the moment, for the view that shows it.
export const whereabouts = new Vector3(2.7, 2.2, 1.9)
export const views: Record<string, Framing> = {
  get belly() {
    return tall() ? along : across
  },
  neck: look([0, 2.1, -13.6], -0.5, 0.36, 10.4, 6.9),
  scroll: look([0.1, 1.9, -22.3], -1.0, 0.24, 11.2, 7.9),
  left: look([-1.85, 1.3, 1.75], -0.42, 0.9, 4.8, 3.5),
  right: look([1.9, 1.3, 1.65], 0.42, 0.8, 4.3, 3.2),
  tail: look([5.1, 0.8, 12.75], -0.62, 0.42, 7.6, 5.2),
  get crab() {
    const { x, y, z } = whereabouts
    return look([x, y + 0.05, z], -0.78, 0.38, 4.6, 3.1)
  },
}
// The sun stands low over the scroll, on the side where the player usually is.
const sunlight = [-0.93, 0.36, 0.075] as const
export const light: Lighting = {
  extent: 22,
  key: [sunlight[0] * 35, sunlight[1] * 35, sunlight[2] * 35, 14.5, 0xffb465],
  edge: [20, 9, -15, 0.3, 0xa9c4b4],
  fill: [0.28, 0xffd9a8],
  sky: [0xc3c9b2, 0x7a5a32, 1.12],
  fog: [0xa39a78, 0.0042],
  sea: [0x07403f, 0x0c4a4b, 0x120d08],
  shadows: 0xdcefe9,
  shafts: 0x1c150b,
  saturation: 1.06,
}
export const { tour, orbit } = cameras(opening, [
  Object.values(opening.target).concat([35, 21, opening.yaw + 0.1, 0.33]) as never,
])
