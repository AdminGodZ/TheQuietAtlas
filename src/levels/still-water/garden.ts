import * as T from 'three'
import { smooth } from '../../world/normals'
import { Craft, mat, sequence, cos, sin, tau, v, type Point } from '../../world/craft'
import { tuft, blade } from '../../world/understory'
import { SurfaceField } from '../../world/surface'
import { mapleLeaf, fallTints } from './maple'

const olive = [0x557527, 0x81952d, 0x9da638, 0x376525, 0x68882a, 0x607d1b, 0x98a542, 0x3f641f]
const shades = [0x786557, 0x584e43, 0x4b5447, 0x695951, 0x6e6455, 0x606958]
const bud = new T.IcosahedronGeometry(1)
const petals = new T.SphereGeometry(1, 6, 4)
function crag(seed: number, detail = 2) {
  const points = new T.IcosahedronGeometry(1, detail),
    pos = points.getAttribute('position')
  const tint = new T.Color(),
    colors = []
  for (let j = 0; j < pos.count; j++) {
    const x = pos.getX(j),
      y = pos.getY(j),
      z = pos.getZ(j)
    const rough =
      sin(x * 5.14 + seed) * cos(7 * y + 0.6 * seed) +
      0.381 * cos(z * 8 + x * 4.5) +
      0.378 * sin(11 * z + 7.61 * y)
    const s = 1 + rough * 0.193
    pos.setXYZ(j, x * s, y * (1 + 0.109 * rough) + 0.05 * x, z * s)
    tint
      .set(
        y > 0.481 + 0.31 * cos(2.1 * seed + x * 9 + 3 * z)
          ? olive[seed % olive.length]!
          : shades[seed % shades.length]!,
      )
      .multiplyScalar(0.676 + 0.256 * y + 0.139 * rough)
    colors.push(tint.r, tint.g, tint.b)
  }
  smooth(points)
  points.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return points
}
const rocks = Array.from({ length: 13 }, (_, i) => crag(i + 1))

const hummocks = Array.from({ length: 6 }, (_, i) => crag(i + 1, 1))
export function terrace(parent: T.Group, software = false) {
  const bank = new Craft(parent, 'Weathered basalt and peat')
  const r = sequence(3895)
  function stone(x: number, y: number, z: number, w: number, h: number, d: number) {
    bank.part(rocks[Math.floor(r() * rocks.length)]!, [x, y, z], [w, h, d], 0xffffff, mat.stone, [
      0.164 * r(),
      (r() - 0.5) * 0.78,
      -0.166 * r(),
    ])
  }
  // Two overlapping terraces stay below the cabin floor and leave a clear
  // cylindrical race for the entire sweep of the right-hand wheel.
  bank.ball([-0.385, -0.177, -0.394], [4.11, 0.481, 2.713], 0x726245, mat.stone)
  bank.part(
    new T.SphereGeometry(1, 40, 17),
    [-5.125, -0.062, -0.328],
    [1.977, 1.01, 2.913],
    0x637037,
    mat.stone,
  )
  bank.part(
    new T.SphereGeometry(1, 30, 12),
    [-0.871, -0.09, -2.334],
    [4.522, 0.52, 1.391],
    0x725b36,
    mat.stone,
  )
  for (let i = 0; i < 68; i++) {
    const t = (tau * i) / 68
    const x = -5.172 + cos(t) * 1.544,
      z = -0.224 + sin(t) * 2.535
    if (x > -4.285 && z > 1.173) continue
    const size = 0.322 + 0.628 * r()
    stone(x, 0.04 + 0.166 * r(), z, size * 0.793, size * 0.869, size)
    for (let j = 0; j < 5; j++) {
      const d = 0.084 + r() * 0.346
      stone(
        x + cos(t) * 0.756 + r() * 0.283,
        -0.015,
        z + sin(t) * 0.711 + 0.263 * r(),
        d,
        d * (0.357 + r() * 0.599),
        d * 0.92,
      )
    }
  }
  for (let j = 0; j < 43; j++) {
    const x = -4.097 + r() * 7.411,
      z = -2.171 - r() * 1.241
    const max = Math.abs(x) < 1.085 ? 0.385 : 0.679
    const size = 0.241 + r() * 0.418
    stone(x, 0.118, z, size, 0.191 + r() * (max - 0.191), size)
    stone(x, 0.041, z - 0.612, size * 0.729, size * 0.467, size * 0.619)
  }
  for (let j = 0; j < 37; j++) {
    const x = -5.318 + r() * 1.533,
      z = 0.656 + 1.076 * r()
    stone(x, 0.434, z, 0.195 + r() * 0.713, 0.318 + r() * 0.367, 0.364 + r() * 0.367)
  }
  for (const x of [-2.857, -1.812, 1.436, 2.863]) {
    stone(x, 0.288, 1.574, 0.241, 0.267, 0.127)
  }
  // A narrow bank catches the roots of the canes behind the mill.
  for (let j = 0; j < 32; j++) {
    const p = 1.124 + 2.637 * r()
    stone(
      p,
      0.042,
      -3.313 + 0.633 * (r() - 0.5),
      0.397 + r() * 0.308,
      0.309 + r() * 0.331,
      0.68 * r() + 0.336,
    )
  }
  // Taper the earthworks below the finished floor and cut the mill race.
  // No ground mesh may break the floor, deck or a moving paddle's envelope.
  const platform = bank.build()
  platform.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const p = o.geometry.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i),
        y = p.getY(i)
      const z = p.getZ(i)
      const gap = Math.max(Math.abs(z) - 1.91, Math.abs(x) - 3.679)
      const dock = Math.max(1.537 - z, z - 3.71, Math.abs(x) - 5.417)
      y = Math.min(y, 0.243 + 1.363 * Math.max(0, gap), 0.236 + 1.42 * Math.max(0, dock))
      if (z > -2.143 && z < 0.919 && x > 3.628) x = 3.626
      p.setXYZ(i, x, y, z)
    }
    smooth(o.geometry)
  })
  const contact = new SurfaceField()
  contact.bake(platform, [mat.stone])
  const h = new Craft(parent, 'Bracken, moss and knotgrass', [0, 0, 0], true)
  const pigment = () => olive[Math.floor(r() * olive.length)]!
  function fern(x: number, y: number, z: number, size: number) {
    for (let i = 0; i < 10; i++) {
      const theta = (tau * i) / 10 + 0.51 * r(),
        l = size * (0.39 + 0.71 * r())
      const d = 0.35 + 0.502 * r()
      const path = (t: number) =>
        v(x + sin(theta) * t * l * d, y + l * (1.756 * t - 1.373 * t * t), z + cos(theta) * t * l * d)
      let p = path(0)
      for (let j = 1; j <= 9; j++) {
        const t = j / 9,
          q = path(t)
        h.rod(p.toArray(), q.toArray(), 0.005, 0x95a82a, mat.paint, 0.0026, 3)
        const len = l * (0.061 + 0.239 * sin(t * 3.06))
        for (const s of [-1, 1])
          h.part(blade, q.toArray(), [0.491 * len, len, len], pigment(), mat.leaf, [
            1.41 * t - 0.898,
            theta + s * 1.12,
            s * 0.251,
          ])
        p = q
      }
    }
  }
  function meadow(x: number, y: number, z: number, k: number, num: number) {
    for (let i = 0; i < num; i++) {
      const a = r() * tau,
        d = r() * 0.14
      const len = (0.058 + 0.267 * r()) * k
      const spot: Point = [x + sin(a) * d, y - 0.037, z + cos(a) * d]
      h.part(tuft, spot, [len * 0.69, len, len], pigment(), mat.leaf, [r() * 0.616, a, 0.43 - r()])
      if (i % 4 === 0)
        h.part(blade, spot, [len * 0.39, len, len], pigment(), mat.leaf, [0.6 - r() * 1.764, a, 0.233])
      if (i % 17 === 0 && r() < 0.261) {
        const p: Point = [x + 0.091 * r(), y + len + 0.063, z + 0.09 * r()]
        h.rod(spot, p, 0.0041, 0x648037, mat.paint, 0.003, 3)
        h.part(bud, p, [0.02, 0.025, 0.02], 0xffc91a, mat.leaf)
        for (let j = 0; j < 5; j++) {
          const f = (j * tau) / 5
          h.part(
            petals,
            [p[0] + 0.025 * sin(f), p[1] - 0.004, p[2] + 0.023 * cos(f)],
            [0.016, 0.008, 0.021],
            i % 2 ? 0xf4de4d : 0xffefcd,
            mat.leaf,
            [0.27, f, 0.083],
          )
        }
      }
    }
  }
  for (let j = 0; j < (software ? 917 : 2426); j++) {
    const x = -7.981 + 12.192 * r(),
      z = -4.547 + 7.491 * r()
    if (x > -3.891 && z > -2.017) continue
    if (x > -5.631 && z > 1.291) continue
    const y = contact.sample(x, z)
    if (y < 0.071) continue
    const size = 0.344 + 0.674 * r()
    const q = 0.052 + r() * 0.179
    h.part(
      hummocks[Math.floor(r() * 4)]!,
      [x, y - 0.026, z],
      [q, q * 0.375, q * 0.821],
      0xbec959,
      mat.leaf,
    )
    meadow(x, y, z, size, 11)
    if (j % 23 === 0 && x < 3.08 && z < 1.091) fern(x, y, z, 0.412 + 0.46 * r())
    if (j % 6 === 0)
      h.part(mapleLeaf, [x, y + 0.029, z], [0.148, 0.088, 0.132], fallTints[j % 9]!, mat.leaf, [
        0,
        tau * r(),
        0.13,
      ])
  }
  for (const [x, z, k] of [
    [-5.427, 1.204, 0.931],
    [-5.256, 1.759, 0.813],
    [-6.63, 0.818, 0.751],
    [-5.87, 2.226, 0.632],
    [-4.169, 1.191, 0.446],
    [-4.094, -2.29, 0.846],
    [1.964, -3.126, 0.886],
  ] as const) {
    const y = contact.sample(x, z)
    if (y > 0.033) fern(x, y, z, k)
  }
  // Red and ochre litter, swept into seams in the planking.
  for (let i = 0; i < 306; i++) {
    const x = (r() - 0.5) * 10.39,
      z = 1.934 + r() * 1.645
    if ((x > 3.181 && z < 2.803) || (Math.abs(x) < 0.913 && z < 2.382)) continue
    const s = 0.052 + 0.095 * r()
    h.part(mapleLeaf, [x, 0.472 + 0.009 * r(), z], [s, 0.059, s], fallTints[i % 9]!, mat.leaf, [
      -0.105,
      tau * r(),
      0.067,
    ])
  }
  // Narrow tufts grow along the rear margin of the jetty, never in its tray.
  for (let j = 0; j < 148; j++) {
    const x = (r() - 0.5) * 9.756
    if (Math.abs(x) < 1.148 || x > 3.123) continue
    meadow(x, 0.463, 1.958, 0.26 + r() * 0.47, 12)
  }
  const terrace = h.build()
  terrace.traverse((o) => (o.raycast = () => {}))
  return { root: terrace, platform }
}

export function moss(parent: T.Object3D, center: Point, sx: number, sz: number, software = false) {
  const r = sequence(3929),
    bed = new Craft(parent, 'Moss bolster', center, true)
  for (let j = 0; j < (software ? 797 : 1746); j++) {
    const a = j * 2.399,
      d = Math.sqrt(r())
    const x = d * cos(a) * sx,
      z = d * sin(a) * sz
    const q = 0.048 + r() * 0.092
    const col = olive[Math.floor(olive.length * r())]!
    const y = -0.038 - 0.092 * d ** 5
    if (j % 3 === 0)
      bed.part(
        hummocks[j % 5]!,
        [x, y - 0.044, z],
        [q, 0.092 + q * 0.271, 0.813 * q],
        0xced647,
        mat.leaf,
      )
    if (d > 0.62) {
      const len = 0.038 + 0.047 * r()
      for (let k = 0; k < 4; k++)
        bed.part(blade, [x, y + 0.044, z], [len * 0.94, len, len], col, mat.leaf, [
          -r() * 1.3,
          a + k * 1.264,
          0.272,
        ])
      if (j % 33 === 0)
        bed.part(mapleLeaf, [x, y + 0.095, z], [0.14, 0.059, 0.148], fallTints[j % 9]!, mat.leaf, [
          0.16,
          a,
          0.14,
        ])
    }
  }
  const nest = bed.build()
  nest.traverse((o) => (o.raycast = () => {}))
  return nest
}
