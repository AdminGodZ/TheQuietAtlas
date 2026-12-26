import { sequence } from './random'

// The arithmetic behind fur and feathers. It works on plain numbers and knows
// nothing of Three.js, so that a worker can load it alone. See groom.ts.
export interface Skin {
  index: ArrayLike<number>
  at: ArrayLike<number>
  up: ArrayLike<number>
  tint: Float32Array
  comb: Float32Array
}
// The attributes of a coat. "roots" names the corner of the skin that each
// vertex moves with.
export interface Strands {
  position: Float32Array<ArrayBuffer>
  normal: Int8Array<ArrayBuffer>
  color: Uint8Array<ArrayBuffer>
  uv?: Float32Array<ArrayBuffer>
  index: Uint32Array<ArrayBuffer>
  roots: Uint32Array<ArrayBuffer>
}

export interface Grooming {
  hairs: number
  seed: number
  // Hairs gather into locks about this far apart, in metres.
  locks?: number
  // Fewer hairs can cover the same skin when each one is broader.
  breadth?: number
  // How far long hair stands off the skin, from 0 for a silky coat to 1.
  rise?: number
}

// Grow a coat on a combed skin. Every hair is a thin blade that rises from the
// skin, bends over and closes up with its lock.
export function hair({ index, at, up, tint, comb }: Skin, look: Grooming): Strands {
  const { hairs, seed, locks = 0.03, breadth = 1, rise: lift = 1 } = look
  const random = sequence(seed)
  // Short fur needs more hairs than long fur to cover the same skin.
  const reach = new Float64Array(index.length / 3)
  let total = 0
  for (let j = 0; j < index.length; j += 3) {
    const [a, b, c] = [index[j]! * 3, index[j + 1]! * 3, index[j + 2]! * 3]
    const ux = at[b]! - at[a]!,
      uy = at[b + 1]! - at[a + 1]!,
      uz = at[b + 2]! - at[a + 2]!
    const vx = at[c]! - at[a]!,
      vy = at[c + 1]! - at[a + 1]!,
      vz = at[c + 2]! - at[a + 2]!
    const area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx)
    const length = (tint[(a / 3) * 4 + 3]! + tint[(b / 3) * 4 + 3]! + tint[(c / 3) * 4 + 3]!) / 3
    if (length > 0.003) total += area / Math.sqrt(length + 0.004)
    reach[j / 3] = total
  }
  const position = new Float32Array(hairs * 15),
    normal = new Int8Array(hairs * 20),
    color = new Uint8Array(hairs * 20)
  const faces = new Uint32Array(hairs * 9),
    roots = new Uint32Array(hairs * 5)
  let vertices = 0,
    used = 0,
    tri = 0
  const lock = new Float64Array(4)
  const chance = (x: number, y: number, z: number, k: number) => {
    const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + k * 53.3 + seed) * 43758.5453
    return n - Math.floor(n)
  }
  // Hairs are grown in triangle order. Neighbours revisit the same eight
  // cells, so keep a small fixed cache of lock centres and their twist.
  // Store all three coordinates to make collisions harmless.
  const cells = new Float64Array(7 * 512).fill(NaN)
  function gather(x: number, y: number, z: number) {
    const i = Math.floor(x / locks - 0.5),
      j = Math.floor(y / locks - 0.5),
      k = Math.floor(z / locks - 0.5)
    let best = 9
    for (let n = 0; n < 8; n++) {
      const a = i + (n & 1),
        b = j + ((n >> 1) & 1),
        c = k + (n >> 2)
      const slot = ((a * 73 + b * 151 + c * 199) & 511) * 7
      if (cells[slot] !== a || cells[slot + 1] !== b || cells[slot + 2] !== c) {
        cells[slot] = a
        cells[slot + 1] = b
        cells[slot + 2] = c
        cells[slot + 3] = (a + 0.15 + 0.7 * chance(a, b, c, 0)) * locks
        cells[slot + 4] = (b + 0.15 + 0.7 * chance(a, b, c, 1)) * locks
        cells[slot + 5] = (c + 0.15 + 0.7 * chance(a, b, c, 2)) * locks
        cells[slot + 6] = chance(a, b, c, 3)
      }
      const px = cells[slot + 3]!,
        py = cells[slot + 4]!,
        pz = cells[slot + 5]!
      const d = (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2
      if (d < best) {
        best = d
        lock[0] = px - x
        lock[1] = py - y
        lock[2] = pz - z
        lock[3] = cells[slot + 6]!
      }
    }
  }
  const p = [0, 0, 0],
    n = [0, 0, 0],
    d = [0, 0, 0],
    s = [0, 0, 0],
    c = [0, 0, 0],
    center = [0, 0, 0]
  const point = (x: number, y: number, z: number, shade: number, root: number) => {
    position[vertices * 3] = x
    position[vertices * 3 + 1] = y
    position[vertices * 3 + 2] = z
    for (let k = 0; k < 3; k++) {
      normal[vertices * 4 + k] = n[k]! * 127
      color[vertices * 4 + k] = Math.min(255, c[k]! * shade * 255)
    }
    color[vertices * 4 + 3] = 255
    roots[vertices] = root
    return vertices++
  }
  for (let i = 0; i < hairs; i++) {
    const want = ((i + random()) * total) / hairs
    while (tri + 1 < reach.length && reach[tri]! < want) tri++
    const u = Math.sqrt(random()),
      v = u * random()
    p.fill(0)
    n.fill(0)
    d.fill(0)
    c.fill(0)
    let length = 0
    for (let k = 0; k < 3; k++) {
      const id = index[tri * 3 + k]!,
        w = k === 0 ? 1 - u : k === 1 ? u - v : v
      for (let m = 0; m < 3; m++) {
        p[m]! += at[id * 3 + m]! * w
        n[m]! += up[id * 3 + m]! * w
        d[m]! += comb[id * 3 + m]! * w
        c[m]! += tint[id * 4 + m]! * w
      }
      length += tint[id * 4 + 3]! * w
    }
    if (length < 0.003) continue
    gather(p[0]!, p[1]!, p[2]!)
    const long = Math.min(1, length / 0.05)
    // Whole locks differ a little in lie and shade, single hairs differ more.
    const twist = (lock[3]! - 0.5) * 0.5 * long
    s[0] = d[1]! * n[2]! - d[2]! * n[1]!
    s[1] = d[2]! * n[0]! - d[0]! * n[2]!
    s[2] = d[0]! * n[1]! - d[1]! * n[0]!
    for (let k = 0; k < 3; k++)
      d[k]! += s[k]! * (twist + (random() - 0.5) * 0.3) + (random() - 0.5) * 0.12
    let l = Math.hypot(d[0]!, d[1]!, d[2]!) || 1
    for (let k = 0; k < 3; k++) d[k]! /= l
    s[0] = d[1]! * n[2]! - d[2]! * n[1]!
    s[1] = d[2]! * n[0]! - d[0]! * n[2]!
    s[2] = d[0]! * n[1]! - d[1]! * n[0]!
    l = Math.hypot(s[0], s[1], s[2]) || 1
    length *= 0.62 + 0.5 * random() + 0.16 * (lock[3]! - 0.5)
    const guard = random() < 0.12
    if (guard) length *= 1.16
    const half = (breadth * (0.0007 + 0.019 * length) * (0.7 + 0.6 * random())) / l
    const shade = (0.86 + 0.28 * random()) * (0.9 + 0.2 * lock[3]!) * (guard ? 1.12 : 1)
    const root = index[tri * 3]!
    const rise = 0.62 + 0.25 * random(),
      stand = 1 - (1 - lift) * long
    const place = (t: number) => {
      // Integral of a direction that swings from the normal onto the skin.
      const out = length * (rise * t - 0.31 * t * t) * stand - Math.min(0.002, 0.07 * length),
        along = length * (0.55 * t + 0.4 * t * t),
        close = 0.62 * long * t ** 1.4
      for (let k = 0; k < 3; k++) center[k] = p[k]! + n[k]! * out + d[k]! * along + lock[k]! * close
      return center
    }
    const a = place(0)
    const q0 = point(a[0]! - s[0] * half, a[1]! - s[1] * half, a[2]! - s[2] * half, shade * 0.5, root)
    const q1 = point(a[0]! + s[0] * half, a[1]! + s[1] * half, a[2]! + s[2] * half, shade * 0.5, root)
    let e0 = q0,
      e1 = q1
    if (length > 0.026) {
      const b = place(0.52),
        w = half * 0.82
      e0 = point(b[0]! - s[0] * w, b[1]! - s[1] * w, b[2]! - s[2] * w, shade * 0.96, root)
      e1 = point(b[0]! + s[0] * w, b[1]! + s[1] * w, b[2]! + s[2] * w, shade * 0.96, root)
      faces[used++] = q0
      faces[used++] = q1
      faces[used++] = e1
      faces[used++] = q0
      faces[used++] = e1
      faces[used++] = e0
    }
    const tip = place(1)
    faces[used++] = e0
    faces[used++] = e1
    faces[used++] = point(tip[0]!, tip[1]!, tip[2]!, shade * 1.2, root)
  }
  return {
    position: position.slice(0, vertices * 3),
    normal: normal.slice(0, vertices * 4),
    color: color.slice(0, vertices * 4),
    index: faces.slice(0, used),
    roots: roots.slice(0, vertices),
  }
}

export interface Plumage {
  seed: number
  // Distance between two feathers, and half their width, as shares of the length.
  gap?: number
  width?: number
  // How much each feather stands out from the next: shade at its root and fringe.
  relief?: number
  // The share of feathers with a drop of this colour at the tip.
  spots?: number
  drop?: 'dark' | 'light'
}

// Lay contour feathers over a combed skin like shingles. Each one is a cupped
// blade with a raised shaft, a dark root and a pale fringe.
export function feathers(
  { index, at, up, tint, comb }: Skin,
  { seed, gap = 0.42, width = 0.33, relief = 1, spots = 0, drop = 'dark' }: Plumage,
): Strands {
  const random = sequence(seed)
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
    uv: number[] = [],
    faces: number[] = [],
    roots: number[] = []
  // Even spacing: a feather is dropped where another one already sits.
  const cell = 0.03,
    taken = new Map<number, number[][]>()
  const key = (x: number, y: number, z: number) => ((x + 1024) * 2048 + y + 1024) * 2048 + z + 1024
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
  const tries = Math.ceil((total / 2 / (0.7 * gap * gap)) * 9)
  // The outline along the shaft: distance from the root, breadth and shade.
  const rows = [
    [0, 0.4, 0.5],
    [0.41, 0.97, 0.64],
    [0.72, 1, 0.88],
    [0.92, 0.61, 1.06],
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
    const side = [
      d[1]! * n[2]! - d[2]! * n[1]!,
      d[2]! * n[0]! - d[0]! * n[2]!,
      d[0]! * n[1]! - d[1]! * n[0]!,
    ]
    const twist = (random() - 0.5) * 0.3
    for (let k = 0; k < 3; k++) d[k]! += side[k]! * twist
    const l = Math.hypot(...side) || 1
    for (let k = 0; k < 3; k++) side[k] = side[k]! / l - twist * d[k]!
    length *= 0.9 + 0.25 * random()
    const half = length * width * (0.9 + 0.2 * random())
    const shade = 1 + (0.44 * random() - 0.22) * relief,
      tile = random() >= spots ? 0 : drop === 'dark' ? 1 : 2
    const root = index[low * 3]!,
      first = position.length / 3
    const place = (t: number, x: number, tone: number) => {
      // The tip stands off the skin, so it covers the root of the next one.
      const out = length * (0.008 + 0.245 * t - 0.125 * t * t) - Math.abs(x) * half * 0.22
      for (let k = 0; k < 3; k++) {
        position.push(p[k]! + d[k]! * length * t + side[k]! * half * x + n[k]! * out)
        normal.push(
          Math.max(-127, Math.min(127, 122 * (n[k]! + side[k]! * x * 0.42 + d[k]! * 0.25 * t))),
        )
        const own = c[k]! * (1 + (tone - 1) * relief) * shade
        color.push(Math.min(255, own * 255))
      }
      uv.push((tile + 0.5 + 0.45 * x) / 4, Math.max(0, t))
      normal.push(0)
      color.push(255)
      roots.push(root)
    }
    rows.forEach(([t, w, tone], j) => {
      const slip = (random() - 0.5) * 0.05
      place(t + slip - 0.03, -w, tone * 1.08)
      place(t, 0, tone * 0.97)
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
  return {
    position: Float32Array.from(position),
    normal: Int8Array.from(normal),
    color: Uint8Array.from(color),
    uv: Float32Array.from(uv),
    index: Uint32Array.from(faces),
    roots: Uint32Array.from(roots),
  }
}

export type Cut = { fur: Grooming } | { feathers: Plumage }
export interface Order {
  id: number
  skin: Skin
  cuts: Cut[]
}
export const cutting = (skin: Skin, cut: Cut) =>
  'fur' in cut ? hair(skin, cut.fur) : feathers(skin, cut.feathers)
