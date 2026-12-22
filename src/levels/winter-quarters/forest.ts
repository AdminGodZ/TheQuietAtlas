import * as T from 'three'
import { smooth } from '../../world/normals'
import {
  Craft,
  action,
  panel,
  sequence,
  tau,
  cos,
  sin,
  v,
  PI,
  type Point,
  mat,
} from '../../world/craft'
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
  smooth(g)
  c.part(g, [0, 0, 0], scale, color, material)
}

// A branch is a bowed beam with staggered sprays. The snow surface drapes
// over the sprays and curls under at the margins of each projecting finger.
function spray(seed: number) {
  const random = sequence(seed),
    group = new T.Group()
  const b = new Craft(group, 'Fir bough')
  const bow = (z: number) => -0.292 * z + 0.204 * z ** 5 - 0.069 * sin(z * PI)
  const width = (u: number) => 0.212 * (0.57 + 0.681 * sin(u * 2.861)) * (1 - u ** 4)
  const points: number[] = [],
    triangles: number[] = [],
    tone: number[] = []
  // A closed quilt tapers at the tip. Its lobes follow the staggered sprays
  // below and tuck back into the needles instead of ending in a flat edge.
  const rows = 18,
    cols = 10
  for (let j = 0; j <= rows; j++) {
    const u = j / rows
    const lift = 0.128 - 0.011 * cos(seed + u * 14) - 0.031 * sin(22 * u + 0.09 * seed)
    const broad = width(u) * (0.736 + 0.193 * sin(7.45 * u + seed) + 0.046 * sin(u * 9.3))
    const drop = 0.83 + 0.13 * cos(seed * 0.11 + 18.1 * u)
    for (let k = 0; k < cols; k++) {
      const a = (2 * PI * k) / cols
      const crest = cos(a)
      const shoulder = sin(a)
      const lobe =
        0.112 * sin(27.1 * u + 3.13 * shoulder + seed) + 0.061 * cos(38 * u + 2.71 * shoulder)
      const radius = broad * (1 + lobe)
      const x = shoulder * (radius + 0.007) + 0.022 * sin(seed + 6.46 * u)
      const y =
        bow(u) +
        0.047 * drop +
        (((0.079 * lift) / 0.143) * crest -
          0.057 * shoulder * shoulder * drop +
          0.016 * sin(12 * u + a) +
          0.014 * random()) *
          (1 - 0.953 * u ** 5)
      points.push(x, y, u + 0.019 * cos(a + seed + 18 * u))
      const l = 0.619 + 0.36 * crest + 0.087 * random()
      tone.push(l, l, l)
      if (j) {
        const s = (j - 1) * cols + k,
          t = (j - 1) * cols + ((k + 1) % cols)
        triangles.push(s, s + cols, t, t, s + cols, t + cols)
      }
    }
  }
  for (let i = 1; i < cols - 1; i++) {
    const k = rows * cols
    triangles.push(0, i, i + 1, k, k + i + 1, k + i)
  }
  const drift = panel(points, triangles)
  drift.setAttribute('color', new T.Float32BufferAttribute(tone, 3))
  b.part(drift, [0, 0, 0], scale, seed % 2 ? 0xd1e4f4 : 0xedf5fe, snow)
  const outline: Point[] = [
    [0, 0.026, 0],
    [0, bow(0.45), 0.45],
    [0, bow(0.8), 0.8],
    [0, bow(0.98), 0.98],
  ]
  limb(b, outline, 0.039, 0.006, 0x503822, wood)
  const leaf: number[] = [],
    tri: number[] = [],
    shades: number[] = []
  function spine(pt: T.Vector3, to: T.Vector3, tint: number, w: number) {
    const n = leaf.length / 3
    const b = Math.atan2(to.x - pt.x, to.z - pt.z)
    const dx = cos(b) * w,
      dz = -sin(b) * w
    leaf.push(pt.x - dx, pt.y, pt.z - dz, pt.x + dx, pt.y, pt.z + dz, to.x, to.y, to.z)
    tri.push(n, n + 2, n + 1)
    const c = new T.Color(tint)
    shades.push(
      c.r * 0.441,
      c.g * 0.477,
      c.b * 0.463,
      c.r,
      c.g,
      c.b,
      c.r * 1.34,
      c.g * 1.45,
      c.b * 1.46,
    )
  }
  for (let j = 0; j < 15; j++)
    for (const s of [-1, 1]) {
      const u = 0.017 + j * 0.064
      const d = (0.89 + 0.407 * random()) * width(u)
      const a = v(0, bow(u), u)
      const q = v(d * s, bow(u) - random() * 0.069, u + 0.115)
      spine(a, q, 0x614230, 0.021)
      for (let i = 0; i < 13; i++) {
        const pt = a.clone().lerp(q, i / 12)
        const t = pt
          .clone()
          .add(v((0.053 + 0.077 * random()) * s, 0.128 * random() - 0.117, 0.042 + random() * 0.071))
        const frost = i > 8 && random() > 0.732
        spine(pt, t, frost ? 0xaeccd8 : randColor(needles, random), frost ? 0.012 : 0.008)
      }
    }
  const branch = panel(leaf, tri)
  branch.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  b.part(branch, [0, 0, 0], scale, 0xffffff, feather)
  if (random() > 0.294)
    for (let i = 0; i < 3; i++) {
      const z = 0.413 + random() * 0.397
      const x = (random() - 0.5) * width(z) * 1.168
      icicle(b, [x, bow(z) + 0.014, z], 0.035 + 0.231 * random() ** 2, 0.009 + 0.012 * random())
    }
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
    const slant = (r() - 0.5) * 1.162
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
        let l = width * (0.579 + 0.587 * r()) * (1 - 0.746 * u)
        temp.position.set(
          x + slant * t ** 1.69,
          y + h * (t + (r() - 0.5) * 0.044),
          z + 0.113 * sin(2 * PI * t),
        )
        const { x: px, y: py, z: pz } = temp.position
        const clear = 4.421 * Math.sqrt(Math.max(0, 1 - ((py - 4.38) / 4.744) ** 2))
        // Trim branches to leave space for the curved shell and the exhaust,
        // even at the outside of a gust. Don't move a branch off its trunk.
        while (l > 0.12) {
          const tx = px + l * sin(angle),
            tz = pz + l * cos(angle)
          const vent = Math.hypot(tx + 4.748, tz + 4.914, py - 4.241)
          if (
            Math.hypot(tx + 1.76, tz + 1.751) > clear + l * 0.456 &&
            vent > 1.614 + 0.462 * l &&
            (px < 6 || py > 4.807 || tz < -4.266 || tz > -0.867 || tx > 9.072 + l * 0.391)
          )
            break
          l *= 0.77
        }
        temp.rotation.set(0.047 - 0.87 * u ** 6 - 0.227 * r(), angle, r() * 0.36 - 0.18, 'YXZ')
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
        [0.045 + t * 0.116, 0.104, 0.051 + t * 0.156],
      )
    }
  }
  fir(-7.631, -2.728, 8.821, 2.27)
  fir(-6.779, -5.385, 9.94, 2.332, 0.22)
  fir(-8.153, 0.331, 5.107, 1.237)
  fir(-4.62, -6.575, 5.613, 1.427)
  fir(-0.064, -6.909, 1.864, 0.78)
  fir(0.138, -7.064, 2.338, 0.711)
  fir(8.479, -5.622, 6.879, 1.688, 0.214)
  fir(9.372, -2.514, 3.711, 0.868)
  fir(7.683, -6.448, 4.289, 1.074)
  fir(-8.721, -3.976, 4.53, 1.256)
  fir(-9.248, 3.973, 3.011, 0.849)
  fir(9.434, 2.778, 2.871, 1.009)
  const cluster = new T.Group()
  cluster.name = 'Snowy fir branches'
  root.add(cluster)
  const boughs: { object: T.InstancedMesh; poses: T.Matrix4[] }[] = []
  for (const [id, batch] of parts.entries()) {
    const poses = matrices[id]!
    let carrier: T.InstancedMesh | undefined
    for (const item of batch) {
      const mesh = new T.InstancedMesh(item.geometry, item.material, poses.length)
      mesh.castShadow = mesh.receiveShadow = true
      mesh.userData.catchesWeather = item.material === snow
      mesh.raycast = () => {}
      if (!carrier) {
        carrier = mesh
        carrier.instanceMatrix.setUsage(T.DynamicDrawUsage)
        for (const [i, m] of poses.entries()) mesh.setMatrixAt(i, m)
        boughs.push({ object: mesh, poses })
      } else mesh.instanceMatrix = carrier.instanceMatrix
      cluster.add(mesh)
    }
  }
  // Storm-broken mountain birch. Long forks divide into fine dark twigs.
  // Upper branches carry narrow strips of snow and frozen drips.
  function birches(x: number, z: number, H: number, angle: number, thickness: number) {
    const base = height(x, z)
    const azimuth = 5.827 * r()
    const stem = (t: number) =>
      v(x + t * angle + 0.147 * sin(4.618 * t + azimuth), base + H * t, z + 0.153 * cos(4 * t))
    const bark = 0x837971
    const rad = (t: number) => thickness * (1 - 0.71 * t)
    const clear = (p: T.Vector3) =>
      !(p.x > 6.1 && p.x < 7.792 && p.z > -3.156 && p.z < -2.137 && p.y > 3.77 && p.y < 5.115) &&
      Math.hypot((p.x + 1.76) / 4.32, (p.y - 4.38) / 4.45, (p.z + 1.751) / 4.078) > 1.031
    limb(
      trees,
      [-0.037, 0.106, 0.24, 0.434, 0.59, 0.71, 0.89, 1].map((t) => stem(t).toArray()),
      thickness,
      rad(1),
      bark,
    )
    const crown = stem(1)
    trees.rod(stem(0.985).toArray(), crown.toArray(), rad(0.987), 0x584333, wood, rad(1))
    cap(trees, crown.toArray(), [rad(1) * 1.51, 0.063, rad(1) * 1.42])
    for (let i = 0; i < 72; i++) {
      const u = 0.087 + 0.888 * r(),
        p = stem(u),
        a = r() * tau,
        w = rad(u)
      const q = p.clone().add(v(w * cos(a), 0, w * sin(a)))
      const len = 0.173 + 0.846 * r(),
        other = p.clone().add(v(w * cos(a + len), w * 0.119, w * sin(a + len)))
      trees.rod(q.toArray(), other.toArray(), 0.023 * r() + 0.006, 0x392b29, mat.paint, 0.008, 4)
      if (i % 6 === 0) {
        const s = 0.045 + 0.176 * r()
        trees.rod(q.toArray(), [q.x - 0.062, q.y + s, q.z + 0.024], 0.024, 0x3c2f28, wood, 0.018, 5)
      }
    }
    function fork(from: T.Vector3, rot: number, len: number, w: number, level: number) {
      const reach = len * (0.691 + 0.413 * r())
      const dir = v(Math.cos(rot), 0.329 + 0.641 * r(), Math.sin(rot))
      const to = from.clone().addScaledVector(dir, reach)
      if (!clear(to)) return
      const middle = from.clone().lerp(to, 0.531)
      middle.y -= 0.176 * len
      middle.x += 0.106 * len * sin(rot * 9.54)
      if (!clear(middle)) return
      if (level > 1) {
        limb(trees, [from.toArray(), middle.toArray(), to.toArray()], w, w * 0.442, bark)
        if (r() > 0.237) {
          const samples = [from.clone().lerp(middle, 0.303), middle, middle.clone().lerp(to, 0.58)]
          samples.forEach((s) => (s.y += w * 0.697))
          const radius = w * (0.688 + 0.739 * r())
          trees.line(
            samples.map((p) => p.toArray()),
            radius,
            0xc2dfea,
            snow,
            6,
          )
          if (level > 2 && r() > 0.266) {
            for (let i = 0; i < 3; i++) {
              const here = middle.clone().lerp(to, 0.32 * r())
              icicle(trees, here.toArray(), len * (0.139 + 0.177 * r()), 0.017 + 0.019 * r())
            }
          }
        }
      } else {
        trees.rod(from.toArray(), middle.toArray(), w, bark, birch, w * 0.762, 4)
        trees.rod(middle.toArray(), to.toArray(), w * 0.734, bark, birch, 0.0037, 4)
        if (r() > 0.498)
          trees.rod(
            middle.toArray(),
            to
              .clone()
              .add(v(0.14 * sin(rot), 0.124, 0.14 * cos(rot)))
              .toArray(),
            w * 0.67,
            0xb4b8bf,
            birch,
            0.003,
            4,
          )
      }
      if (level > 0) {
        fork(to, rot + 0.731 * r() - 0.311, len * 0.633, w * 0.654, level - 1)
        fork(
          middle.clone().lerp(to, 0.41),
          rot + 1.051 + 1.039 * r(),
          len * 0.649,
          w * 0.519,
          level - 1,
        )
        if (level === 2) fork(middle, rot - 1.158, len * 0.514, w * 0.458, level - 1)
      }
    }
    for (let i = 0; i < 13; i++) {
      const f = 0.207 + (0.784 * (i + r() * 0.72)) / 13
      fork(
        stem(f),
        i * 2.39 + azimuth,
        (1.162 + 0.777 * r()) * (1 - f * 0.478),
        0.087 - 0.046 * f,
        i % 3 === 0 ? 3 : 2,
      )
    }
    for (const s of [-1, 1]) {
      const u = 0.52 + r() * 0.21
      const a = stem(u),
        b = stem(u + 0.13).add(v(0.46 * s, 0.031, -0.177)),
        c = b.clone().add(v(0.489 * s, 0.719, 0.116))
      if (clear(c)) {
        limb(trees, [a.toArray(), b.toArray(), c.toArray()], rad(u) * 0.77, 0.043, 0x927867)
        fork(c, azimuth * s, 1.41, 0.048, 3)
      }
    }
  }
  birches(-7.814, 1.372, 7.189, -0.593, 0.272)
  birches(-6.646, -0.577, 6.032, 0.124, 0.176)
  birches(-8.681, -1.42, 8.291, 0.388, 0.208)
  birches(-5.15, -5.613, 8.785, -0.273, 0.173)
  birches(9.078, -3.478, 8.191, -0.217, 0.183)
  birches(8.947, 0.151, 5.145, 0.086, 0.129)
  birches(0.057, -6.437, 5.175, 0.211, 0.13)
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
    [-9.083, 2.332, 1.184],
    [-4.207, 2.289, 0.862],
    [0.461, 2.844, 0.931],
    [-0.254, 5.868, 0.831],
    [4.313, 4.928, 0.746],
    [8.897, 1.128, 1.355],
    [8.501, 5.446, 0.613],
    [-7.759, 6.241, 0.962],
    [-2.906, -6.511, 1.056],
    [-0.962, -6.841, 0.803],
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
      (x > 3.8 && z > -4.064 && z < 6.865 && x < 9.017) ||
      (x > 0.179 && x < 3.751 && z < -3.923) ||
      (x < 1.044 && x > -8.182 && z > 1.751 && z < 7.19)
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
    next = time + (wind > 0.028 ? 0.013 : 0.029)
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
