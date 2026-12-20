import * as T from 'three'
import { Craft, action, mat, sequence, cos, sin, tau, v, type Point } from '../../world/craft'
import { branch, flower, mapleLeaf } from '../../world/garden'
import { blade } from '../../world/understory'

// A second stratum of smaller trees, climbing stems and sword ferns grows
// out of the damp ledges. Long stems are lofted through surveyed points.
export function undergrowth(root: T.Group) {
  const trees = new Craft(root, 'Spring garden')
  const maple = mapleLeaf(),
    bloom = flower(),
    r = sequence(502931)
  const greens = [0x5a7417, 0x9eae2a, 0x8e9e36, 0xadc638, 0x446920, 0x637a1f, 0x507232]
  const color = new T.Color()
  const tone = () => greens[Math.floor(r() * greens.length)]!
  function crown(center: Point, scale: number, pink = false) {
    const pos = v(...center)
    for (let j = 0; j < 9; j++) {
      const a = (tau * j) / 9,
        d = scale * (0.25 + 0.64 * r())
      const end = v(cos(a) * d, scale * (0.57 * r() + 0.12), sin(a) * d).add(pos)
      const mid = pos.clone().lerp(end, 0.571)
      mid.y -= scale * 0.108
      trees.rod(center, mid.toArray(), 0.017 * scale, 0x63311b, mat.paint, 0.009 * scale, 5)
      trees.rod(mid.toArray(), end.toArray(), 0.009 * scale, 0x81341b, mat.paint, 0.004 * scale, 5)
      for (let i = 0; i < (pink ? 48 : 26); i++) {
        const off = r() ** 0.6 * scale * 0.644,
          theta = tau * r(),
          h = r() * 0.44 * scale
        const x = end.x + off * cos(theta),
          y = end.y + h - 0.18 * off,
          z = end.z + off * sin(theta)
        if (y > 3.301 && x > 7.28 && x < 8.162 && z < -1.145 && z > -5.114) continue
        const blossom = pink && r() > 0.079
        color.set(blossom ? (i % 3 === 0 ? 0xffacbb : 0xffd4c8) : tone())
        color.multiplyScalar((0.417 + 0.58 * r() + 0.55 * (h / scale)) * (1 - 0.13 * off))
        const big = i % 6 === 0
        const size = scale * (blossom ? 0.069 + 0.091 * r() : 0.109 + 0.213 * r())
        const shape = blossom ? bloom : big ? maple : blade
        trees.part(
          shape,
          [x, y, z],
          [size * (big ? 0.824 : 0.922), size, size],
          color,
          blossom ? mat.blossom : mat.leaf,
          [0.7 - r() * 1.1, theta, 0.56 - r() * 1.12],
        )
      }
    }
  }
  // A split, sinuous trunk grows toward the gap between the railway and the water.
  const base: Point[] = [
    [-5.626, 0.837, 3.127],
    [-5.658, 1.541, 3.209],
    [-5.341, 2.346, 3.092],
    [-5.109, 3.226, 2.961],
    [-5.048, 4.03, 2.773],
    [-4.975, 4.764, 2.029],
    [-4.277, 5.483, 1.63],
    [-3.778, 5.957, 1.733],
  ]
  branch(trees, base, 0.372, 0.082)
  for (let j = 0; j < 7; j++) {
    const a = (tau * j) / 7
    branch(
      trees,
      [
        base[2]!,
        [-5.667 + 0.163 * cos(a), 1.509, 3.139 + 0.253 * sin(a)],
        [-5.82 + 0.371 * cos(a), 1.14, 3.21 + 0.676 * sin(a)],
        [-5.814 + 0.419 * cos(a), 0.622, 3.334 + 0.814 * sin(a)],
      ],
      0.105,
      0.014,
    )
  }
  const arms: Point[][] = [
    [base[2]!, [-4.213, 3.036, 3.886], [-3.929, 3.339, 3.627], [-3.351, 3.556, 3.451]],
    [base[3]!, [-5.223, 3.498, 3.361], [-5.821, 4.367, 3.105], [-5.921, 4.992, 2.742]],
    [base[5]!, [-4.527, 5.021, 2.541], [-3.917, 5.268, 2.631], [-3.224, 5.208, 2.814]],
    [base[6]!, [-4.379, 5.965, 1.417], [-4.887, 6.539, 1.331], [-4.693, 6.945, 1.081]],
    [base[6]!, [-4.448, 5.946, 1.709], [-5.149, 6.117, 1.992], [-5.928, 6.267, 1.932]],
    [base[4]!, [-4.291, 4.221, 3.123], [-3.775, 4.276, 3.077], [-3.522, 4.246, 2.774]],
  ]
  for (const [i, pts] of arms.entries()) {
    branch(trees, pts, 0.128, 0.018)
    crown(pts[3]!, [0.621, 0.726, 0.534, 0.772, 0.668, 0.563][i]!, i === 2)
    crown(pts[2]!, 0.388, i === 2)
  }
  crown(base[7]!, 0.51)
  // Honeysuckle twists around the trunk. Shoots alternate along the stem.
  const treePath = new T.CatmullRomCurve3(base.map((p) => v(...p)))
  for (let i = 0; i < 4; i++) {
    let last = treePath.getPointAt(0)
    for (let j = 1; j < 80; j++) {
      const t = j / 80
      const leaf = treePath.getPointAt(t)
      const theta = t * 19 + i * 1.67
      const radius = 0.312 - t * 0.236
      leaf.x += cos(theta) * radius
      leaf.z += sin(theta) * radius
      trees.rod(
        last.toArray(),
        leaf.toArray(),
        0.019 - 0.009 * t,
        0x4b4621,
        mat.wood,
        0.018 - 0.009 * t,
        5,
      )
      const size = 0.078 + 0.176 * r()
      trees.part(blade, leaf.toArray(), [0.73 * size, size, size], tone(), mat.leaf, [
        r(),
        theta,
        -r(),
      ])
      last = leaf
    }
  }
  for (const [x, y, z, h] of [
    [-7.151, 0.91, 1.637, 2.983],
    [-3.657, 0.839, 4.035, 1.319],
    [-1.784, 0.531, -4.705, 3.221],
    [8.644, 0.528, -3.102, 3.265],
    [8.657, 0.27, -1.553, 3.124],
    [2.629, 0.69, 3.042, 1.044],
    [2.175, 1.233, -3.835, 2.99],
    [8.884, 0.182, 1.937, 2.739],
    [2.762, 0.427, 5.428, 0.677],
    [7.142, 0.562, -4.635, 1.725],
  ] as const) {
    const onEmbankment = x > 8 && z < 0
    const drift = (r() - (onEmbankment ? 0.216 : 0.5)) * 1.289
    const stem: Point[] = [
      [x, y, z],
      [x + 0.226, y + h * 0.323, z + 0.059],
      [x - 0.046, y + h * 0.623, z - 0.208],
      [x + drift, y + h, z],
    ]
    branch(trees, stem, 0.038 * h, 0.018)
    for (let i = 0; i < 4; i++) {
      const start = stem[1 + (i % 2)]!,
        a = r() * tau
      const tip: Point = [
        x + drift * 0.487 + 0.661 * cos(a),
        y + h * (0.587 + 0.307 * r()),
        z + 0.617 * sin(a),
      ]
      if (onEmbankment) tip[0] = Math.max(8.534, tip[0])
      trees.rod(start, tip, 0.028, 0x50372b, mat.bark, 0.008, 5)
      crown(tip, 0.248 + 0.097 * h)
    }
    crown(stem[3]!, 0.239 + 0.161 * h)
  }
  for (const [x, y, z] of [
    [2.28, 0.549, 5.431],
    [-2.45, 1.032, 4.418],
    [1.315, 0.482, 4.282],
    [-6.172, 0.873, 4.317],
    [-7.327, 0.866, 3.529],
    [8.648, 0.5, 4.587],
    [-1.338, 0.815, 3.213],
    [-2.914, 1.094, 2.725],
    [5.306, 0.129, 5.97],
  ] as Point[]) {
    for (let i = 0; i < 13; i++) {
      const a = (tau * i) / 13
      const h = 0.365 + 0.489 * r(),
        spread = 0.424 + 0.382 * r()
      const path = (t: number) =>
        v(x + sin(a) * spread * t, y + h * (2.7 * t - 2.34 * t * t), z + cos(a) * spread * t)
      let prev = path(0)
      for (let j = 1; j <= 13; j++) {
        const t = j / 13
        const tip = path(t)
        trees.rod(prev.toArray(), tip.toArray(), 0.008, 0x78943c, mat.paint, 0.006, 4)
        const len = 0.25 * (0.312 + sin(3.13 * t))
        for (const side of [-1, 1]) {
          trees.part(blade, tip.toArray(), [0.39 * len, len, len], tone(), mat.leaf, [
            t * 1.57 - 1.115,
            a + side * 1.171,
            0.228 * side,
          ])
        }
        prev = tip
      }
    }
  }
  return action(trees.build(), 'tree', 'Garden')
}
