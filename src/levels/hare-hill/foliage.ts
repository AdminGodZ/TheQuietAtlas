import * as T from 'three'
import { sequence } from '../../world/random'
import { smooth } from '../../world/normals'

// The two small things that a hawthorn is made of: a sprig of lobed leaves, and a bunch
// of may with its stalks, cupped petals and red anthers. Each is modelled once.
const { sin, cos, PI } = Math
// What a corner belongs to, for its colour.
export const leaf = 0,
  stalk = 1,
  petal = 2,
  anther = 3,
  heart = 4

class Shape {
  at: number[] = []
  // The point around which a flower closes, and what the corner is part of.
  core: number[] = []
  index: number[] = []
  add(rows: T.Vector3[][], kind: number, core?: T.Vector3) {
    const first = this.at.length / 3,
      n = rows[0]!.length
    rows.forEach((row, j) =>
      row.forEach((p, i) => {
        this.at.push(p.x, p.y, p.z)
        this.core.push(...(core ?? p).toArray(), kind)
        if (i && j) {
          const q = first + j * n + i
          this.index.push(q - n - 1, q - n, q, q - n - 1, q, q - 1)
        }
      }),
    )
  }
  tube(line: T.Vector3[], radius: (t: number) => number, kind: number, core?: T.Vector3) {
    const u = new T.Vector3(),
      w = new T.Vector3(),
      way = new T.Vector3()
    this.add(
      line.map((q, i) => {
        way
          .copy(line[Math.min(line.length - 1, i + 1)]!)
          .sub(line[Math.max(0, i - 1)]!)
          .normalize()
        u.set(0, 0, 1).addScaledVector(way, -way.z).normalize()
        w.crossVectors(way, u)
        return [0, 1, 2, 3].map((k) => {
          const a = (k / 3) * 2 * PI,
            r = radius(i / (line.length - 1))
          return q
            .clone()
            .addScaledVector(u, r * cos(a))
            .addScaledVector(w, r * sin(a))
        })
      }),
      kind,
      core,
    )
  }
  geometry() {
    const g = new T.InstancedBufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.at, 3))
    g.setAttribute('core', new T.Float32BufferAttribute(this.core, 4))
    g.setIndex(this.index)
    smooth(g)
    return g
  }
}
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
// Way along the leaf and half its width: three pairs of deep round lobes.
const lobes = [
  [0, 0.02],
  [0.16, 0.05],
  [0.27, 0.36],
  [0.36, 0.41],
  [0.42, 0.17],
  [0.53, 0.38],
  [0.63, 0.42],
  [0.69, 0.19],
  [0.8, 0.29],
  [0.89, 0.24],
  [1, 0.01],
] as const
const outline = [
  [0.1, 0.12],
  [0.55, 0.39],
  [1, 0.08],
] as const

// About a unit long, along +Y. The leaves turn their faces to +Z. The plain one is for a
// plant so far away that nobody can count the lobes of its leaves.
export function sprig(seed: number, plain = false, leaves = 9) {
  const r = sequence(seed),
    s = new Shape()
  const stem = (t: number) => v(0.07 * sin(t * 3.4), t * 0.8, 0.09 * sin(t * 2.2))
  s.tube((plain ? [0, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1]).map(stem), (t) => 0.017 * (1 - 0.7 * t), stalk)
  for (let i = 0; i < leaves; i++) {
    const last = i === leaves - 1,
      t = 0.12 + (0.88 * i) / (leaves - 1),
      side = last ? 0 : i % 2 ? 1 : -1
    const from = stem(t),
      long = (last ? 0.36 : 0.3 + 0.1 * r()) * (0.8 + 0.3 * sin(t * PI))
    // Up along the leaf, across it, and out of its face.
    const lean = side * (0.85 + 0.35 * r()),
      tilt = 0.25 + 0.5 * r()
    const up = v(sin(lean), cos(lean) * cos(tilt), sin(tilt) * 0.8).normalize()
    const face = v(0.5 * (r() - 0.5) - 0.3 * side, 0.35 * r(), 1).normalize()
    face.addScaledVector(up, -face.dot(up)).normalize()
    const across = v().crossVectors(up, face)
    const droop = 0.12 + 0.3 * r(),
      fold = 0.25 + 0.3 * r()
    s.add(
      (plain ? outline : lobes).map(([u, w]) =>
        [-1, 0, 1].map((k) =>
          from
            .clone()
            .addScaledVector(up, long * (0.12 + u + (k ? 0.05 * w : 0)))
            .addScaledVector(across, long * k * w)
            .addScaledVector(face, long * (fold * w * Math.abs(k) - droop * u * u)),
        ),
      ),
      leaf,
    )
  }
  return s.geometry()
}

// A flat bunch of may, a unit across, open towards +Y.
export function bunch(seed: number, plain = false, flowers = 8) {
  const r = sequence(seed),
    dust = sequence(seed + 1),
    s = new Shape()
  for (let i = 0; i < flowers; i++) {
    const a = i * 2.4 + 0.4 * r(),
      d = 0.44 * Math.sqrt((i + 0.3) / flowers)
    const at = v(d * cos(a), 0.36 - 0.35 * d * d + 0.05 * r(), d * sin(a))
    if (!plain)
      s.tube([v(0, -0.12, 0), v(at.x * 0.45, 0.08, at.z * 0.45), at], (t) => 0.014 - 0.005 * t, stalk)
    const up = v(at.x * 1.1 + 0.3 * (r() - 0.5), 1, at.z * 1.1 + 0.3 * (r() - 0.5)).normalize()
    const right = v(1, 0, 0).addScaledVector(up, -up.x).normalize(),
      front = v().crossVectors(up, right)
    const size = 0.19 + 0.04 * r(),
      turn = r() * PI
    const place = (b: number, out: number, high: number) =>
      at
        .clone()
        .addScaledVector(right, out * cos(b))
        .addScaledVector(front, out * sin(b))
        .addScaledVector(up, high)
    for (let k = 0; k < 5; k++) {
      const mid = turn + (k * 2 * PI) / 5
      // Round and cupped, with a waist where it joins.
      s.add(
        (plain
          ? [
              [0.2, 0.16, 0],
              [0.96, 0.42, 0.2],
            ]
          : [
              [0.16, 0.1, 0],
              [0.5, 0.42, 0.05],
              [0.82, 0.5, 0.17],
              [1, 0.26, 0.3],
            ]
        ).map(([out, wide, high]) =>
          (plain ? [-1, 1] : [-1, 0, 1]).map((e) =>
            place(
              mid + (e * wide!) / Math.max(0.3, out!),
              size * out! * (e ? 1 : 1.04),
              size * (high! + (e ? 0.1 : 0)),
            ),
          ),
        ),
        petal,
        at,
      )
    }
    s.add(
      [0, 1].map((j) =>
        (plain ? [0, 1.7, 3.4, 5] : [0, 1, 2, 3, 4, 5]).map((k) =>
          place((k / 5) * 2 * PI, j ? 0.24 * size : 0, (j ? 0.03 : 0.1) * size),
        ),
      ),
      heart,
      at,
    )
    for (let k = 0; k < (plain ? 0 : 9); k++) {
      const b = turn + k * 2.4,
        out = size * (0.24 + 0.2 * dust()),
        high = size * (0.32 + 0.14 * dust()),
        w = 0.045 * size
      s.add(
        [
          [place(b, out, high - w), place(b + 0.3, out + w, high)],
          [place(b - 0.3, out + w, high), place(b, out, high + w)],
        ],
        anther,
        at,
      )
    }
  }
  return s.geometry()
}
