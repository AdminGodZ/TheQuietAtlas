import * as T from 'three'
import { sequence } from './craft'
import { combed } from './pelt'

export interface Plumage {
  seed: number
  // Distance between two feathers, and half their width, as shares of the length.
  gap?: number
  width?: number
  // How much each feather stands out from the next: shade at its root and fringe.
  relief?: number
  // The share of feathers with a drop of this colour at the tip.
  spots?: number
  drop?: number
}

// Lay contour feathers over a combed skin like shingles. Each one is a cupped
// blade with a raised shaft, a dark root and a pale fringe.
export function fledge(
  skin: T.BufferGeometry,
  { seed, gap = 0.42, width = 0.33, relief = 1, spots = 0, drop = 0x2a1a14 }: Plumage,
) {
  const random = sequence(seed)
  const { index, at, up, tint, comb } = combed(skin)
  const reach = new Float64Array(index.length / 3)
  let total = 0
  for (let j = 0; j < index.length; j += 3) {
    const [a, b, c] = [index[j]! * 3, index[j + 1]! * 3, index[j + 2]! * 3]
    const u = [0, 1, 2].map((k) => at[b + k]! - at[a + k]!),
      v = [0, 1, 2].map((k) => at[c + k]! - at[a + k]!)
    const length = (tint[(a / 3) * 4 + 3]! + tint[(b / 3) * 4 + 3]! + tint[(c / 3) * 4 + 3]!) / 3
    if (length > 0.008)
      total +=
        Math.hypot(
          u[1]! * v[2]! - u[2]! * v[1]!,
          u[2]! * v[0]! - u[0]! * v[2]!,
          u[0]! * v[1]! - u[1]! * v[0]!,
        ) /
        length ** 2
    reach[j / 3] = total
  }
  const position: number[] = [],
    normal: number[] = [],
    color: number[] = [],
    faces: number[] = [],
    roots: number[] = []
  // Even spacing: a feather is dropped where another one already sits.
  const cell = 0.03,
    taken = new Map<string, number[][]>()
  const key = (x: number, y: number, z: number) => x + ',' + y + ',' + z
  const free = (p: number[], space: number) => {
    const [i, j, k] = p.map((x) => Math.floor(x / cell)) as [number, number, number]
    const far = Math.ceil(space / cell)
    for (let a = -far; a <= far; a++)
      for (let b = -far; b <= far; b++)
        for (let c = -far; c <= far; c++)
          for (const q of taken.get(key(i + a, j + b, k + c)) ?? [])
            if ((q[0]! - p[0]!) ** 2 + (q[1]! - p[1]!) ** 2 + (q[2]! - p[2]!) ** 2 < space * space)
              return false
    const home = key(i, j, k)
    if (!taken.has(home)) taken.set(home, [])
    taken.get(home)!.push(p)
    return true
  }
  const mark = new T.Color(drop)
  const tries = Math.ceil((total / 2 / (0.7 * gap * gap)) * 9)
  // The outline along the shaft: distance from the root, breadth and shade.
  const rows = [
    [0, 0.4, 0.5],
    [0.4, 0.95, 0.72],
    [0.74, 1, 0.98],
    [0.93, 0.62, 1.1],
  ] as const
  for (let i = 0; i < tries; i++) {
    const want = random() * total
    let low = 0,
      high = reach.length - 1
    while (low < high) {
      const mid = (low + high) >> 1
      if (reach[mid]! < want) low = mid + 1
      else high = mid
    }
    const u = Math.sqrt(random()),
      v = u * random(),
      weights = [1 - u, u - v, v]
    const p = [0, 0, 0],
      n = [0, 0, 0],
      d = [0, 0, 0],
      c = [0, 0, 0]
    let length = 0
    for (let k = 0; k < 3; k++) {
      const id = index[low * 3 + k]!,
        w = weights[k]!
      for (let m = 0; m < 3; m++) {
        p[m]! += at[id * 3 + m]! * w
        n[m]! += up[id * 3 + m]! * w
        d[m]! += comb[id * 3 + m]! * w
        c[m]! += tint[id * 4 + m]! * w
      }
      length += tint[id * 4 + 3]! * w
    }
    if (length < 0.008 || !free(p, gap * length)) continue
    const side = [d[1]! * n[2]! - d[2]! * n[1]!, d[2]! * n[0]! - d[0]! * n[2]!, d[0]! * n[1]! - d[1]! * n[0]!]
    const twist = (random() - 0.5) * 0.3
    for (let k = 0; k < 3; k++) d[k]! += side[k]! * twist
    const l = Math.hypot(...side) || 1
    for (let k = 0; k < 3; k++) side[k] = side[k]! / l - twist * d[k]!
    length *= 0.9 + 0.25 * random()
    const half = length * width * (0.9 + 0.2 * random())
    const shade = 1 + (0.3 * random() - 0.15) * relief,
      spot = random() < spots
    const root = index[low * 3]!,
      first = position.length / 3
    const place = (t: number, x: number, tone: number, marked = false) => {
      // The tip stands off the skin, so it covers the root of the next one.
      const out = length * (0.015 + 0.2 * t - 0.09 * t * t) - Math.abs(x) * half * 0.22
      for (let k = 0; k < 3; k++) {
        position.push(p[k]! + d[k]! * length * t + side[k]! * half * x + n[k]! * out)
        normal.push(Math.max(-127, Math.min(127, 122 * (n[k]! + side[k]! * x * 0.42 + d[k]! * 0.25 * t))))
        const own = c[k]! * (1 + (tone - 1) * relief) * shade
        const worn = marked ? own + (mark.toArray()[k]! - own) * 0.8 : own
        color.push(Math.min(255, worn * 255))
      }
      normal.push(0)
      color.push(255)
      roots.push(root)
    }
    rows.forEach(([t, w, tone], j) => {
      const slip = (random() - 0.5) * 0.05
      place(t + slip - 0.03, -w, tone * 1.08)
      place(t, 0, tone * 0.9, spot && j === 3)
      place(t - slip - 0.03, w, tone * 1.08)
      if (j) {
        const b = first + j * 3
        faces.push(b - 3, b - 2, b, b - 2, b + 1, b, b - 2, b - 1, b + 1, b - 1, b + 2, b + 1)
      }
    })
    place(1, 0, 1.16)
    const b = first + 9
    faces.push(b, b + 1, b + 3, b + 1, b + 2, b + 3)
  }
  const coat = new T.BufferGeometry()
  coat.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  coat.setAttribute('normal', new T.BufferAttribute(Int8Array.from(normal), 4, true))
  coat.setAttribute('color', new T.BufferAttribute(Uint8Array.from(color), 4, true))
  coat.setIndex(faces)
  return { coat, roots: Uint32Array.from(roots) }
}
