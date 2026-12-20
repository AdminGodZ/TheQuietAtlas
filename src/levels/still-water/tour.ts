import { cameraPath } from '../../world/path.ts'
import type { Framing } from '../../game/types'
export const opening: Framing = {
  target: [-0.58, 2.516, 0.38],
  width: 19.64,
  height: 13.87,
  pitch: 0.378,
  yaw: 0.369,
  distance: 28,
}
export const shots: Record<string, Framing> = {
  quay: { target: [0, 1.361, 3.102], width: 11.74, height: 5.36, pitch: 0.199, yaw: 0.062 },
  house: { target: [0, 1.562, 0.071], width: 9.21, height: 6.596, pitch: 0.948, yaw: 0.246 },
  den: { target: [1.936, 3.837, 1.463], width: 3.239, height: 2.192, pitch: 0.286, yaw: 0.211 },
  moorings: { target: [5.428, 0.81, 2.431], width: 7.861, height: 6.073, pitch: 0.736, yaw: 0.626 },
  mill: { target: [4.044, 1.574, -0.54], width: 6.951, height: 5.611, pitch: 0.294, yaw: 1.475 },
  garden: { target: [-5.282, 3.88, -0.24], width: 9.573, height: 10.315, pitch: 0.199, yaw: -0.776 },
}
// A continuous 12-second arc around the whole island. The camera and
// its first derivative agree at the join. The world keeps its own clock.
export const orbitDuration = 12
export function orbit(seconds: number): Framing {
  const phase = (2 * Math.PI * seconds) / orbitDuration
  const drift = Math.sin(phase),
    rise = (1 - Math.cos(phase)) * 0.5
  return {
    ...opening,
    yaw: opening.yaw + 0.219 * drift,
    pitch: opening.pitch + 0.054 * rise + 0.023 * drift,
    width: opening.width * (1 + 0.032 * drift + 0.029 * rise),
    height: opening.height * (1 + 0.056 * drift + 0.057 * rise),
    target: [
      opening.target[0] + 0.117 * drift,
      opening.target[1] + 0.022 * rise,
      opening.target[2] + 0.102 * rise,
    ],
  }
}

// Travel up from the water, cross the canopy and descend the east bank.
// Every beat uses the same camera and perspective as free exploration.
const glide = cameraPath(
  [
    [0, ...opening.target, opening.width, opening.height, opening.yaw, opening.pitch],
    [3.2, -1.37, 2.657, 0.985, 17.65, 11.2, 0.133, 0.209],
    [6.4, -2.964, 2.538, 1.319, 10.72, 6.785, -0.221, 0.178],
    [9.6, -1.882, 2.388, 2.164, 8.541, 5.269, -0.413, 0.173],
    [12.8, 0.932, 3.406, 1.78, 5.946, 3.91, -0.199, 0.176],
    [16, 1.932, 3.821, 1.436, 3.649, 2.327, 0.058, 0.29],
    [19.2, 2.09, 3.942, 1.421, 3.72, 2.379, 0.37, 0.339],
    [22.4, 2.874, 3.237, 1.112, 7.5, 5.294, 0.833, 0.348],
    [25.6, 4.21, 1.316, -0.134, 6.32, 4.25, 1.422, 0.32],
    [28.8, 5.731, 0.937, 1.453, 7.34, 5.37, 1.331, 0.357],
    [32, 5.624, 0.754, 2.935, 7.02, 4.995, 0.821, 0.616],
    [35.2, 1.663, 1.854, 2.537, 14.469, 9.084, 0.51, 0.275],
    [38.4, ...opening.target, opening.width, opening.height, opening.yaw, opening.pitch],
  ],
  3.2,
)
export function tour(seconds: number) {
  if (seconds < 0 || seconds >= 38.4) return
  const frame = glide(seconds)
  if (frame) frame.distance = opening.distance
  return frame
}
