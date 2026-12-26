import type { Framing, Opening } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'

const look = (
  target: [number, number, number],
  yaw: number,
  pitch: number,
  width: number,
  height: number,
): Framing => ({ target, yaw, pitch, width, height })
const tall = () => typeof innerWidth === 'number' && innerWidth < innerHeight

export const opening: Opening = {
  ...look([0.45, 4.5, -0.4], -0.2, 0.42, 34.4, 21.6),
  distance: 38,
  flyover: 9,
  panBounds: [
    [-14, 0.3, -9],
    [14.5, 9, 9],
  ],
  // A narrow screen follows the canal from the pier instead of shrinking the island.
  get playView() {
    return tall()
      ? look([-0.75, 2.8, -0.95], -0.86, 0.6, 23.6, 30)
      : look([0.6, 4.5, -0.4], -0.2, 0.44, 32, 20.4)
  },
}
export const views: Record<string, Framing> = {
  house: look([-11.9, 2.95, 3.3], 0.02, 0.16, 5.2, 4.7),
  pier: look([-9.2, 2.6, 2.6], -0.42, 0.3, 9.4, 7.2),
  canal: look([1.4, 1.7, 1.4], -0.62, 0.34, 12.4, 7.6),
  square: look([2.6, 4.5, -3.5], 0.25, 0.2, 10, 7.4),
  roofs: look([-1.9, 7.3, -1.2], -0.3, 0.3, 10.4, 8),
  // This one goes where the lamplighter goes.
  lamps: { ...look([-10.1, 2.1, 4.9], -0.5, 0.2, 4.2, 3.2), follow: true },
  tower: look([11.4, 6.1, -8.6], -0.2, 0.34, 16.6, 13.6),
}
export const { tour, orbit } = cameras(opening, [
  [-10.4, 2.4, 3.8, 9, 6.5, -0.5, 0.2],
  [-6.4, 2.6, 3.2, 11, 7.4, -0.75, 0.26],
  [-2.2, 3.6, 0.8, 12, 8.4, -0.62, 0.34],
  [2, 4.4, -2.2, 14, 9.4, -0.3, 0.4],
  [5.4, 4.2, -2.6, 13, 9, 0.12, 0.36],
  [5, 3.4, 4.6, 12, 8, 0.46, 0.34],
  [9.6, 3.2, 1.4, 12, 8.2, 0.6, 0.3],
  [12.4, 6.4, -2.8, 13, 11, 0.36, 0.2],
  [11, 8, -4, 18, 13, -0.1, 0.32],
  [3, 5, -3, 24, 15, -0.34, 0.46],
  [1, 3, 0, 30, 18, -0.26, 0.5],
])
