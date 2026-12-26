import type { Framing, Lighting, Opening } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'

export const tall = () => typeof innerWidth === 'number' && innerWidth < 0.7 * innerHeight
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
  target: [2.2, 2.5, -1.1],
  yaw: -0.3,
  pitch: 1.08,
  width: 36,
  height: 18.6,
  distance: 50,
}
// Every cell can be seen over the planters, and a neighbour on either side.
const table: Framing = {
  target: [3.1, 2.4, -1.5],
  yaw: -0.5,
  pitch: 0.84,
  width: 35.5,
  height: 22,
  distance: 52,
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
  // The atlas shows the whole procession of mirages. Whoever plays looks from higher
  // up, and closer on a small screen.
  tallView: upright,
  get playView() {
    return short() ? low : table
  },
}
// Where the traveller stands and looks, and what stands in the way of a camera.
export const spot = {
  x: 0,
  z: 0,
  facing: 0.3,
  // Where the gate stands in the wall at the back.
  gate: -1,
  blocked: (_x: number, _z: number): boolean => false,
  // Whether something there is taller than a planter.
  screened: (_x: number, _z: number): boolean => false,
}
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
  get gate(): Framing {
    const x = spot.gate
    const free = (yaw: number) =>
      [0, 1.5, 3, 4.5, 6, 7.5, 9].every((d) =>
        [-0.35, 0.35].every((side) => !spot.screened(x + Math.sin(yaw) * d + side, -5.2 + Math.cos(yaw) * d)),
      )
    const yaw = [-0.66, -0.56, -0.78, -0.46, -0.9, -0.34, -1.02, -0.2, 0].find(free) ?? -0.66
    return {
      target: [x + 1.1, 4.44, -6.4],
      yaw,
      pitch: 0.055,
      width: 7.4,
      height: 4.6,
      distance: 11,
    }
  },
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
type Key = [x: number, y: number, z: number, width: number, height: number, yaw: number, pitch: number]
// Down to the water, along the cut stone, up the stairs and through the court to the
// old tree, then high above it all, and last to whoever lives here.
const stops = (): Key[] => [
  [0.6, 2.4, 2.6, 23, 14.4, -0.47, 0.24],
  [-1.7, 1.5, 6.6, 12, 7.5, -0.42, 0.11],
  [2.4, 1.75, 6.2, 9.4, 5.9, -0.08, 0.09],
  [1, 4.3, 1.6, 12.5, 7.8, 0.02, 0.33],
  [-0.4, 4.7, -5.2, 9.6, 6, -0.36, 0.2],
  [4.4, 6.1, -4.9, 9, 5.6, -0.74, 0.15],
  [3.2, 5.2, -2.6, 22, 13.8, -1.02, 0.62],
  [1.6, 3.4, 0, 31, 19.4, -1.06, 1.16],
  [0.4, 3.4, 0.2, 26, 16.2, -0.98, 0.56],
  [spot.x, 4.4, spot.z, 7, 4.4, -0.82, 0.34],
  [2.6, 2.7, -1.4, 23, 14.4, -0.6, 0.37],
]
export const { orbit } = cameras(opening, [])
let path = cameras(opening, stops()).tour,
  before = 0
export function tour(t: number) {
  // It visits the traveller wherever that stands when the journey begins.
  if (t < before || !t) path = cameras(opening, stops()).tour
  before = t
  return path(t)
}
// High above the court the island turns half way, and back again.
export const dreaming = (t: number) => {
  const rise = Math.min(1, Math.max(0, (t - 20.8) / 3.8)),
    fall = Math.min(1, Math.max(0, (t - 25.6) / 3.8))
  const soft = (x: number) => x * x * x * (x * (6 * x - 15) + 10)
  return (soft(rise) - soft(fall)) * 0.77
}
