import { along, size, views, type Shore } from './rules.ts'

// The island is a body with three directions to walk in, and height. A picture
// has room for two of them, so it shows a slice. This file knows where the slice
// lies and what it cuts. Lengths are in cells, and cell (0, 0, 0) spans 0 to 1.
export type Three = [number, number, number]
export const cell = 2
const dot = (a: Three, b: Three) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const mix = (a: Three, k: number, b: Three, l: number): Three => [
  a[0] * k + b[0] * l,
  a[1] * k + b[1] * l,
  a[2] * k + b[2] * l,
]
const unit = (axis: number, sign = 1): Three => [0, 1, 2].map((i) => (i === axis ? sign : 0)) as Three

export interface Slice {
  // The middle of the cell the traveller stands in. The slice turns around it.
  pivot: Three
  // The directions the picture shows across and into it, and the hidden one.
  across: Three
  into: Three
  hidden: Three
  // Which of the first two is slanted while the island turns.
  turning: 0 | 1
  angle: number
}

// Two swaps in a row must bring back the same picture, not its mirror image.
// The hidden direction therefore points the other way in every second view.
const parity = (v: readonly number[]) => ((v[1]! - v[0]! + 3) % 3 === 1 ? 1 : -1)

export const sliceAt = (s: Pick<Shore, 'at' | 'view'>, turning: 0 | 1 = 0, angle = 0) =>
  slice([0, 1, 2].map((axis) => along(s.at, axis) + 0.5) as Three, s.view, turning, angle)
export function slice(pivot: Three, view: number, turning: 0 | 1 = 0, angle = 0): Slice {
  const [x, y, h] = views[view]!
  const c = angle === 0 ? 1 : Math.cos(angle),
    k = angle === 0 ? 0 : Math.sin(angle)
  const sign = parity([x, y, h])
  // Turned towards the hidden direction, never away from it. The other one
  // follows at a right angle.
  const seen = unit(turning ? y : x),
    lost = unit(h)
  const slanted = mix(seen, c, lost, k)
  const rest = mix(seen, -k * sign, lost, c * sign)
  return {
    pivot,
    across: turning ? unit(x) : slanted,
    into: turning ? slanted : unit(y),
    hidden: rest,
    turning,
    angle,
  }
}

// A line runs through a box. Returns where it enters and leaves, or nothing.
export function chord(from: Three, way: Three, skip: Three, low: Three, high: Three) {
  let a = -99,
    b = 99
  for (let i = 0; i < 3; i++) {
    if (Math.abs(skip[i]!) > 1e-6) continue
    const d = way[i]!
    if (Math.abs(d) < 1e-6) {
      if (from[i]! <= low[i]! || from[i]! >= high[i]!) return null
      continue
    }
    const p = (low[i]! - from[i]!) / d,
      q = (high[i]! - from[i]!) / d
    a = Math.max(a, Math.min(p, q))
    b = Math.min(b, Math.max(p, q))
  }
  return b - a > 1e-5 ? ([a, b] as [number, number]) : null
}

// One of the parallel slices. The main one is number 0, the others lie that many
// cells away in the hidden direction and show as mirages.
export interface Layer {
  n: number
  from: Three
  // The middle of the island in this slice, measured from the traveller.
  middle: [number, number]
  // Half of how far it reaches, across and into the picture.
  half: [number, number]
}
export const farthest = 5
export function layers(s: Slice) {
  const found: Layer[] = []
  const low: Three = [0, 0, 0],
    high: Three = [size, size, size]
  for (let n = -farthest; n <= farthest; n++) {
    const from = mix(s.pivot, 1, s.hidden, n)
    const u = chord(from, s.across, s.into, low, high),
      w = chord(from, s.into, s.across, low, high)
    if (u && w)
      found.push({
        n,
        from,
        middle: [(u[0] + u[1]) / 2, (w[0] + w[1]) / 2],
        half: [(u[1] - u[0]) / 2, (w[1] - w[0]) / 2],
      })
  }
  return found
}

// At the end the other courts lie on the four sides of the first one. These slices
// are measured from the middle of the body, so all four are always there.
export function petals(s: Slice): Layer[] {
  const low: Three = [0, 0, 0],
    high: Three = [size, size, size],
    middle: Three = [size / 2, size / 2, size / 2]
  return [1, -1, 2, -2].flatMap((n) => {
    const from = mix(middle, 1, s.hidden, n)
    const u = chord(from, s.across, s.into, low, high),
      w = chord(from, s.into, s.across, low, high)
    if (!u || !w) return []
    return {
      n,
      from,
      middle: [(u[0] + u[1]) / 2, (w[0] + w[1]) / 2] as [number, number],
      half: [(u[1] - u[0]) / 2, (w[1] - w[0]) / 2] as [number, number],
    }
  })
}

// What a slice shows of a box: its middle and half its size, across and into
// the picture. Nothing if the slice misses it.
export function cut(s: Slice, l: Layer, centre: Three, reach: Three) {
  const low = mix(centre, 1, reach, -1),
    high = mix(centre, 1, reach, 1)
  const u = chord(l.from, s.across, s.into, low, high)
  if (!u) return null
  const w = chord(l.from, s.into, s.across, low, high)
  if (!w) return null
  return [(u[0] + u[1]) / 2, (u[1] - u[0]) / 2, (w[0] + w[1]) / 2, (w[1] - w[0]) / 2] as const
}

// What a slice shows of something round: the point nearest to its middle, and
// how far the slice passes it by.
export function pass(s: Slice, l: Layer, centre: Three) {
  const d = mix(centre, 1, l.from, -1)
  return [dot(d, s.across), dot(d, s.into), dot(d, s.hidden)] as const
}

// On a slant, a stair or a shell would lie further out than the edge it belongs to,
// all by itself. It keeps to that edge. The lengths are in cells.
export function moor(l: Layer, axis: 0 | 1, at: number, half: number, out: number) {
  const off = at - l.middle[axis]
  const beyond = Math.abs(off) - half - l.half[axis] - out
  return beyond > 0 ? at - Math.sign(off) * beyond : at
}
