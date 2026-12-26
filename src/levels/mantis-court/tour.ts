import type { Framing, Lighting, Opening } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'
import { dome, halls } from './house.ts'
import { stands } from './stands.ts'

// Each court is played from straight in front of its bay.
const [first, second] = halls as [(typeof halls)[0], (typeof halls)[0]]
const wide: Framing[] = [
  { target: first.site(0.2, 2.8, 0).toArray(), width: 7.5, height: 9.1, yaw: first.face, pitch: 0.085 },
  { target: second.site(-0.1, 3.3, 0).toArray(), width: 7.9, height: 9.3, yaw: second.face, pitch: 0.085 },
  { target: dome.site(0, 3.5, -1.6).toArray(), width: 7.9, height: 10, yaw: dome.face, pitch: 0.085 },
]
// On a phone the stems come closer, so that a finger can tell them apart.
const near: Framing[] = [
  { ...wide[0]!, target: first.site(0.05, 3.45, 0).toArray(), width: 6, height: 7 },
  { ...wide[1]!, target: second.site(-0.3, 4.05, 0).toArray(), width: 6.7, height: 7.3 },
  { ...wide[2]!, target: dome.site(0, 4.2, -1.6).toArray(), width: 7.1, height: 8 },
]
// Held upright there is room below the stems, and the water and the mantis get it.
const low = [1.1, 1.35, 1.9]
const upright: Framing[] = near.map((f, i) => ({
  ...f,
  target: [f.target[0]!, f.target[1]! - low[i]!, f.target[2]!],
}))
export function courts(n: number) {
  const { innerWidth: w = 1200, innerHeight: h = 800 } = globalThis
  return (Math.min(w, h) >= 520 ? wide : h > w ? upright : near)[n]!
}
let court = 0
export const enter = (n: number) => (court = Math.min(n, 2))

export const opening: Opening = {
  target: [-0.7, 5.3, 0.6],
  width: 33.5,
  height: 19.2,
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
    return courts(court)
  },
  // It is met wherever it stands at the moment.
  get mantis() {
    const { room, u, s } = stands[court]!
    return {
      target: room.site(u, 1.08, s).toArray(),
      width: 2.5,
      height: 2.45,
      yaw: room.face + 0.34,
      pitch: 0.05,
    }
  },
  bench: { target: [9.42, 1.3, -0.9], width: 3.1, height: 2.2, yaw: -0.2, pitch: 0.13 },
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
export const { tour, orbit } = cameras(
  opening,
  [
    [-0.7, 5.4, 0.6, 30, 17.4, 0.2, 0.15],
    [-0.7, 5.4, 0.6, 29, 17, 0.1, 0.13],
    [-0.7, 5.4, 0.6, 29, 17, 0.2, 0.15],
  ],
  0.2,
  0.05,
)
