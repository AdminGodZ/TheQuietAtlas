import * as T from 'three'
import { sequence } from './craft'

// The longest hair a coat can ask for, as in art/common/sculpt.py.
const longest = 0.16

export interface Grooming {
  hairs: number
  seed: number
  // Hairs gather into locks about this far apart, in metres.
  locks?: number
}

// Meshopt stores quantized positions. Convert to floating point before applying
// the node's decode transform, or sub-metre coordinates round off.
export function skinOf(mesh: T.Mesh, part: T.Object3D) {
  const skin = mesh.geometry.clone()
  for (const name of ['position', 'normal']) {
    const from = skin.getAttribute(name)
    const to = new T.BufferAttribute(new Float32Array(from.count * 3), 3)
    for (let j = 0; j < from.count; j++) to.setXYZ(j, from.getX(j), from.getY(j), from.getZ(j))
    skin.setAttribute(name, to)
  }
  return skin.applyMatrix4(new T.Matrix4().copy(part.matrixWorld).invert().multiply(mesh.matrixWorld))
}

// The artist paints the length of a coat into the alpha channel of its skin, and
// the way it lies into the texture coordinates.
export function combed(skin: T.BufferGeometry) {
  const paint = skin.getAttribute('color'),
    lie = skin.getAttribute('uv')
  const corners = paint.count
  const tint = new Float32Array(corners * 4),
    comb = new Float32Array(corners * 3)
  for (let i = 0; i < corners; i++) {
    tint.set([paint.getX(i), paint.getY(i), paint.getZ(i), paint.getW(i) * longest], i * 4)
    let x = lie.getX(i) * 2 - 1,
      y = 1 - lie.getY(i) * 2
    const z = 1 - Math.abs(x) - Math.abs(y)
    if (z < 0) [x, y] = [(1 - Math.abs(y)) * Math.sign(x || 1), (1 - Math.abs(x)) * Math.sign(y || 1)]
    const l = Math.hypot(x, y, z) || 1
    comb.set([x / l, y / l, z / l], i * 3)
  }
  return {
    index: skin.index!.array,
    at: skin.getAttribute('position').array,
    up: skin.getAttribute('normal').array,
    tint,
    comb,
  }
}

// Grow a coat on a combed skin. Every hair is a thin blade that rises from the
// skin, bends over and closes up with its lock. "roots" names the corner of the
// skin that each vertex moves with.
export function grow(skin: T.BufferGeometry, { hairs, seed, locks = 0.03 }: Grooming) {
  const random = sequence(seed)
  const { index, at, up, tint, comb } = combed(skin)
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
  function gather(x: number, y: number, z: number) {
    const i = Math.floor(x / locks - 0.5),
      j = Math.floor(y / locks - 0.5),
      k = Math.floor(z / locks - 0.5)
    let best = 9
    for (let n = 0; n < 8; n++) {
      const a = i + (n & 1),
        b = j + ((n >> 1) & 1),
        c = k + (n >> 2)
      const px = (a + 0.15 + 0.7 * chance(a, b, c, 0)) * locks,
        py = (b + 0.15 + 0.7 * chance(a, b, c, 1)) * locks,
        pz = (c + 0.15 + 0.7 * chance(a, b, c, 2)) * locks
      const d = (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2
      if (d < best) {
        best = d
        lock[0] = px - x
        lock[1] = py - y
        lock[2] = pz - z
        lock[3] = chance(a, b, c, 3)
      }
    }
  }
  const p = [0, 0, 0],
    n = [0, 0, 0],
    d = [0, 0, 0],
    s = [0, 0, 0]
  const point = (x: number, y: number, z: number, shade: number, c: number[], root: number) => {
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
    const weights = [1 - u, u - v, v]
    p.fill(0)
    n.fill(0)
    d.fill(0)
    const c = [0, 0, 0]
    let length = 0
    for (let k = 0; k < 3; k++) {
      const id = index[tri * 3 + k]!,
        w = weights[k]!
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
    const sx = d[1]! * n[2]! - d[2]! * n[1]!,
      sy = d[2]! * n[0]! - d[0]! * n[2]!,
      sz = d[0]! * n[1]! - d[1]! * n[0]!
    for (let k = 0; k < 3; k++)
      d[k]! += [sx, sy, sz][k]! * (twist + (random() - 0.5) * 0.3) + (random() - 0.5) * 0.12
    let l = Math.hypot(d[0]!, d[1]!, d[2]!) || 1
    for (let k = 0; k < 3; k++) d[k]! /= l
    s[0] = d[1]! * n[2]! - d[2]! * n[1]!
    s[1] = d[2]! * n[0]! - d[0]! * n[2]!
    s[2] = d[0]! * n[1]! - d[1]! * n[0]!
    l = Math.hypot(s[0], s[1], s[2]) || 1
    length *= 0.62 + 0.5 * random() + 0.16 * (lock[3]! - 0.5)
    const guard = random() < 0.12
    if (guard) length *= 1.16
    const half = ((0.0007 + 0.019 * length) * (0.7 + 0.6 * random())) / l
    const shade = (0.86 + 0.28 * random()) * (0.9 + 0.2 * lock[3]!) * (guard ? 1.12 : 1)
    const root = index[tri * 3]!
    const rise = 0.62 + 0.25 * random()
    const place = (t: number) => {
      // Integral of a direction that swings from the normal onto the skin.
      const out = length * (rise * t - 0.31 * t * t) - Math.min(0.002, 0.07 * length),
        along = length * (0.55 * t + 0.4 * t * t),
        close = 0.62 * long * t ** 1.4
      return [0, 1, 2].map((k) => p[k]! + n[k]! * out + d[k]! * along + lock[k]! * close)
    }
    const a = place(0)
    const q0 = point(a[0]! - s[0] * half, a[1]! - s[1] * half, a[2]! - s[2] * half, shade * 0.5, c, root)
    const q1 = point(a[0]! + s[0] * half, a[1]! + s[1] * half, a[2]! + s[2] * half, shade * 0.5, c, root)
    let e0 = q0,
      e1 = q1
    if (length > 0.026) {
      const b = place(0.52),
        w = half * 0.82
      e0 = point(b[0]! - s[0] * w, b[1]! - s[1] * w, b[2]! - s[2] * w, shade * 0.96, c, root)
      e1 = point(b[0]! + s[0] * w, b[1]! + s[1] * w, b[2]! + s[2] * w, shade * 0.96, c, root)
      faces.set([q0, q1, e1, q0, e1, e0], used)
      used += 6
    }
    const tip = place(1)
    faces.set([e0, e1, point(tip[0]!, tip[1]!, tip[2]!, shade * 1.2, c, root)], used)
    used += 3
  }
  const coat = new T.BufferGeometry()
  coat.setAttribute('position', new T.BufferAttribute(position.slice(0, vertices * 3), 3))
  coat.setAttribute('normal', new T.BufferAttribute(normal.slice(0, vertices * 4), 4, true))
  coat.setAttribute('color', new T.BufferAttribute(color.slice(0, vertices * 4), 4, true))
  coat.setIndex(new T.BufferAttribute(faces.slice(0, used), 1))
  return { coat, roots: roots.subarray(0, vertices) }
}
