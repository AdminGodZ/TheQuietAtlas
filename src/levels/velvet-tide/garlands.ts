import * as T from 'three'
import { Craft, action, mat, v, cos, sin, tau, sequence, panel } from '../../world/craft'
import type { WaveField } from '../../physics/waves'

const colors = [0xa92141, 0xf05452, 0xd13341, 0xe7946b, 0xcc2741, 0x952642, 0xff927d]
const greens = [0x3b6239, 0x315238, 0x79833d, 0x194136, 0x345331, 0x83833b]
const cream = [0xffe5a9, 0xffc97e, 0xf49858, 0xffeaa8]
const pick = (c: number[], r: () => number) => c[Math.floor(c.length * r())]!
const leaf = panel(
  [
    0, 0, 0, -0.31, 0.06, 0.311, -0.262, 0.06, 0.664, 0.017, 0.041, 1, 0.27, 0.019, 0.633, 0.287,
    0.023, 0.258, 0, 0.127, 0.411,
  ],
  [0, 1, 6, 1, 2, 6, 2, 3, 6, 3, 4, 6, 4, 5, 6, 5, 0, 6],
)
const petal = panel(
  [
    0, 0, 0, -0.459, 0.164, 0.464, -0.293, 0.337, 0.962, 0, 0.368, 0.856, 0.348, 0.388, 0.983, 0.421,
    0.148, 0.452, 0, 0.031, 0.566,
  ],
  [0, 1, 6, 1, 2, 6, 2, 3, 6, 3, 4, 6, 4, 5, 6, 5, 0, 6],
)
const bud = new T.IcosahedronGeometry(1, 0)
const pad = (() => {
  const pos = [0, 0, 0],
    fs: number[] = [],
    rgb = [0.37, 0.55, 0.33]
  for (let k = 0; k <= 23; k++) {
    const a = (k * tau) / 24
    const f = k === 23 || k === 0 ? 0.824 : 0.998
    pos.push(sin(a) * f, 0.03 * sin(5 * a) + 0.061, cos(a) * f)
    rgb.push(0.638, 0.754, 0.727)
    if (k) fs.push(0, k, k + 1)
  }
  const geo = panel(pos, fs)
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  return geo
})()

function bouquet(h: Craft, p: T.Vector3, size: number, r: () => number, palette = colors) {
  const color = pick(palette, r),
    turn = r() * tau
  for (let j = 0; j < 6; j++)
    h.part(petal, p.toArray(), [size, size, size], [color, color, 0xe17c54][j % 3]!, mat.blossom, [
      -0.441 + r() * 0.82,
      (j * tau) / 6 + turn,
      0.26 * cos(j),
    ])
  h.part(
    bud,
    p
      .clone()
      .add(v(0, 0.339 * size, 0))
      .toArray(),
    [0.311 * size, 0.416 * size, 0.311 * size],
    0xffcb66,
    mat.paint,
  )
}

export function garlands(root: T.Group) {
  const r = sequence(82354)
  const h = new Craft(root, 'Flower baskets')
  function vine(origin: T.Vector3, length: number, qs: number) {
    const x = r() * 0.44 - 0.224
    let previous = origin
    const seed = r() * tau
    for (let i = 1; i <= 8; i++) {
      const u = i / 8
      const a = origin
        .clone()
        .add(
          v(
            x * u + 0.052 * sin(11 * u + seed),
            0.153 * sin(3.14 * Math.sqrt(u)) - 0.983 * length * u * u,
            0.253 * (1 - Math.exp(-9 * u)) + sin(8 * u + seed) * 0.051,
          ),
        )
      h.rod(previous.toArray(), a.toArray(), 0.008, 0x3a552b, mat.leaf, 0.005, 4)
      for (let j = 0; j < 3; j++) {
        const k = (0.121 + 0.139 * r()) * (1 - 0.382 * u)
        const t = a.clone().lerp(previous, r())
        h.part(leaf, t.toArray(), [k, k, k], pick(greens, r), mat.leaf, [
          0.376 + 0.639 * r(),
          tau * r(),
          0.613 * r(),
        ])
      }
      if (r() < qs) bouquet(h, a, 0.062 + 0.067 * r(), r)
      previous = a
    }
  }
  for (const sign of [-1, 1]) {
    // The boxes follow the curve of the tower above its lower gallery.
    for (let j = 0; j < 29; j++) {
      const a = sign * (-0.694 + j * 0.081)
      const p = v(6.489 * sign + 1.046 * sin(a), 4.537, 1.486 + 1.047 * cos(a))
      vine(p, 0.306 + r() ** 2 * 0.958, 0.127)
    }
    for (let k = 0; k < 2; k++) {
      const x = sign * (5.132 + 0.312 * k)
      for (let j = 0; j < 5; j++) vine(v(x + 0.104 * j, 1.854, 3.619), 0.442 + 0.538 * r(), 0.134)
    }
  }
  for (let i = 0; i < 15; i++) {
    const x = 6.941 + r() * 1.827 - 0.914
    vine(v(x, 1.682, 6.704), 0.418 + r() * 0.381, 0.22)
  }
  for (const x of [-8.56, 7.662]) {
    const p = v(x, 1.46, x < 0 ? -1.266 : 1.531)
    h.rod(
      p.toArray(),
      p
        .clone()
        .add(v(0, 0.49, 0))
        .toArray(),
      0.244,
      0x985233,
      mat.wood,
      0.354,
      16,
    )
    h.ring(
      p
        .clone()
        .add(v(0, 0.463, 0))
        .toArray(),
      0.358,
      0.027,
      0xbd904d,
      mat.gold,
      [Math.PI / 2, 0, 0],
    )
    for (let j = 0; j < 20; j++) {
      const a = j * 2.3192
      const q = p.clone().add(v(0.297 * sin(a), 0.527 + r() * 0.193, 0.316 * cos(a)))
      h.rod(
        p
          .clone()
          .add(v(0, 0.328, 0))
          .toArray(),
        q.toArray(),
        0.023,
        0x224b27,
        mat.leaf,
        0.012,
        5,
      )
      vine(q, 0.237 + r() * 0.612, 0.11)
      bouquet(h, q, 0.108, r)
    }
  }
  const flowers = action(h.build(), 'canopy', 'Garlands')
  flowers.traverse((o) => (o.receiveShadow = true))
}

export function lilies(root: T.Group, water: WaveField) {
  const r = sequence(55852)
  const clumps: T.Group[] = []
  const occupied: T.Vector3[] = []
  for (const [x, z, d, n] of [
    [-9.849, 4.886, 1.427, 18],
    [-9.433, 7.21, 0.972, 8],
    [-1.621, 4.384, 0.778, 7],
    [1.721, 4.386, 0.514, 9],
    [10.651, 6.501, 0.954, 13],
    [9.968, -6.197, 1.23, 10],
    [7.585, -5.924, 0.982, 9],
    [-7.331, -5.477, 1.351, 11],
    [-5.167, 9.438, 0.589, 5],
  ] as const) {
    const g = new Craft(root, 'Lily raft', [x, 0, z])
    for (let j = 0; j < n; j++) {
      const t = tau * r(),
        f = d * Math.sqrt(r())
      const pt = v(f * sin(t), 0, f * cos(t))
      const global = pt.clone().add(g.root.position)
      if (
        occupied.some((p) => p.distanceTo(global) < 0.291) ||
        (global.z > 4.965 && global.x > -0.947 && global.x < 9.194) ||
        (global.x < -5.64 && global.x > -9.63 && global.z < 4.41 && global.z > 0)
      )
        continue
      occupied.push(global)
      const s = 0.121 + 0.213 * r()
      g.part(pad, pt.toArray(), [s, s, s], pick(greens, r), mat.leaf, [0.009, t, 0.016])
      if (r() > 0.712) {
        pt.y += 0.031
        bouquet(g, pt, 0.151, r, r() > 0.422 ? cream : colors)
        bouquet(g, pt, 0.093, r, cream)
      }
    }
    const cluster = g.build()
    cluster.traverse((o) => {
      o.raycast = () => {}
      o.castShadow = false
    })
    clumps.push(cluster)
  }
  return () => {
    for (const group of clumps) {
      const p = group.position
      p.y = water.height(p.x, p.z) + 0.027
      group.rotation.x = 0.5 * (water.height(p.x, p.z - 0.94) - water.height(p.x, p.z + 0.94))
      group.rotation.z = 0.5 * (water.height(p.x + 0.94, p.z) - water.height(p.x - 0.94, p.z))
    }
  }
}
