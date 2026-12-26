import { Vector3 } from 'three'
import type { Framing, Lighting, Opening } from '../../game/types'
import { cameras, duration } from '../../world/isles/camera.ts'
import { cameraPath } from '../../world/path.ts'
import { deeper, times } from './heart.ts'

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
  playView: { target: [1, 5.2, 3], width: 12.5, height: 8.8, yaw: -0.5, pitch: 0.18 },
  // A phone has room for the workshop, the bench and the model, seen from higher up.
  tallView: { target: [-0.42, 5.7, 1], width: 7.6, height: 16.7, yaw: -0.08, pitch: 0.6 },
  lowView: { target: [0, 3, 3], width: 10.6, height: 5, yaw: -0.4, pitch: 0.35 },
}
export const views: Record<string, Framing> = {
  table: { target: [-0.85, 3.9, 2.85], width: 4.8, height: 3.75, yaw: -0.3, pitch: 0.62 },
  bench: { target: [-0.95, 2.95, 5.3], width: 5.2, height: 2.4, yaw: -0.12, pitch: 0.42 },
  garden: { target: [6.4, 3, -5.3], width: 8.6, height: 5.4, yaw: 0.28, pitch: 0.46 },
  harbour: { target: [7.5, 0.9, 1.9], width: 8.4, height: 7.2, yaw: 0.24, pitch: 0.5 },
  tower: { target: [14.6, 5.2, -3.7], width: 10, height: 8.4, yaw: 0.12, pitch: 0.16 },
  well: { target: [1.5, 4.3, -4.8], width: 6.8, height: 6.4, yaw: 0.24, pitch: 0.2 },
  maker: { target: [-1.5, 4.66, 1.2], width: 2.9, height: 2.5, yaw: 0.4, pitch: 0.045 },
}
// Where one stands when evening falls: behind the model, so that the lighthouse
// on the table and the one across the water are lit side by side.
export const twins: Framing = {
  target: [2.2, 5.0, 1.7],
  width: 8.6,
  height: 6.3,
  yaw: -1.05,
  pitch: 0.07,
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

// An hour after sunset. The sea still has the last light, and the lamps do the rest.
export const dusk: Lighting = {
  extent: 17.5,
  key: [12.6, 24, 12.9, 1.5, 0xa8bcff],
  edge: [-14, 5, -16, 1.9, 0xff9a6a],
  fill: [0.42, 0x6f86c8],
  sky: [0x7f92e0, 0x5a4a66, 0.95],
  fog: [0xa68aa0, 0.0016],
  sea: [0x2b5f86, 0x1a2f66, 0xffc58a],
  shafts: 0,
  shadows: 0x6f7fc0,
  saturation: 1.08,
}

// Garden, harbour, workshop and table, and then down to the roof of the small
// house. A roof of the island and a roof of the model fill a picture in the
// very same way, so at that moment the flight changes from one to the other.
// Pulling back, one is over the island again.
const home = pose(opening)
const inside = (p: Pose): Pose => {
  const [x, y, z] = deeper(new Vector3(p[0], p[1], p[2])).toArray()
  return [x, y, z, p[3] - Math.log(times), p[4] - Math.log(times), p[5], p[6]]
}
type Pose = [number, number, number, number, number, number, number]
// Sizes are kept as logarithms: a seventh of the way in feels the same at every size.
function pose({ target, width, height, yaw, pitch }: Framing): Pose {
  return [...(target as [number, number, number]), Math.log(width), Math.log(height), yaw, pitch]
}
const stops: Pose[] = [
  home,
  pose({ target: [5.5, 3, -4], width: 17, height: 11, yaw: 0.02, pitch: 0.34 }),
  pose({ target: [6.4, 2.8, -5.3], width: 9.4, height: 5.8, yaw: 0.25, pitch: 0.42 }),
  pose({ target: [7.6, 1.6, 0.6], width: 9.4, height: 6.6, yaw: 0.18, pitch: 0.38 }),
  pose({ target: [-1.4, 3.9, 1.6], width: 7.4, height: 5, yaw: -0.05, pitch: 0.2 }),
  pose(views.table!),
  inside(pose({ target: [-5.4, 6.6, -1.7], width: 2.6, height: 1.9, yaw: -0.3, pitch: 0.7 })),
  inside(pose({ target: [-2.4, 5, -0.4], width: 17, height: 11, yaw: -0.42, pitch: 0.44 })),
  inside(home),
]
const length = duration / (stops.length - 1)
const path = cameraPath(
  stops.map((stop, i) => [i * length, ...stop]),
  length,
)
/** When the model has become the island. */
export const turning = 6 * length
export function tour(t: number): Framing | undefined {
  const at = t >= 0 && t < duration ? path(t) : undefined
  if (!at) return
  const size = t < turning ? 1 : times
  const target = new Vector3(...at.target)
  if (t >= turning) deeper(target, -1)
  return {
    target: target.toArray(),
    width: Math.exp(at.width) * size,
    height: Math.exp(at.height) * size,
    yaw: at.yaw,
    pitch: at.pitch,
  }
}
export const { orbit } = cameras(opening, [], 0.2, 0.05)
