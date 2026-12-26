import type { Framing, Lighting, Opening } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'
import { dome, halls } from './house.ts'
import { screen, stands } from './stands.ts'

// Each court is played from straight in front of its bay.
const [first, second] = halls as [(typeof halls)[0], (typeof halls)[0]]
const wide: Framing[] = [
  { target: first.site(0.1, 2.9, 0).toArray(), width: 7.5, height: 9.2, yaw: first.face, pitch: 0.075 },
  { target: second.site(-0.1, 3.35, 0).toArray(), width: 7.9, height: 9.4, yaw: second.face, pitch: 0.075 },
  { target: dome.site(0, 3.5, -1.6).toArray(), width: 7.9, height: 10, yaw: dome.face, pitch: 0.075 },
]
// A phone lies low and wide. It looks up a little, so that the stems fill the height and
// the mantis rises into the picture beside them.
const low: Framing[] = [
  { ...wide[0]!, target: first.site(0, 3.45, 0).toArray(), width: 6, height: 6.2, pitch: -0.1 },
  { ...wide[1]!, target: second.site(-0.3, 4.05, 0).toArray(), width: 6.7, height: 7.0, pitch: -0.1 },
  { ...wide[2]!, target: dome.site(0, 4.3, -1.6).toArray(), width: 7.1, height: 7.4, pitch: -0.1 },
]
// Held upright there is room below the stems, and the water and the mantis get it.
const tall: Framing[] = [
  { ...wide[0]!, target: first.site(0.05, 2.35, 0).toArray(), width: 6, height: 7, pitch: 0.085 },
  { ...wide[1]!, target: second.site(-0.3, 2.7, 0).toArray(), width: 6.7, height: 7.3, pitch: 0.085 },
  { ...wide[2]!, target: dome.site(0, 2.3, -1.6).toArray(), width: 7.4, height: 8, pitch: 0.085 },
]
const framings = { wide, low, tall }
// Closer, with nothing but what hangs in the court.
const near: Framing[] = [
  { ...wide[0]!, target: first.site(0, 3.75, 0).toArray(), width: 5.8, height: 6.1 },
  { ...wide[1]!, target: second.site(-0.3, 4.4, 0).toArray(), width: 6.9, height: 6.9 },
  { ...wide[2]!, target: dome.site(0, 4.5, -1.6).toArray(), width: 7.5, height: 7.7 },
]
export const courts = (n: number) => framings[screen()][n]!
let court = 0
export const enter = (n: number) => (court = Math.min(n, 2))

export const opening: Opening = {
  target: [-0.7, 5.3, 0.6],
  width: 33.5,
  height: 21.6,
  yaw: 0.35,
  pitch: 0.17,
  distance: 40,
  flyover: 6,
  panBounds: [
    [-15, 0.3, -8],
    [13, 13, 10],
  ],
  get playView() {
    return courts(court)
  },
}
export const views: Record<string, Framing> = {
  house: { target: [-0.9, 5.4, 0.4], width: 31.5, height: 17.4, yaw: -0.12, pitch: 0.1 },
  get court() {
    return near[court]!
  },
  // It is met wherever it stands at the moment.
  get mantis() {
    const { room, ...at } = stands[court]!,
      { u, s, size } = at[screen()]
    return {
      target: room.site(u, 1.08 * size, s).toArray(),
      width: 2.5 * size,
      height: 2.45 * size,
      yaw: room.face + 0.34,
      pitch: 0.05,
    }
  },
  bench: { target: [9.42, 1.3, -0.9], width: 3.1, height: 2.2, yaw: -0.24, pitch: 0.24 },
  pond: { target: second.site(0.3, 0.35, 5.0).toArray(), width: 8.4, height: 5, yaw: 0.2, pitch: 0.24 },
  dome: { target: [3.2, 8.2, -2.6], width: 11.4, height: 9.4, yaw: 0.45, pitch: -0.1 },
  orchids: { target: [-6.68, 2.4, 4.8], width: 2.6, height: 2.5, yaw: 1.3, pitch: 0.05 },
}
export const light: Lighting = {
  extent: 17.5,
  key: [-11, 17, 15.5, 6.1, 0xfff1e4],
  edge: [9, 7, -13, 4.6, 0xffa27c],
  fill: [0.62, 0xd3c6f4],
  sky: [0xf2e2f0, 0x574a68, 1.06],
  fog: [0x8e6484, 0.0018],
  sea: [0x0b0714, 0x1d1022, 0x2e1720],
  shadows: 0xefe6fa,
  shafts: 0x3f2c33,
  saturation: 1.17,
}
// The same house an hour after sunset, for the end.
export const evening: Lighting = {
  ...light,
  key: [-11, 17, 15.5, 2.5, 0xb9b4f0],
  edge: [9, 7, -13, 1.9, 0xd98aa8],
  fill: [0.4, 0x8f86cf],
  sky: [0x8f86c4, 0x3b2f55, 0.72],
  fog: [0x3a2c52, 0.0024],
  sea: [0x07050f, 0x120c1c, 0x1c1220],
  shadows: 0xcfc6f2,
  shafts: 0x161320,
}
// The mantis at the end, with room in front of its feet.
export const thanks = (): Framing => {
  const { room, ...at } = stands[2]!,
    { u, s, size } = at[screen()]
  return {
    target: room.site(u, 0.86 * size, s).toArray(),
    width: 3.1 * size,
    height: 2.75 * size,
    yaw: room.face + 0.24,
    pitch: 0.2,
  }
}
export const { tour, orbit } = cameras(
  opening,
  // Along the water from one end of the house to the other, as if in a small boat.
  [
    [-7.4, 3.9, 3.4, 15, 10, 0.6, 0.15],
    [-8.6, 2.5, 5.4, 9.6, 6.9, 0.84, 0.1],
    [-6.7, 2.4, 4.4, 5, 3.9, 0.98, 0.06],
    [-4.4, 3.2, 1.7, 8.2, 6.2, 0.36, 0.09],
    [-1.9, 0.9, 5.0, 8.4, 5.6, 0.14, 0.27],
    [2.9, 2.6, 0.1, 8.4, 6.2, 0.02, 0.12],
    [3.3, 7.6, -2.4, 11, 9, 0.3, -0.04],
    [8.7, 2.5, -0.8, 6.6, 4.6, -0.16, 0.14],
    [5.2, 4.1, -0.4, 20, 13, -0.3, 0.2],
  ],
  0.2,
  0.05,
)
