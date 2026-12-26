import { sequence } from '../../world/random'

// The northern sky around the pole, drawn in at half its true breadth, so that whole
// constellations find room above the hill. Hours of right ascension, degrees of
// declination, brightness and warmth, as in any catalogue.
const named: [number, number, number, number][] = [
  // The plough
  [11.062, 61.75, 1.79, 1.07],
  [11.031, 56.38, 2.37, 0],
  [11.897, 53.69, 2.44, 0],
  [12.257, 57.03, 3.31, 0.08],
  [12.9, 55.96, 1.77, 0],
  [13.399, 54.93, 2.04, 0],
  [13.42, 54.99, 4, 0.1],
  [13.792, 49.31, 1.86, -0.19],
  // The little bear, with the pole star
  [2.53, 89.26, 1.6, 0.6],
  [17.54, 86.59, 4, 0],
  [16.766, 82.04, 4, 0.9],
  [15.734, 77.79, 4.1, 0],
  [16.292, 75.76, 4.4, 0.4],
  [14.845, 74.16, 2.08, 1.47],
  [15.345, 71.83, 3.05, 0],
  // Cassiopeia
  [0.675, 56.54, 2.23, 1.17],
  [0.153, 59.15, 2.27, 0.34],
  [0.945, 60.72, 2.3, -0.15],
  [1.43, 60.24, 2.68, 0.13],
  [1.907, 63.67, 3.38, -0.15],
  // Cepheus
  [21.31, 62.59, 2.51, 0.22],
  [21.478, 70.56, 3.23, -0.2],
  [23.656, 77.63, 3.21, 1.03],
  [22.181, 58.2, 3.35, 1.5],
  [22.828, 66.2, 3.52, 1.05],
  // The dragon
  [17.943, 51.49, 2.23, 1.52],
  [17.507, 52.3, 2.79, 0.95],
  [17.892, 56.87, 3.75, 1.18],
  [17.536, 55.18, 4.1, 0.2],
  [19.209, 67.66, 3.07, 0.99],
  [19.803, 70.27, 3.83, 0.9],
  [18.351, 72.73, 3.57, 0.5],
  [17.146, 65.71, 3.17, -0.1],
  [16.4, 61.51, 2.74, 0.91],
  [16.031, 58.57, 4, 0.5],
  [15.415, 58.97, 3.29, 1.17],
  [14.073, 64.38, 3.65, 0],
  [12.558, 69.79, 3.87, 0],
  [11.523, 69.33, 3.84, 1.6],
  // The swan and the lyre
  [20.69, 45.28, 1.25, 0.09],
  [20.37, 40.26, 2.2, 0.67],
  [19.512, 27.96, 3.1, 1.1],
  [20.77, 33.97, 2.46, 1.03],
  [19.75, 45.13, 2.87, 0],
  [18.616, 38.78, 0.03, 0],
  [18.835, 33.36, 3.5, 0],
  [18.982, 32.69, 3.25, 0],
  // The charioteer
  [5.278, 46, 0.08, 0.8],
  [5.992, 44.95, 1.9, 0.03],
  [5.995, 37.21, 2.62, 0],
  [4.95, 33.17, 2.69, 1.53],
  [5.438, 28.61, 1.65, -0.13],
]
const { PI } = Math
// How far the whole sky is turned at nightfall.
const evening = (24 * PI) / 180
// Along the milky way the small stars lie close together. It passes the pole on the side of
// Cassiopeia, as it does outside. This is its own pole.
const near = 0.27,
  side = (0.9 / 12) * PI + evening
export const river: [number, number, number] = [
  -Math.cos(near) * Math.cos(side),
  -Math.cos(near) * Math.sin(side),
  Math.sin(near),
]

// Way from the pole, bearing around it, brightness from 0 to 1, and warmth from 0 to 1.
export function starList(count: number) {
  const out: number[] = []
  for (const [hours, up, size, warm] of named)
    out.push(
      (((90 - up) / 180) * PI) / 2,
      (hours / 12) * PI + evening,
      0.42 + 0.58 * Math.max(0, 1 - size / 4.6),
      Math.min(1, Math.max(0, 0.22 + 0.42 * warm)),
    )
  const r = sequence(977),
    [a, b, c] = river,
    l = Math.hypot(a, b, c)
  for (let i = 0; i < count; i++) {
    // Denser around the pole, where the hill stands in front of them.
    let far = 0,
      round = 0
    for (let k = 0; k < 6; k++) {
      far = 2.1 * r() ** 0.6
      round = r() * 2 * PI
      const off = Math.sin(far) * (Math.cos(round) * a + Math.sin(round) * b) + Math.cos(far) * c
      if (i % 5 < 2 || Math.exp(-((off / l / 0.16) ** 2)) > r()) break
    }
    out.push(far, round, 0.05 + 0.4 * r() ** 5, r() ** 1.4)
  }
  return new Float32Array(out)
}
