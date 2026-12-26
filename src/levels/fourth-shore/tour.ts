import type { Framing, Lighting, Opening } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'

export const tall = () => typeof innerWidth === 'number' && innerWidth < innerHeight
const wide: Framing = { target: [1.2, 3.2, -1.2], yaw: -0.5, pitch: 0.74, width: 25, height: 16.4 }
export const upright: Framing = {
  target: [1.45, 2.2, -3.6],
  yaw: -0.22,
  pitch: 1.07,
  width: 20,
  height: 40,
  distance: 52,
}
// A phone held sideways has little height: the court comes closer.
const low: Framing = {
  target: [1.9, 2.5, -1.3],
  yaw: -0.4,
  pitch: 0.8,
  width: 37,
  height: 20.2,
  distance: 50,
}
const short = () => typeof innerHeight === 'number' && innerHeight < 520
export const opening: Opening = {
  target: [4.5, 1.95, -2.6],
  yaw: -0.5,
  pitch: 0.42,
  width: 36.4,
  height: 22.75,
  distance: 52,
  flyover: 12,
  panBounds: [
    [-16, 0.4, -14],
    [16, 12, 12],
  ],
  // A wide screen has room for the whole procession of mirages. A small one
  // starts closer to the court.
  get playView() {
    return tall() ? upright : short() ? low : undefined
  },
}
// Where the traveller stands and looks, and what stands in the way of a camera.
export const spot = { x: 0, z: 0, facing: 0.75, blocked: (_x: number, _z: number): boolean => false }
// The side from which one sees its face, unless a planter stands there.
function beholding(): [number, number] {
  const free = (yaw: number) =>
    [1.6, 2.6, 3.6].every((d) => !spot.blocked(spot.x + Math.sin(yaw) * d, spot.z + Math.cos(yaw) * d))
  const sides = [-0.75, 0.75, -0.35, 0.35, -1.2, 1.2, 0, -1.6, 1.6].map((a) => spot.facing + a)
  const open = sides.find(free)
  return open === undefined ? [spot.facing - 0.75, 0.62] : [open, 0.2]
}
// Whether another garden lies to the right. The picture from above makes room for it.
export const beside = { right: true }
// The ending needs room on all sides, and then looks towards the door.
export const unfolded: Framing = {
  target: [0, 1.5, 0],
  yaw: -0.5,
  pitch: 0.72,
  width: 50,
  height: 33,
  distance: 60,
}
export const leaving: Framing = {
  target: [-7.2, 4.3, -1.2],
  yaw: 0.14,
  pitch: 0.34,
  width: 33,
  height: 20.5,
  distance: 50,
}
export const farewell: Framing = {
  target: [-16.2, 5.2, -6.6],
  yaw: 0.5,
  pitch: 0.13,
  width: 14.5,
  height: 9,
  distance: 30,
}
export const views: Record<string, Framing> = {
  get court() {
    return tall() ? upright : short() ? low : wide
  },
  across: { target: [0.6, 3.6, 0], yaw: -1.36, pitch: 0.3, width: 25, height: 13.5, distance: 40 },
  get above(): Framing {
    return {
      target: [beside.right ? 4.6 : 0.8, 3.4, 0],
      yaw: 0,
      pitch: 1.44,
      width: 34,
      height: 18.5,
      distance: 44,
    }
  },
  // Through the round gate one sees another garden.
  gate: { target: [0.1, 4.44, -6.4], yaw: -0.66, pitch: 0.055, width: 7.4, height: 4.6, distance: 11 },
  garden: { target: [4.3, 5.5, -4.8], yaw: -0.72, pitch: 0.17, width: 10.5, height: 6.6, distance: 14 },
  shore: { target: [-1.6, 1.45, 7], yaw: -0.42, pitch: 0.12, width: 12, height: 7.2, distance: 17 },
  // It goes where the traveller goes.
  get traveller(): Framing {
    const [yaw, pitch] = beholding()
    return { target: [spot.x, 4.34, spot.z], yaw, pitch, width: 4.6, height: 2.9, distance: 12 }
  },
}
export const light: Lighting = {
  extent: 14.5,
  key: [-16, 19, 9.5, 3.9, 0xffedd8],
  edge: [-13, 7, -15, 0.7, 0xdccfff],
  fill: [0.25, 0xe9f1f2],
  sky: [0xe4ecf6, 0xb9a890, 0.95],
  fog: [0xf0ece8, 0.0],
  sea: [0xcfd8d6, 0xe6e2dd, 0x201c18],
  shadows: 0xe9eef2,
  shafts: 0x0c0a08,
  saturation: 1.06,
}
export const { tour, orbit } = cameras(opening, [
  [...opening.target, 34, 20, opening.yaw + 0.1, 0.4] as never,
])
