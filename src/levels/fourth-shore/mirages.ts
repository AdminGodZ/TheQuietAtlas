import { drop } from './frame'
import type { Station } from './body'
import { cell, type Layer } from './space'
import { opening, tall, upright } from './tour'

// The parallel slices stand in the haze on a wide bow, each smaller and further off:
// to the right and back as the camera sees it, their size and their veil. The first
// lie to the right, the ones on the other side of the hidden direction to the left.
type Place = readonly [number, number, number, number]
const wide: Record<1 | -1, readonly Place[]> = {
  1: [
    [14.6, 4.6, 0.56, 0.24],
    [20, 21, 0.46, 0.38],
    [17.5, 36, 0.38, 0.46],
    [6.5, 48, 0.31, 0.5],
    [2, 60, 0.26, 1],
  ],
  [-1]: [
    [-15.5, 17, 0.5, 0.26],
    [-12, 38, 0.4, 0.4],
    [-5, 54, 0.33, 0.52],
    [3, 62, 0.28, 0.62],
    [8, 70, 0.24, 1],
  ],
}
// On a phone held upright they rise above the court, left and right in turns.
const high: Record<1 | -1, readonly Place[]> = {
  1: [
    [5.5, 20.5, 0.4, 0.24],
    [-4, 25, 0.36, 0.38],
    [4.5, 30, 0.3, 0.5],
    [-4, 33.5, 0.25, 0.6],
    [0, 40, 0.2, 1],
  ],
  [-1]: [
    [-4, 20.5, 0.4, 0.24],
    [5.5, 25, 0.36, 0.38],
    [-3, 30, 0.3, 0.5],
    [5.5, 33.5, 0.25, 0.6],
    [0, 40, 0.2, 1],
  ],
}
export function station(n: number): Station {
  if (!n) return { at: [0, drop, 0], size: 1, veil: 0 }
  const upwards = tall()
  const [side, back, size, veil] = (upwards ? high : wide)[n > 0 ? 1 : -1][Math.abs(n) - 1]!
  const { yaw } = upwards ? upright : opening
  const c = Math.cos(yaw),
    k = Math.sin(yaw)
  return { at: [side * c - back * k, drop * size, -side * k - back * c], size, veil }
}

// The four courts at the end, one on each side of the island. They come out of its
// flanks, small, and grow while they move away.
const sides: Record<number, readonly [number, number]> = {
  1: [1, 0],
  [-1]: [-1, 0],
  2: [0, -1],
  [-2]: [0, 1],
}
export function petal(open: number, half: readonly [number, number]) {
  return (n: number, l: Layer): Station => {
    if (!n) return { at: [0, drop, 0], size: 1, veil: 0 }
    const size = 0.6 * open ** 1.3
    const [x, z] = sides[n]!
    const i = x ? 0 : 1
    const far = open * (half[i] * cell + 3.4 + (l.half[i] * cell + 3) * 0.6)
    return { at: [x * far, drop * size, z * far], size: Math.max(size, 0.001), veil: 0.05 }
  }
}
