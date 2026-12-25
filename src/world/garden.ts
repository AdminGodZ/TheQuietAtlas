import * as T from 'three'
import { smooth } from './normals'
import { action, Craft, cos, mat, panel, sequence, sin, tau, v, type Point } from './craft'

export function branch(h: Craft, coords: Point[], radius: number, end: number) {
  const path = new T.CatmullRomCurve3(coords.map((p) => v(...p)))
  const steps = coords.length * 3
  const g = new T.TubeGeometry(path, steps, 1, radius > 0.13 ? 11 : 6)
  const p = g.getAttribute('position')
  const rings = p.count / (steps + 1)
  for (let j = 0; j <= steps; j++) {
    const u = j / steps,
      center = path.getPointAt(u)
    for (let i = 0; i < rings; i++) {
      const idx = j * rings + i
      const r = ((1 - u) * radius + u * end) * (1 + 0.11 * sin(i * 37 + u) + 0.095 * cos(i * 11 - u * 7))
      const b = v().fromBufferAttribute(p, idx).sub(center).multiplyScalar(r).add(center)
      p.setXYZ(idx, b.x, b.y, b.z)
    }
  }
  smooth(g)
  h.part(g, [0, 0, 0], [1, 1, 1], 0x54382a, mat.bark)
}

export const mapleLeaf = () => {
  // Lobes radiate from a folded midrib.
  const points = [0, 0, 0],
    tri: number[] = []
  for (let i = 0; i < 14; i++) {
    const a = ((i - 7) * tau) / 14
    const s = (i % 2 ? 0.95 : 0.42) * (1 + 0.28 * cos(a))
    points.push(s * sin(a), 0.22 * s + 0.12 * cos(3 * a), s * cos(a))
    tri.push(0, i + 1, ((i + 1) % 14) + 1)
  }
  return panel(points, tri)
}

const petal = [
  [-0.56, 0.43, 0.155],
  [-0.32, 0.93, 0.34],
  [0, 1, 0.32],
  [0.33, 0.94, 0.42],
  [0.57, 0.49, 0.12],
] as const
// A petal of two triangles covers the same area for a flower that is only a few
// pixels wide.
const speck = [
  [-0.42, 0.81, 0.27],
  [0, 1.06, 0.34],
  [0.43, 0.83, 0.3],
] as const
export function flower(outline: typeof petal | typeof speck = petal) {
  const positions = [0, 0.04, 0],
    colors = [0.92, 0.19, 0.071],
    indices: number[] = []
  const n = outline.length
  for (let j = 0; j < 5; j++) {
    const t = (tau * j) / 5
    for (const [k, r, y] of outline) {
      positions.push(cos(t + k) * r, y, sin(t + k) * r)
      colors.push(1.19, 0.72 + 0.35 * r, 0.66 + 0.42 * r)
    }
    for (let i = 1; i < n; i++) indices.push(0, n * j + i + 1, n * j + i)
  }
  const petals = panel(positions, indices)
  petals.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return petals
}

export const distantFlower = () => flower(speck)

export function maple(parent: T.Group, cherry = false) {
  const random = sequence(614)
  const leaf = cherry ? flower() : mapleLeaf()
  const tree = new Craft(parent, 'Mountain maple')
  branch(
    tree,
    [
      [-4.38, 0.22, 0.03],
      [-4.29, 1.05, 0.4],
      [-3.95, 1.84, 0.65],
      [-4.02, 2.82, 0.55],
      [-3.64, 3.5, 0.23],
      [-3.67, 4.51, 0.16],
      [-2.85, 5.47, -0.05],
      [-1.7, 5.86, 0.2],
    ],
    0.482,
    0.094,
  )
  for (let i = 0; i < 10; i++) {
    const t = (tau * i) / 10
    branch(
      tree,
      [
        [-4.31, 1.2, 0.36],
        [-4.4 + 0.48 * cos(t), 0.68, 0.3 + 0.47 * sin(t)],
        [-4.36 + 1.29 * cos(t), 0.43, 0.3 + 1.18 * sin(t)],
      ],
      0.178,
      0.019,
    )
  }
  // Asymmetric pads give each major bough its own silhouette.
  const boughs: Point[][] = [
    [
      [-3.92, 2.36, 0.6],
      [-4.7, 3.05, 0.99],
      [-5.13, 3.13, 1.51],
      [-5.66, 3.55, 1.91],
    ],
    [
      [-4.02, 2.69, 0.46],
      [-4.58, 3.21, -0.5],
      [-4.72, 4, -1.55],
      [-5.05, 4.46, -1.84],
    ],
    [
      [-3.81, 3.49, 0.2],
      [-4.16, 4.2, 0.5],
      [-5.26, 4.44, 0.26],
      [-6.05, 4.68, -0.21],
    ],
    [
      [-3.77, 3.57, 0.2],
      [-3.18, 4.19, 1.05],
      [-2.9, 4.6, 2.04],
      [-2.12, 4.85, 2.46],
    ],
    [
      [-3.64, 4.18, 0.19],
      [-3.09, 4.59, -0.96],
      [-2.29, 4.71, -1.68],
      [-1.65, 5.05, -2.29],
    ],
    [
      [-3.54, 4.64, 0.2],
      [-4.59, 5.27, 0.97],
      [-5.17, 5.31, 0.93],
      [-5.62, 5.81, 1.62],
    ],
    [
      [-3.51, 4.57, 0.21],
      [-3.86, 5.33, -0.45],
      [-3.59, 5.94, -0.86],
      [-3.23, 6.42, -0.72],
    ],
    [
      [-3.15, 5.15, 0.05],
      [-2.69, 5.48, 1.04],
      [-2.2, 5.97, 1.31],
      [-1.35, 6.2, 1.27],
    ],
    [
      [-2.72, 5.53, 0.18],
      [-1.69, 5.42, 0.49],
      [-0.57, 5.45, 0.75],
      [0.64, 5.94, 1.02],
    ],
    [
      [-2.03, 5.81, 0.24],
      [-1.31, 6.09, 0.19],
      [-1, 6.38, -0.05],
      [-0.42, 6.49, -0.23],
    ],
  ]
  const crown = new Craft(tree.root, 'Autumn canopy')
  const tints = cherry
    ? [0xea8b93, 0xffadb6, 0xffcfbb, 0xcf536d, 0xff9da8]
    : [0x972313, 0xeb490e, 0xf2941b, 0xbf3109, 0xef580e, 0xe8811c, 0xc22810]
  for (const pts of boughs) {
    branch(tree, pts, 0.192, 0.029)
    for (let j = 0; j < 18; j++) {
      const start = v(...pts[j % 3 === 0 ? 1 : 2]!)
      const tip = v(...pts[3]!)
        .lerp(start, random() * 0.59)
        .add(v((random() - 0.5) * 2.35, 0.15 + random() * 0.52, (random() - 0.5) * 1.99))
      const cross = start
        .clone()
        .lerp(tip, 0.59)
        .add(v(0.15, -0.083, random() * 0.24))
      branch(tree, [start.toArray(), cross.toArray(), tip.toArray()], 0.042, 0.005)
      const tint = new T.Color(tints[Math.floor(random() * tints.length)]!)
      for (let i = 0; i < 89; i++) {
        const theta = random() * tau,
          r = random() ** 0.5
        const dy = random() * 0.52 - 0.29 * r * r - 0.12
        const pos = tip.clone().add(v(cos(theta) * r * 0.83, dy, sin(theta) * r * 0.763))
        const shade = tint
          .clone()
          .lerp(
            new T.Color(
              cherry ? (random() < 0.45 ? 0xffb6c7 : 0xffeed7) : random() < 0.45 ? 0xffb627 : 0xc81309,
            ),
            random() * 0.56,
          )
          .multiplyScalar(0.66 + dy * 1.01 + random() * 0.38)
        const size = cherry ? 0.042 + random() * 0.062 : 0.045 + random() * 0.058
        crown.part(leaf, pos.toArray(), [size, size, size], shade, cherry ? mat.blossom : mat.canopy, [
          random() * 2 - 0.7,
          theta,
          random() * 1.9 - 0.94,
        ])
      }
    }
  }
  // Fine veins of dark bark sit in the deep furrows of the old trunk.
  for (let i = 0; i < 19; i++) {
    const angle = (tau * i) / 19
    const profile: Point[] = []
    const path = new T.CatmullRomCurve3([
      v(-4.38, 0.22, 0.03),
      v(-4.29, 1.05, 0.4),
      v(-3.95, 1.84, 0.65),
      v(-4.02, 2.82, 0.55),
      v(-3.64, 3.5, 0.23),
      v(-3.67, 4.51, 0.16),
    ])
    for (let k = 0; k <= 24; k++) {
      const center = path.getPointAt(k / 24),
        r = 0.44 - (0.21 * k) / 24
      profile.push([
        center.x + r * cos(angle + 0.09 * k),
        center.y,
        center.z + r * sin(angle + 0.09 * k),
      ])
    }
    tree.line(profile, 0.015 + random() * 0.023, i % 3 === 0 ? 0x744630 : 0x342019, mat.bark, 32)
  }
  tree.build()
  crown.build()
  return action(tree.root, 'maple', 'Shake maple branches')
}

export function garden(parent: T.Group, home = false) {
  const rand = sequence(249),
    island = new Craft(parent, 'Moss garden')
  const palette = [0x4f6056, 0x3f4849, 0x676159, 0x51514b, 0x3f4c50]
  const greens = [0x687d28, 0x8e9e31, 0x344c20, 0x61741d, 0x42582a]
  const choose = (colors: number[]) => colors[Math.floor(rand() * colors.length)]!
  const blade = panel(
    [0, 0, 0, 0.13, 0.53, 0.12, 0.03, 0.97, 0.45, -0.13, 0.59, 0.11, 0, 0.58, 0.077],
    [0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0],
  )
  function growth(x: number, y: number, z: number, size: number) {
    for (let k = 0; k < 11; k++) {
      const t = rand() * tau,
        s = size * (0.4 + rand() * 0.93)
      island.part(
        blade,
        [x + cos(t) * 0.04, y, z + sin(t) * 0.04],
        [s * 0.39, s * 0.722, s * 0.821],
        choose(greens),
        mat.leaf,
        [rand() * 0.88, t, rand() - 0.5],
      )
    }
  }
  function rock(x: number, y: number, z: number, rx: number, ry: number, rz: number) {
    const g = new T.DodecahedronGeometry(1, 1)
    const pos = g.getAttribute('position')
    const colors = []
    for (let k = 0; k < pos.count; k++) {
      const a = v().fromBufferAttribute(pos, k)
      const d = 1 + 0.126 * sin(a.x * 7 + x * 5) * cos(a.z * 6 + a.y * 4) + 0.071 * sin(a.y * 6 + z)
      pos.setXYZ(k, a.x * d, a.y * d, a.z * d)
      const tint = new T.Color(a.y > 0.54 + 0.15 * sin(9 * a.x + z) ? choose(greens) : choose(palette))
      tint.multiplyScalar(0.83 + a.y * 0.4)
      colors.push(tint.r, tint.g, tint.b)
    }
    smooth(g)
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    island.part(g, [x, y, z], [rx, ry, rz], 0xffffff, mat.stone, [rand() * 0.5 - 0.25, rand() * tau, 0])
  }
  // Carve a channel under the paddles so they meet the lake at the bottom of the turn.
  const bank = new T.SphereGeometry(1, 40, 24)
  const positions = bank.getAttribute('position')
  if (!home) {
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i),
        z = positions.getZ(i) * 3.62 - 0.26
      if (x > 0.7 && Math.abs(z + 0.63) < 1.69) positions.setX(i, 0.7)
    }
    smooth(bank)
  }
  island.part(bank, [-0.32, -0.19, -0.26], [5.35, 0.79, 3.62], 0x414630, mat.stone)
  for (let i = 0; i < 75; i++) {
    const t = (i * tau) / 75
    const x = -0.32 + 4.59 * cos(t),
      z = -0.33 + 2.74 * sin(t)
    if ((z > 1.73 && x > -4.05) || (x > 3.43 && z > -2.17 && z < 0.87)) continue
    const r = 0.48 + rand() * 0.52
    rock(x, 0.08, z, r, 0.37 + rand() * 0.64, r * 0.94)
    for (let k = 0; k < 4; k++) {
      const px = x + cos(t) * r * (0.67 + rand() * 0.36),
        pz = z + sin(t) * r * (0.67 + rand() * 0.36)
      const s = 0.086 + rand() * 0.29
      rock(px, 0.012, pz, s, s * 0.76, s)
      growth(px, s * 0.4, pz, rand() * 0.46 + 0.14)
    }
    growth(x, 0.7, z, 0.53)
  }
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 18; j++) {
      const x = sign * (3.47 + rand() * (sign === 1 && !home ? 0.99 : 1.81))
      const r = 0.18 + rand() * 0.43
      rock(x, 0.567, 1.48, r, r, r)
      for (let k = 0; k < 3; k++)
        growth(x + rand() * 0.22, 0.63 + rand() * 0.37, 1.84, 0.21 + rand() * 0.57)
    }
  }
  for (let i = 0; i < 170; i++) {
    const x = rand() * 9.73 - 5.23,
      z = rand() * 4.32 - 2.53
    if ((Math.abs(x) < 3.55 && z > -1.86) || (x > 3.5 && z > -2.1 && z < 0.8)) continue
    growth(x, 0.47, z, 0.3 + rand() * 0.59)
    if (i % 2)
      for (let j = 0; j < 4; j++) {
        const y = 0.69 + rand() * 0.45
        const px = x + rand() * 0.31
        island.rod([x, 0.35, z], [px, y, z], 0.009, 0x61833a, mat.paint, 0.004, 4)
        island.ball([px, y, z], [0.043, 0.03, 0.04], j === 0 ? 0xffb029 : 0xffe7ae, mat.leaf)
      }
  }
  if (home) return island.build()
  const leaf = mapleLeaf()
  for (let i = 0; i < 170; i++) {
    const x = rand() ** 1.7 * 10.5 - 5.25,
      size = 0.031 + rand() * 0.053
    island.part(
      leaf,
      [x, 0.478, 1.9 + rand() * 1.64],
      [size, 0.023, size],
      choose([0xe98119, 0xffb026, 0xb33610]),
      mat.leaf,
      [0, rand() * tau, 0.12],
    )
  }
  return island.build()
}
