import * as T from 'three'
import { action, Craft, mat, v, tau, cos, sin, sequence, type Point } from '../../world/craft'
import { groundHeight } from '../../world/botany'
import { thrifty } from '../../world/detail'
import { branch, distantFlower, flower } from '../../world/garden'
import { blade, tuft } from '../../world/understory'
import { track } from './design'
const bloom = flower(),
  distantBloom = distantFlower()
const thorn = new T.IcosahedronGeometry(1)
const petals = [0xffd1d7, 0xe891a4, 0xffbac7, 0xffe4d9, 0xffb6be, 0xffd0cb]
const green = [0x8fa540, 0x73923f, 0x668322, 0x466528, 0x5a762c, 0x9ca72c, 0x69812a]
type Branch = Point[]
const trunk: Branch = [
  [0, -0.3, 0],
  [-0.24, 0.48, 0.18],
  [0.15, 1.3, 0.54],
  [0.37, 2.48, 0.33],
  [0.16, 3.28, 0.09],
  [0.62, 4.21, 0.17],
  [1.4, 5.1, -0.12],
  [2.05, 5.53, -0.22],
  [2.65, 6.1, -0.34],
]
const boughs: Branch[] = [
  [
    [0.34, 2.24, 0.32],
    [-0.27, 2.99, 0.63],
    [-1.37, 3.43, 1.24],
    [-2.53, 4.25, 1.1],
  ],
  [
    [0.19, 3.32, 0.09],
    [0.06, 3.98, -0.66],
    [-0.76, 4.12, -1.56],
    [-1.96, 4.51, -2.01],
  ],
  [
    [0.32, 3.72, 0.09],
    [1.35, 4.51, -0.76],
    [2.83, 4.53, -1.66],
    [4.37, 5.27, -2.25],
  ],
  [
    [0.29, 3.91, 0.087],
    [-0.41, 4.84, 0.48],
    [-1.12, 4.85, 0.99],
    [-1.57, 5.38, 1.48],
  ],
  [
    [1.14, 4.83, 0.039],
    [1.03, 5.34, 1.26],
    [1.76, 5.83, 1.97],
    [2.29, 6.18, 2.73],
  ],
  [
    [1.35, 5.08, -0.092],
    [0.69, 5.73, -0.94],
    [0.37, 6.36, -1.35],
    [0.12, 6.79, -1.16],
  ],
  [
    [1.81, 5.4, -0.16],
    [2.52, 5.52, 0.48],
    [3.33, 5.64, 0.67],
    [4.13, 6.22, 1.45],
  ],
  [
    [2.43, 5.92, -0.31],
    [2.92, 6.7, -0.25],
    [3.72, 6.79, 0.05],
    [4.19, 7.11, 0.36],
  ],
  [
    [1, 4.75, 0.04],
    [1.43, 5.91, 0.51],
    [1.06, 6.4, 0.97],
    [0.76, 7.15, 1.41],
  ],
  [
    [2.11, 5.59, -0.24],
    [3.21, 5.16, -0.87],
    [4.76, 5.28, -0.65],
    [5.66, 5.97, -0.33],
  ],
  [
    [0.24, 2.98, 0.18],
    [-0.4, 4.24, -0.16],
    [-1.62, 4.51, -0.42],
    [-2.27, 5.21, -0.15],
  ],
  [
    [2.21, 5.67, -0.26],
    [2.85, 6.26, -1.26],
    [2.64, 6.75, -2.17],
    [2.78, 7.09, -2.57],
  ],
]
function cherry(parent: T.Group, base: Point, scale: number, yaw: number, seed: number) {
  const rng = sequence(seed)
  const wood = new Craft(parent, 'Flowering cherry', base)
  wood.root.rotation.y = yaw
  wood.root.scale.setScalar(scale)
  branch(wood, trunk, 0.513, 0.076)
  for (let i = 0; i < 9; i++) {
    const t = (tau * i) / 9
    branch(
      wood,
      [
        [-0.162, 0.875, 0.29],
        [0.487 * cos(t), 0.257, 0.565 * sin(t) + 0.22],
        [1.31 * cos(t), -0.111, 1.161 * sin(t)],
      ],
      0.218,
      0.012,
    )
  }
  const shoot = new Craft(wood.root, 'Leaf buds')
  const shade = new T.Color(),
    bone = new T.Color(0xffebe1)
  const clusterCount = seed === 920 ? 15 : seed === 705 ? 10 : 8
  const count = clusterCount * boughs.length * (seed === 920 ? 72 : 51)
  const petalsMesh = new T.InstancedMesh(bloom, mat.blossom, count)
  const tr = new T.Object3D()
  let slot = 0
  for (const [iB, original] of boughs.entries()) {
    if (seed === 320 && [2, 4, 6, 7, 9, 11].includes(iB)) continue
    if (seed === 705 && [0, 3, 10].includes(iB)) continue
    const pts = original.map((p) => [...p] as Point)
    if (seed === 320) {
      pts[2]![0] -= 0.83
      pts[3]![0] -= 1.376
      pts[3]![1] -= iB % 2 === 0 ? 1.21 : -0.384
    }
    if (seed === 920) {
      if (iB === 6 || iB === 4) pts[3]![1] += 1.053
      if (iB === 2) {
        pts[3]![1] -= 0.81
        pts[3]![0] += 1.139
      }
    }
    branch(wood, pts, 0.183, 0.018)
    for (let j = 0; j < clusterCount; j++) {
      const start = v(...pts[j % 5 === 0 ? 1 : 2]!)
      const node = start
        .clone()
        .lerp(v(...pts[3]!), 0.44 + 0.58 * rng())
        .add(v((rng() - 0.5) * 2.34, 0.14 + rng() * 0.86, (rng() - 0.5) * 2.56))
      if (seed === 920) node.z = Math.min(node.y < 5.83 ? 1.043 : 2.568, node.z)
      if (seed === 705 && node.z < 0.76) node.x = Math.max(1.476, node.x)
      const elbow = start
        .clone()
        .lerp(node, 0.69)
        .add(v(-0.087, -0.123, rng() * 0.24))
      branch(wood, [start.toArray(), elbow.toArray(), node.toArray()], 0.04, 0.005)
      const baseTone = petals[Math.floor(rng() * petals.length)]!
      const density = seed === 920 ? 72 : 51
      for (let i = 0; i < density; i++) {
        const a = rng() * tau,
          r = rng() ** 0.55
        const dy = rng() * 0.68 - 0.32 * r * r - 0.155
        const pos = node.clone().add(v(cos(a) * r * 0.948, dy, sin(a) * r * 0.816))
        // Clearance for the eaves and overhead wires, in tree-local space.
        if (seed === 705 && pos.z < 0.32 && pos.x < 1.17) pos.x = 1.17
        if (seed === 705 && pos.x > 6) pos.x -= 0.67 * (pos.x - 6)
        if (seed === 920 && pos.z > 1.79 && pos.y < 6.24) pos.z = 1.78
        const size = (0.045 + 0.067 * rng()) * (scale < 0.7 ? 1.28 : 1)
        tr.position.copy(pos)
        tr.rotation.set(rng() * 2.4 - 1.25, a, 1.89 * (rng() - 0.5))
        tr.scale.setScalar(size)
        tr.updateMatrix()
        shade
          .set(baseTone)
          .lerp(bone, rng() * 0.51)
          .multiplyScalar(0.57 + dy * 0.97 + 0.43 * rng())
        petalsMesh.setMatrixAt(slot, tr.matrix)
        petalsMesh.setColorAt(slot++, shade)
        if (i % 13 === 0) {
          shoot.part(leaf, pos.toArray(), [0.13, 0.24, 0.21], green[i % 7]!, mat.leaf, [
            0.19,
            a,
            0.23,
          ])
          shoot.rod(node.toArray(), pos.toArray(), 0.012, 0x53332a, mat.paint, 0.004, 4)
        }
        if (i % 6 === 0) shoot.part(thorn, pos.toArray(), [0.058, 0.043, 0.055], shade, mat.blossom)
      }
    }
  }
  petalsMesh.count = slot
  wood.build()
  petalsMesh.castShadow = petalsMesh.receiveShadow = true
  // Pick the smooth envelope of a bough instead of testing every petal individually.
  petalsMesh.raycast = () => {}
  shoot.root.add(thrifty(petalsMesh, distantBloom, 0.157, 13))
  shoot.build()
  const root = action(wood.root, 'tree', 'Cherry tree')
  return { root, branches: shoot.root, base, yaw }
}
const leaf = blade

export function orchard(root: T.Group) {
  const old = cherry(root, [-5.643, 2.87, -2.577], 0.918, -0.156, 920)
  const west = cherry(root, [-6.27, 1.058, 3.482], 0.64, -0.26, 320)
  const east = cherry(root, [8.567, 1.112, -4.591], 0.688, 1.35, 705)
  return {
    old,
    west,
    east,
    step(t: number, gust: number) {
      for (const [i, tree] of [old, west, east].entries()) {
        tree.root.rotation.z = (0.0026 + 0.017 * gust) * sin(t * (1.29 + i * 0.14) + i * 0.71)
        tree.branches.rotation.z = 0.003 * sin(t * 1.9 + i)
      }
    },
  }
}

function sow(
  c: Craft,
  r: () => number,
  x: number,
  y: number,
  z: number,
  size: number,
  count: number,
) {
  const color = new T.Color()
  for (let i = 0; i < count; i++) {
    const a = tau * r(),
      off = r() ** 0.46 * size * 0.307
    const length = (0.097 + 0.286 * r()) * size
    color.set(green[Math.floor(r() * green.length)]!).multiplyScalar(0.585 + r() * 0.713)
    const pos: Point = [x + sin(a) * off, y - 0.037, z + cos(a) * off]
    c.part(tuft, pos, [length * 0.77, length, length], color, mat.leaf, [r() * 0.624, a, r() - 0.5])
    if (i % 7 === 0)
      c.part(leaf, pos, [length * 0.355, length * 0.781, length], color, mat.leaf, [-r(), a, 0.37])
    if (i % 9 === 0 && r() < 0.4) {
      const tip: Point = [pos[0] + 0.073 * r(), y + length * 1.07, pos[2] + 0.053 * r()]
      c.rod(pos, tip, 0.006, 0x7c8530, mat.paint, 0.003, 4)
      c.part(thorn, tip, [0.031, 0.02, 0.034], i % 2 ? 0xffc825 : 0xfff7d9, mat.leaf)
    }
  }
}
function ivy(c: Craft, r: () => number, x: number, y: number, z: number, drop: number, angle = 0) {
  const wavelength = r() * 5,
    phase = r() * 6
  let from: Point = [x, y, z]
  for (let d = 0.079; d < drop; d += 0.079) {
    const sway = 0.12 * sin(d * (3 + wavelength) + phase) + 0.072 * sin(3 * d + phase)
    const at: Point = [x + sway * cos(angle), y - d, z - sway * sin(angle)]
    c.rod(from, at, 0.013, 0x40501e, mat.paint, 0.009, 4)
    for (const s of [-1, 1]) {
      const l = (0.084 + r() * 0.146) * (1 - (d / drop) * 0.51)
      c.part(leaf, at, [l * 0.76, l, l], green[Math.floor(7 * r())]!, mat.leaf, [
        0.46 + r() * 0.786,
        angle + s * (0.78 + r() * 0.821),
        s * 0.44,
      ])
    }
    from = at
  }
}

export function wildflowers(root: T.Group, roof: T.Group, officeRoof: T.Group) {
  const r = sequence(2994)
  const patch = new Craft(root, 'Fern banks', [0, 0, 0], true)
  const stone: T.Mesh[] = []
  root.traverse((o) => {
    if (o instanceof T.Mesh && o.material === mat.stone) stone.push(o)
  })
  const soil = groundHeight(stone, 11, 21)
  // Root individual tufts on exposed ledges and in the crevices of the viaduct.
  const a = v(),
    b = v(),
    c = v(),
    ab = v(),
    ac = v(),
    n = v(),
    p = v()
  root.updateMatrixWorld(true)
  root.traverse((o) => {
    if (!(o instanceof T.Mesh) || o.material !== mat.stone) return
    const g = o.geometry as T.BufferGeometry
    const idx = g.index!,
      pos = g.getAttribute('position')
    for (let i = 0; i < idx.count; i += 3) {
      a.fromBufferAttribute(pos, idx.getX(i)).applyMatrix4(o.matrixWorld)
      b.fromBufferAttribute(pos, idx.getX(i + 1)).applyMatrix4(o.matrixWorld)
      c.fromBufferAttribute(pos, idx.getX(i + 2)).applyMatrix4(o.matrixWorld)
      ab.subVectors(b, a)
      ac.subVectors(c, a)
      n.crossVectors(ab, ac)
      const area = n.length() * 0.5
      if (n.y < area * 0.59) continue
      const k = Math.floor(area * 10 + r())
      for (let j = 0; j < k; j++) {
        const u = Math.sqrt(r()),
          w = u * r()
        p.copy(a)
          .addScaledVector(ab, u - w)
          .addScaledVector(ac, w)
        const { x, y, z } = p
        if (Math.abs(x + 4.765) < 0.739 && z > 3.314) continue
        if (Math.abs(x + 0.29 + 0.165 * sin(1.77 * z)) < 1.03 && y < 2.13) continue
        if (y < 0.066 || y > 3.71 || (Math.abs(z - track.z) < 1.256 && y > 3.03)) continue
        if (x > 3.77 && x < 8.5 && z > 2.9 && z < 5.7) continue
        if (z > 1.518 && z < 2.5 && x < -0.96) continue
        if (x > 2.51 && z < -0.83 && y > 2.6) continue
        if (Math.abs(x - 5.74) < 2.317 && Math.abs(z + 3.163) < 2.12 && y > 2.386) continue
        // The banks consist of interlocked stones. Avoid growing complete
        // meadows on every buried layer where the same rocks overlap.
        if (soil(x, z) > y + 0.129 && !(Math.abs(x + 0.52) < 2.242 && Math.abs(z + 0.22) < 1.862))
          continue
        const d = Math.hypot(x + 0.32, z - 0.95)
        const s = 0.48 + 0.65 * r() + 0.079 * sin(4 * d)
        sow(patch, r, x, y, z, s, 12)
      }
    }
  })
  for (let i = 0; i < 280; i++) {
    const x = -7.4 + r() * 14.79,
      z = (r() > 0.5 ? 1 : -1) * (1.178 + 0.28 * r()) + track.z
    if (x > -0.4 && z > 1) continue
    sow(patch, r, x, 3.341, z, r() * 0.83 + 0.46, 11)
  }
  for (const s of [1, -1]) {
    for (let i = 0; i < 55; i++) {
      const x = -7.29 + r() * 14.42
      if (s > 0 && x > -0.3) continue
      ivy(patch, r, x, 3.32, track.z + s * 1.813, 0.27 + r() ** 1.4 * 1.26, s === 1 ? 0 : Math.PI)
    }
  }
  for (let j = 0; j < 93; j++) {
    const x = -6.49 + r() * 4.01,
      z = 2.52 + r() * 0.74
    sow(patch, r, x, 1.225, z, 0.68 + r() * 0.35, 14)
  }
  for (let i = 0; i < 65; i++) {
    const x = 0.01 + r() * 8.62
    if (x < 1.4 || (x > 2.574 && x < 5.54)) continue
    sow(patch, r, x, 3.687, 2.7, 0.33 + r() * 0.31, 11)
    if (i % 3 === 0) ivy(patch, r, x, 3.69, 2.843, 0.28 + r() * 0.96)
  }
  const garden = new Craft(roof, 'Living roof', [0, 0, 0], true)
  for (let j = 0; j < 429; j++) {
    const x = -3.754 + r() * 7.44,
      z = (r() - 0.5) * 2.11
    if (x > 1.74 && Math.abs(z) < 0.77) continue
    const high = x > -3.16 && x < 2.25 && Math.abs(z) < 0.45
    const y = high ? 3.423 : 3.191
    const s = (0.37 + r() * 0.66) * (x < -0.97 ? 1.42 : 1)
    garden.part(thorn, [x, y, z], [0.099, 0.058, 0.085], 0x707f27, mat.leaf)
    sow(garden, r, x, y, z, s, 14)
  }
  for (let j = 0; j < 49; j++) {
    const x = -3.433 + r() * 6.795
    if (x > 1.5 || x < -2.3) continue
    const s = r() > 0.5 ? 1 : -1
    ivy(garden, r, x, 3.15, 1.261 * s, 0.091 + r() ** 1.29 * 1.21, s > 0 ? 0 : Math.PI)
  }
  const office = new Craft(officeRoof, 'Mossy shingles', [0, 0, 0], true)
  for (const s of [-1, 1])
    for (let i = 0; i < 118; i++) {
      const x = (1.979 + r() * 0.312) * s,
        z = r() * 3.627 - 1.8,
        y = 3.557 - 0.631 * Math.abs(x) + 0.041 * x * x
      sow(office, r, x, y, z, 0.34 + 0.33 * r(), 12)
      if (i % 9 === 0) ivy(office, r, s * 2.41, y, z, 0.294 + r() * 0.677, (s * Math.PI) / 2)
    }
  for (const bed of [office, garden, patch])
    bed.build().traverse((o) => {
      o.raycast = () => {}
    })
  return patch.root
}
