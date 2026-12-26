import type { Framing, Lighting, Opening } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'
import { look } from './frame.ts'

// The belly fills a wide screen best when it lies across it, and a tall one
// when the strings run away from the player.
const across = look([-0.2, 1.3, 2.3], -1.12, 0.84, 28.2, 17.2)
const along = look([0, 1.5, 1.9], 0, 0.98, 17.7, 28.5)
const drawing = look([0, 1.5, 0.1], -Math.PI / 2, 1.44, 27.5, 16.2),
  drawingTall = look([0, 1.5, 0.3], 0, 1.44, 15.6, 25.4)
const tall = () => typeof innerWidth === 'number' && innerWidth < innerHeight
export const opening: Opening = {
  ...look([3.2, 0.2, -0.8], -0.87, 0.42, 43.5, 28.1),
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
// The crab walks about. Its view is kept on it while the game runs.
export const crabView = look([2.7, 2.25, 1.9], -0.78, 0.38, 4.6, 3.1)
export const views: Record<string, Framing> = {
  // Straight from above, where the figure in the sand looks like a drawing.
  get belly() {
    return tall() ? drawingTall : drawing
  },
  neck: look([0, 2.1, -13.6], -0.5, 0.36, 10.4, 6.9),
  scroll: look([0.1, 1.75, -23.1], -1.95, 0.17, 10.6, 6.9),
  left: look([-1.85, 1.3, 1.75], -0.42, 0.9, 4.8, 3.5),
  right: look([1.95, 1.6, 0.4], 0.42, 0.72, 5.9, 4.3),
  tail: look([5.1, 0.8, 12.75], -0.62, 0.42, 7.6, 5.2),
  crab: crabView,
}
// The ending is seen from a few places in turn: the whole instrument while its
// parts come home, the strings against the sun, the sand from above, and at last
// the crab that conducts it all.
const seats = [
  [look([1.7, 2, -0.6], -0.95, 0.5, 38, 20), look([0.3, 2, -1.5], -0.3, 0.66, 17.5, 34)],
  [look([0, 3.4, -4], 0.55, 0.2, 11, 7), look([0, 3.4, -4.5], 0.4, 0.24, 6.4, 10)],
  [look([0, 1.6, 0.6], -0.95, 0.86, 29, 18), look([0, 1.6, 1], -0.12, 0.9, 15.6, 25)],
  [look([1.8, 2.9, 0.9], 0.62, 0.2, 9, 6), look([2.1, 3, 1.2], 0.5, 0.24, 5.6, 8.8)],
] as const
export const concert = (i: number) => seats[i]![tall() ? 1 : 0]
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
  glassy: 0.8,
}
// A slow walk around the instrument: the crab, the bridge that has fallen over,
// the neck and the scroll, then back past the pines to the tailpiece.
const stop = (...place: Parameters<typeof look>) => {
  const { target, width, height, yaw, pitch } = look(...place)
  return [...target, width, height, yaw, pitch] as [number, number, number, number, number, number, number]
}
export const { tour, orbit } = cameras(opening, [
  stop([1.5, 1.6, 4], -0.75, 0.5, 20, 12),
  stop([0.2, 2.2, 6.8], -0.55, 0.42, 8, 5.5),
  stop([2.2, 2.5, 1.9], -0.6, 0.36, 6, 4),
  stop([2.6, 2.3, -1.4], -0.35, 0.42, 8, 5.5),
  stop([0, 2.2, -11.5], -0.45, 0.42, 8, 5.5),
  stop([0.1, 1.9, -22.4], -1.7, 0.2, 9, 6.4),
  stop([0, 2, -14], -2.5, 0.22, 16, 10),
  stop([-4.6, 0.9, 0.5], -1.7, 0.3, 9, 6),
  stop([5.6, 0.9, 12.9], -1, 0.4, 8, 5.6),
  stop([6.3, 1, 13.8], -0.35, 0.45, 8, 5.5),
  stop([0, 1.5, 1.5], -0.6, 0.95, 28, 18),
])
