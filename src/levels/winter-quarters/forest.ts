import * as T from 'three'
import { Craft, action, panel, sequence, tau, cos, sin, v, PI, type Point, mat } from '../../world/craft'
import { snow, white, wood, birch, feather, icicle, cap, randColor, clumps } from './atelier'
import { height, river } from './terrain'

const needles = [0x0e2928, 0x113935, 0x23554d, 0x203c37, 0x356051, 0x243836]
const berries = [0xb22f17, 0xc9381f, 0xff7844, 0xa23518]
const scale = [1, 1, 1] as Point
function limb(
  c: Craft,
  points: Point[],
  base: number,
  tip: number,
  color: number,
  material: T.Material = birch,
) {
  const path = new T.CatmullRomCurve3(points.map((point) => v(...point)))
  const count = points.length * 3,
    sides = base > 0.105 ? 9 : 5
  const g = new T.TubeGeometry(path, count, 1, sides)
  const p = g.getAttribute('position')
  for (let i = 0; i <= count; i++) {
    const t = i / count,
      center = path.getPointAt(t)
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j
      const radius =
        (tip + (base - tip) * (1 - t)) *
        (1 + 0.13 * sin(13 * t + (tau * j) / sides) + 0.08 * cos(j * 7.03 + 5 * t))
      const dir = v().fromBufferAttribute(p, k).sub(center)
      p.setXYZ(k, center.x + dir.x * radius, center.y + dir.y * radius, center.z + dir.z * radius)
    }
  }
  g.computeVertexNormals()
  c.part(g, [0, 0, 0], scale, color, material)
}

// A branch is a bowed beam with staggered sprays. The snow surface drapes
// over the sprays and curls under at the margins of each projecting finger.
function spray(seed: number) {
  const random = sequence(seed),
    group = new T.Group()
  const b = new Craft(group, 'Fir bough')
  const bow = (z: number) => -0.207 * z + 0.208 * z ** 5 - 0.069 * sin(z * PI)
  const width = (u: number) => 0.183 * (0.51 + 0.64 * sin(u * 2.861)) * (1 - u ** 4)
  const p: number[] = [],
    idx: number[] = []
  const high = (s: number, t: number) => bow(t) + 0.065 + 0.103 * (1 - t * t) - 0.122 * s * s
  for (let j = 0; j <= 23; j++) {
    const u = j / 23
    const r = width(u)
    for (let k = 0; k <= 8; k++) {
      const d = k / 4 - 1
      const x = d * r * (0.78 + 0.223 * cos(31 * u + (d > 0 ? 1 : 3)) + 0.086 * random())
      const y = high(d, u) + 0.024 * sin(u * 31 + d * 2) + 0.011 * random()
      p.push(x, y, u)
      const n = j * 9 + k
      if (k && j) idx.push(n - 10, n - 1, n, n - 10, n, n - 9)
    }
  }
  b.part(panel(p, idx), [0, 0, 0], scale, seed % 2 ? 0xc2d9e2 : 0xd5e8f0, snow)
  const outline: Point[] = [
    [0, 0.026, 0],
    [0, bow(0.45), 0.45],
    [0, bow(0.8), 0.8],
    [0, bow(0.98), 0.98],
  ]
  limb(b, outline, 0.039, 0.006, 0x503822, wood)
  const leaf: number[] = [],
    tri: number[] = []
  for (let j = 0; j < 13; j++) {
    for (const s of [-1, 1]) {
      const u = 0.04 + j * 0.069
      const d = (0.92 + 0.46 * random()) * width(u)
      const a = v(0, bow(u), u),
        q = v(d * s, bow(u) - random() * 0.087, u + 0.16)
      b.rod(a.toArray(), q.toArray(), 0.016, randColor(needles, random), mat.paint, 0.003, 4)
      for (let i = 0; i < 10; i++) {
        const z = a.clone().lerp(q, i * 0.103)
        const dx = 0.041 + 0.07 * random()
        const n = leaf.length / 3
        leaf.push(
          z.x - 0.017,
          z.y,
          z.z,
          z.x + 0.017,
          z.y,
          z.z,
          z.x + dx * s,
          z.y + random() * 0.175 - 0.056,
          z.z + 0.088,
        )
        tri.push(n, n + 1, n + 2)
      }
      if (j % 2 === 1) {
        const x = s * d * 0.69
        b.part(clumps[3]!, [x, high(0.756, u) + 0.001, u + 0.044], [0.093, 0.086, 0.143], white, snow)
      }
    }
  }
  b.part(panel(leaf, tri), [0, 0, 0], scale, randColor(needles, random), feather)
  if (random() > 0.21)
    for (let j = 0; j < 3; j++)
      icicle(
        b,
        [(random() - 0.5) * 0.118, bow(0.8), 0.74 + random() * 0.14],
        0.093 + random() * 0.248,
        0.015 + 0.015 * random(),
      )
  return b.build().children as T.Mesh<T.BufferGeometry, T.Material>[]
}

export function forest(root: T.Group) {
  const r = sequence(791)
  const trees = new Craft(root, 'Winter firs')
  const parts = [spray(17), spray(248), spray(59)]
  const matrices: T.Matrix4[][] = [[], [], []]
  const temp = new T.Object3D()
  const trunks: Point[] = []
  function fir(x: number, z: number, h: number, width: number, base = 0.192) {
    const y = height(x, z)
    const tint = randColor([0x47312a, 0x553d2b, 0x524437], r)
    const slant = (r() - 0.5) * 0.71
    const top = [x + slant, y + h, z] as Point
    trunks.push(top)
    limb(
      trees,
      [
        [x, y - 0.326, z],
        [x - 0.071, y + h * 0.36, z + 0.115],
        [x + 0.625 * slant, y + h * 0.71, z],
        top,
      ],
      h * 0.041,
      0.019,
      tint,
      wood,
    )
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8
      trees.rod(
        [x, y + 0.672, z],
        [x + 0.423 * cos(a), y - 0.139, z + 0.561 * sin(a)],
        0.099,
        tint,
        wood,
        0.046,
        5,
      )
    }
    const tiers = h > 7 ? 12 : h > 4 ? 9 : 6
    for (let j = 0; j < tiers; j++) {
      const u = j / tiers,
        t = base + (1 - base) * u
      const count = Math.round(5.61 - 1.35 * u + r() * 2.2)
      for (let i = 0; i < count; i++) {
        const angle = (tau * i) / count + j * 2.123 + r() * 0.33
        let l = width * (0.75 + 0.47 * r()) * (1 - 0.794 * u)
        temp.position.set(
          x + slant * t ** 1.69,
          y + h * (t + (r() - 0.5) * 0.044),
          z + 0.113 * sin(2 * PI * t),
        )
        const { x: px, y: py, z: pz } = temp.position
        const clear = 4.25 * Math.sqrt(Math.max(0, 1 - ((py - 4.38) / 4.39) ** 2))
        while (
          l > 0.13 &&
          Math.hypot(px + 1.76 + l * sin(angle), pz + 1.751 + l * cos(angle)) < clear + l * 0.27
        )
          l *= 0.74
        temp.rotation.set(-0.071 - 0.831 * u ** 6 + 0.124 * r(), angle, r() * 0.36 - 0.18, 'YXZ')
        temp.scale.set(l * 1.248, l * (0.83 + 0.251 * r()), l)
        temp.updateMatrix()
        matrices[(i + j) % 3]!.push(temp.matrix.clone())
      }
    }
    const count = h > 4 ? 9 : 6
    for (let i = 0; i < count; i++) {
      const t = i / count
      cap(
        trees,
        [x + slant + 0.031 * cos(i * 7), y + h - t * 0.611, z + 0.036 * sin(i * 4)],
        [0.091 + t * 0.149, 0.195, 0.111 + t * 0.19],
      )
    }
  }
  fir(-7.218, -2.298, 8.414, 2.108)
  fir(-5.847, -5.011, 9.12, 2.138, 0.22)
  fir(-8.153, 0.331, 5.107, 1.237)
  fir(-3.85, -6.268, 7.883, 1.726)
  fir(-0.534, -6.402, 6.39, 1.224)
  fir(1.186, -5.441, 4.946, 1.34)
  fir(7.456, -3.912, 6.625, 1.53, 0.265)
  fir(8.977, -1.927, 3.711, 0.934)
  fir(7.304, -5.734, 4.514, 1.22)
  fir(-8.211, -3.976, 4.31, 1.06)
  fir(-7.963, 4.107, 2.94, 0.881)
  fir(9.264, 2.618, 2.424, 0.723)
  const cluster = new T.Group()
  root.add(cluster)
  const boughs: { object: T.InstancedMesh; poses: T.Matrix4[] }[] = []
  for (const [id, batch] of parts.entries()) {
    const poses = matrices[id]!
    for (const item of batch) {
      const mesh = new T.InstancedMesh(item.geometry, item.material, poses.length)
      mesh.castShadow = mesh.receiveShadow = true
      mesh.raycast = () => {}
      for (const [i, m] of poses.entries()) mesh.setMatrixAt(i, m)
      cluster.add(mesh)
      boughs.push({ object: mesh, poses })
    }
  }
  function snag(x: number, z: number, H: number, angle: number, scale: number) {
    const y = height(x, z),
      k = H / 7.83
    const a = (u: number) =>
      [x + u * angle + 0.12 * sin(5 * u), y + H * u, z + 0.18 * cos(u * 5)] as Point
    limb(trees, [a(-0.031), a(0.18), a(0.41), a(0.689), a(0.839), a(1)], scale, scale * 0.47, 0xafa69c)
    cap(trees, a(1), [scale * 0.73, 0.134, scale * 0.792])
    for (let i = 0; i < 16; i++) {
      const u = 0.071 + 0.913 * r(),
        w = scale * (1 - 0.53 * u),
        [xx, yy, zz] = a(u)
      const dir = r() * tau,
        len = (0.41 + r() * 1.14) * k
      const end: Point = [xx + len * cos(dir), yy + 0.119 + r() * 0.423, zz + len * sin(dir)]
      const mid = v(xx, yy, zz).lerp(v(...end), 0.483)
      mid.y -= 0.094
      const d = mid.toArray()
      limb(trees, [[xx, yy, zz], d, end], w * 0.389, 0.019, 0x887f73)
      if (i % 3 !== 2)
        cap(trees, [mid.x, mid.y + 0.101, mid.z], [0.19 + r() * 0.086, 0.095 + r() * 0.078, 0.196])
      let prev = end
      for (let j = 0; j < 4; j++) {
        const len = 0.151 + 0.296 * r()
        const tip: Point = [
          prev[0] + len * cos(dir + 0.412),
          prev[1] + 0.049 + r() * 0.32,
          prev[2] + len * sin(dir + 0.412),
        ]
        trees.rod(prev, tip, 0.019 - j * 0.003, 0x86756b, birch, 0.009, 5)
        trees.rod(
          prev,
          [prev[0] + 0.237 * cos(dir - 1.21), prev[1] + 0.241, prev[2] + 0.278 * sin(dir - 1.21)],
          0.014,
          0xa5978e,
          birch,
          0.004,
          4,
        )
        prev = tip
      }
      const t = dir - 0.476
      trees.rod(
        [xx + 0.932 * w * cos(t), yy, zz + 0.932 * w * sin(t)],
        [xx + 0.891 * w * cos(t + 0.72), yy + 0.057, zz + 0.891 * w * sin(t + 0.72)],
        0.026,
        0x463b32,
        mat.paint,
      )
      if (i % 5 === 0) icicle(trees, [mid.x, mid.y - 0.05, mid.z], 0.233 + 0.31 * r(), 0.042)
    }
    for (let i = 0; i < 18; i++) {
      const u = 0.049 + r() * 0.871,
        w = scale * (1 - 0.522 * u)
      const [x1, y1, z1] = a(u)
      cap(trees, [x1 - 0.72 * w, y1, z1 - 0.5 * w], [w * 0.531, 0.327 * r() + 0.19, w * 0.69], 0xb6cede)
    }
  }
  snag(-7.572, 1.617, 7.67, -0.553, 0.298)
  snag(-6.49, -0.374, 6.794, 0.118, 0.243)
  snag(-8.61, -1.321, 8.18, 0.65, 0.282)
  snag(-5.31, -5.51, 9.629, -0.371, 0.19)
  snag(8.301, -2.448, 7.987, -0.373, 0.234)
  snag(8.816, 0.335, 5.579, 0.377, 0.178)
  snag(1.988, -4.365, 6.784, 0.301, 0.19)
  action(trees.build(), 'spruce', 'Snowy trees')
  // Static broad-phase envelopes keep the individual needles out of picking.
  const nullMaterial = new T.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    transparent: true,
  })
  const proxies = new Craft(root, 'Branches')
  for (const p of trunks) {
    const alt = height(p[0], p[2]),
      H = p[1] - alt
    proxies.rod(
      [p[0], alt + 0.18 * H, p[2]],
      [p[0], p[1], p[2]],
      H * 0.178,
      0xffffff,
      nullMaterial,
      0.056,
      8,
    )
  }
  action(proxies.build(), 'spruce', 'Fir tree')
  proxies.root.traverse((n) => (n.castShadow = n.receiveShadow = false))
  const scrub = new Craft(root, 'Winter scrub')
  function thorn(x: number, z: number, k: number, red: boolean) {
    const y = height(x, z) - 0.044
    const bark = red ? 0x974126 : 0x675243
    for (let j = 0; j < 7; j++) {
      const a = j * 2.43
      const p = v(x, y, z),
        q = v(x + k * 0.121 * cos(a), y + k * (0.21 + r() * 0.371), z + k * 0.133 * sin(a)),
        u = v(x + k * 0.42 * cos(a), y + k * (0.51 + r() * 0.61), z + k * 0.35 * sin(a))
      scrub.rod(p.toArray(), q.toArray(), k * 0.028, bark, birch, k * 0.018, 4)
      scrub.rod(q.toArray(), u.toArray(), k * 0.019, bark, birch, 0.007, 4)
      for (let i = 0; i < 5; i++) {
        const f = 0.22 + 0.78 * r(),
          branch = 2.161 * i
        const pt = q.clone().lerp(u, f),
          tip = pt
            .clone()
            .add(v(k * 0.176 * cos(branch), k * (0.12 + 0.193 * r()), k * 0.186 * sin(branch)))
        scrub.rod(pt.toArray(), tip.toArray(), k * 0.013, bark, birch, 0.004, 4)
        if (red && r() > 0.383) {
          for (let v = 0; v < 3; v++)
            scrub.part(
              clumps[3]!,
              [tip.x + 0.041 * cos(v * 2), tip.y + 0.022 * r(), tip.z + 0.033 * sin(v * 2)],
              [0.046, 0.043, 0.043],
              randColor(berries, r),
              mat.paint,
            )
        }
      }
    }
  }
  for (const [x, z, h] of [
    [-6.1, 1.393, 1.664],
    [-8.251, 2.466, 1.284],
    [-3.404, 1.871, 1.256],
    [0.181, 2.335, 1.318],
    [1.076, 4.937, 0.88],
    [3.979, 4.924, 0.768],
    [8.897, 1.128, 1.355],
    [8.501, 5.446, 0.613],
    [-5.43, 6.56, 0.83],
    [-2.906, -6.511, 1.056],
    [1.292, -5.666, 1.155],
    [6.241, -4.672, 1.087],
  ] as const)
    thorn(x, z, h, r() > 0.36)
  for (let j = 0; j < 200; j++) {
    const z = (r() - 0.5) * 14.369,
      x = (r() - 0.5) * 18.302
    if (
      Math.hypot(x + 1.76, z + 1.75) < 4.07 ||
      Math.abs(x - river(z)) < 1.6 ||
      height(x, z) < 0.55 ||
      (x > 3.8 && z > 1 && z < 5.22 && x < 8.704) ||
      (x < -0.458 && x > -6.91 && z > 2.26 && z < 6.31)
    )
      continue
    const y = height(x, z)
    for (let i = 0; i < 14; i++) {
      const a = i * 2.42,
        len = 0.125 + r() * 0.371
      const tip: Point = [x + len * cos(a) * 0.657, y + len, z + len * sin(a) * 0.642]
      scrub.rod([x, y - 0.033, z], tip, 0.014, i % 4 ? 0xa58c65 : 0xd9e4da, mat.paint, 0.003, 3)
      if (i % 5 === 0) scrub.part(clumps[3]!, tip, [0.026, 0.052, 0.031], white, snow)
    }
    if (j % 7 === 0) thorn(x, z, 0.467, false)
  }
  scrub.build().traverse((o) => (o.raycast = () => {}))
  const rot = new T.Matrix4(),
    matrix = new T.Matrix4()
  let next = 0
  return (time: number, wind: number) => {
    if (time < next && time > next - 0.154) return
    next = time + 0.052
    for (const batch of boughs) {
      for (let i = 0; i < batch.poses.length; i++) {
        const pose = batch.poses[i]!
        const f = pose.elements[12]! * 0.467 + pose.elements[13]!
        rot.makeRotationX((0.008 + 0.061 * wind) * sin(1.681 * time + f) * cos(0.367 * f))
        batch.object.setMatrixAt(i, matrix.multiplyMatrices(pose, rot))
      }
      batch.object.instanceMatrix.needsUpdate = true
    }
  }
}
