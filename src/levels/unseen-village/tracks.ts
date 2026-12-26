import * as T from 'three'
import { rules, places } from './places'
import site from './layout.json' with { type: 'json' }

type Point = [number, number, number]
// How the ground runs between two places: along the rill, over the bridge, down
// the steps to the ford and across the roof. Measured on the finished model, in
// the order of the paths.
const between: Point[][] = [
  [
    [-8.92, 1.29, 5],
    [-8.24, 1.36, 4.54],
    [-7.75, 1.81, 4.21],
    [-6.75, 1.79, 3.58],
  ],
  [
    [-9.55, 1.31, 4],
    [-9.3, 1.3, 3.43],
    [-9.46, 2.38, -0.6],
  ],
  [
    [-9.11, 1.29, 4.53],
    [-8.78, 1.47, 4.41],
    [-8.59, 1.62, 4.27],
    [-5.84, 2.48, 2.14],
    [-5.34, 2.4, 1.85],
  ],
  [
    [-2.99, 2.43, 0.99],
    [-2.77, 2.56, 0.58],
    [-2.62, 2.69, 0.27],
    [-2.42, 3.81, -2.12],
    [-2.35, 3.97, -2.67],
    [-1.72, 4.01, -3.53],
    [-0.32, 3.79, -3.72],
    [0.91, 3.36, -3.7],
    [1.91, 2.97, -3.5],
  ],
  [
    [-3.76, 2.42, 1.4],
    [-3.05, 2.5, 1.49],
    [-2.34, 2.46, 1.5],
    [-1.56, 2.23, 1.43],
    [-0.99, 1.94, 1.38],
  ],
  [
    [3.05, 2.91, -2.63],
    [3.05, 2.45, -2.02],
    [3.05, 1.99, -1.21],
  ],
  [
    [3.3, 2.97, -2.85],
    [3.84, 3.1, -2.61],
    [4.5, 3.09, -2.35],
    [5.03, 2.92, -2.16],
    [6.09, 2.2, -1.82],
    [6.61, 2.05, -1.65],
  ],
  [
    [3.05, 1.78, -0.33],
    [3.05, 0.73, 0.47],
    [3.08, 0.6, 0.79],
    [3.07, 0.68, 1.21],
    [2.97, 0.68, 1.67],
    [3.16, 0.67, 2.23],
    [3.12, 0.67, 3.04],
    [3.25, 0.6, 3.6],
    [3.3, 0.48, 4.2],
    [3.3, 1.9, 5.41],
  ],
  [
    [4.02, 1.99, 5.32],
    [4.11, 1.89, 4.03],
    [4.25, 2.18, 3.74],
    [4.28, 2.52, 3.83],
    [4.32, 4.06, 4.96],
    [4.31, 5.72, 5.95],
    [4.8, 5.59, 6],
    [6.5, 5.59, 5.91],
    [6.78, 5.72, 5.8],
    [6.84, 4.36, 5.01],
    [6.98, 3.42, 4.39],
    [7.22, 3.3, 4.42],
    [7.89, 3.2, 4.53],
    [8.49, 2.77, 4.59],
  ],
  [
    [7.2, 1.8, -1.3],
    [7.55, 1.74, -1.01],
    [8.97, 1.74, 0.06],
    [9.25, 1.8, 0.28],
  ],
  [
    [9.6, 2.77, 4.35],
    [10.76, 2.78, 3.96],
  ],
  [
    [9.81, 1.89, 0.39],
    [10.02, 1.98, 0.31],
    [10.28, 2.17, 0.09],
    [10.78, 2.34, -0.39],
    [11.58, 2.79, -1.49],
  ],
  [
    [1.66, 2.89, -3.42],
    [1.16, 3.0, -3.44],
    [0.86, 2.64, -3.45],
    [0.6, 2.36, -3.33],
    [0.21, 2.36, -3.16],
    [0.24, 2.39, 0.05],
    [0.16, 2.36, 0.52],
    [0.09, 2.07, 0.86],
    [-0.05, 1.9, 1],
  ],
  [],
]
// The soles of his feet at each place.
const floor = [1.32, 1.88, 2.56, 2.41, 2.96, 1.88, 1.9, 1.88, 2, 2.76, 1.88, 2.46, 2.77]
export const stand = places.spots.map(([x, , z], i): Point => [x, floor[i]!, z])

// The whole way between two neighbours, for whoever wants to look at it.
export function course(n: number, target: T.Vector3[]) {
  const [a, b] = rules.paths[n]!
  const points = [stand[a]!, ...between[n]!, stand[b]!]
  target.forEach((p, i) => p.fromArray(points[Math.min(i, points.length - 1)]!))
}
export const ferry = rules.paths.findIndex(([, , way]) => way === 'raft')
export const sailing = new T.CatmullRomCurve3(
  [
    [-5.5, 0, 4.12],
    [-4.6, 0, 3.55],
    [-3.6, 0, 3.08],
    [-2, 0, 2.55],
    [-0.3, 0, 2.3],
  ].map((p) => new T.Vector3(...(p as Point))),
)

// The deck of the raft, which only ever sails when the canal is full.
const aboard = site.canal.high + 0.14

// One walk over several places, measured along the ground.
export function track(way: number[]) {
  const points: T.Vector3[] = []
  const marks: number[] = [0]
  const run: number[] = []
  // The stretches that are sailed, as distances from the start.
  const afloat: { from: number; to: number; back: boolean }[] = []
  let long = 0
  const add = (x: number, y: number, z: number) => {
    const p = new T.Vector3(x, y, z)
    const last = points.at(-1)
    if (last) long += last.distanceTo(p)
    points.push(p)
    run.push(long)
  }
  add(...stand[way[0]!]!)
  way.slice(1).forEach((to, i) => {
    const from = way[i]!
    const n = rules.paths.findIndex(([a, b]) => (a === from && b === to) || (a === to && b === from))
    const back = rules.paths[n]![1] === from
    const start = long
    if (n === ferry)
      for (let k = 0; k <= 12; k++)
        sailing.getPoint(back ? 1 - k / 12 : k / 12, spare) && add(spare.x, aboard, spare.z)
    else for (const p of back ? [...between[n]!].reverse() : between[n]!) add(...p)
    if (n === ferry) afloat.push({ from: run[run.length - 13]!, to: long, back })
    add(...stand[to]!)
    if (n !== ferry && long === start) long += 0.01
    marks.push(long)
  })
  return {
    long,
    marks,
    // Where he is after so many metres, and which way he looks. Returns how far
    // across the water he is, or less than nothing on land.
    at(d: number, place: T.Vector3, ahead: T.Vector3) {
      const s = T.MathUtils.clamp(d, 0, long)
      let i = 1
      while (i < run.length - 1 && run[i]! < s) i++
      const a = points[i - 1]!,
        b = points[i] ?? a
      const f = b === a ? 0 : (s - run[i - 1]!) / Math.max(1e-6, run[i]! - run[i - 1]!)
      place.lerpVectors(a, b, f)
      ahead.subVectors(b, a)
      const boat = afloat.find((r) => s >= r.from && s <= r.to)
      if (!boat) return -1
      const across = (s - boat.from) / (boat.to - boat.from)
      return boat.back ? 1 - across : across
    },
  }
}
const spare = new T.Vector3()
export type Track = ReturnType<typeof track>
