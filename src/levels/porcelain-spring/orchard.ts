import * as T from 'three'
import { Craft, action, v, sequence, cos, sin, tau, type Point } from '../../world/craft'
import { Leaves, groundHeight } from '../../world/botany'
import site from './layout.json' with { type: 'json' }
const young = [0x77a02f, 0xb0b43a, 0x809f25, 0x8aa83c, 0x899536]
const leaf = [0x214626, 0x47722f, 0x50682c, 0x2d6b35, 0x406023, 0x175332, 0x666c1f]
const orange = [0xf8b21a, 0xff7517, 0xff9608, 0xffb727, 0xff8f0b]
const red = [0xb12232, 0xc73923, 0xed5940, 0xc83422, 0xd5552d]
const whites = [0xf0eee6, 0xffecd2, 0xffefd8, 0xffcab3]
const azalea = [0xee5c7e, 0xf3898c, 0xe83359, 0xea3f69, 0xff6b57]

export function orchard(root: T.Group) {
  const r = sequence(612749)
  const sample = (array: number[]) => array[Math.floor(array.length * r())]!
  const gust = { value: 0 }
  const leaves = new Leaves(gust)
  const flowers = new Leaves(gust)
  const gardens = new Craft(root, 'Garden beds')
  const woods = new Craft(root, 'Orchard')
  const wood = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.937 })
  const skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.41 })
  const orangeGeo = new T.IcosahedronGeometry(1, 1)
  const g = new T.IcosahedronGeometry(1, 0)
  const stone = ['Foundations', 'Shore', 'Stonework'].map((k) => root.getObjectByName(k)!)
  const ground = groundHeight(stone)
  const petals = (p: T.Vector3, d: number, tint: number, angle: number) => {
    for (let j = 0; j < 5; j++) {
      const a = angle + (tau * j) / 5
      flowers.blade(
        p,
        v(p.x + d * cos(a), p.y + d * (0.27 + 0.51 * r()), p.z + d * sin(a)),
        0.56 * d,
        tint,
        0.533 * (r() - 0.5),
        0.13,
      )
    }
    gardens.part(g, p.toArray(), [0.26 * d, 0.539 * d, 0.26 * d], 0xffc64d, skin)
  }
  function growth(p: T.Vector3, n: number, size: number, fresh: boolean, autumn = false) {
    const list = autumn ? red : fresh ? young : leaf
    for (let j = 0; j < n; j++) {
      const d = size * (0.55 + r() * 0.578),
        a = 2.39996 * j + 6.14 * r()
      const b = v(p.x + d * cos(a), p.y + (0.576 - r() * 0.907) * d, p.z + d * sin(a))
      leaves.blade(p, b, d * (0.173 + r() * 0.181), sample(list), 2.116 * (r() - 0.5))
    }
  }
  function limb(a: T.Vector3, b: T.Vector3, wa: number, wb: number) {
    woods.rod(a.toArray(), b.toArray(), wa, 0x543622, wood, wb, 8)
    if (wa > 0.073)
      woods.part(orangeGeo, a.toArray(), [wa * 1.017, wa * 1.069, wa * 1.079], 0x533923, wood)
  }
  function citrus(origin: Point, spec: Point[], maple = false) {
    const start = v(...origin)
    const joint = start.clone().add(v(0.216, 0.939, -0.226))
    const stem = joint.clone().add(v(-0.267, 0.899, -0.061))
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8
      limb(
        start.clone().add(v(0, 0.422, 0)),
        v(start.x + 0.889 * cos(a), start.y - 0.226, start.z + 0.832 * sin(a)),
        0.14,
        0.059,
      )
    }
    limb(start, joint, 0.357, 0.262)
    limb(joint, stem, 0.288, 0.19)
    function bough(p: T.Vector3, q: T.Vector3, s: number, depth: number) {
      const elbow = p
        .clone()
        .lerp(q, 0.537)
        .add(v(s * (r() - 0.5), s * (r() - 0.762), s * (r() - 0.5)))
      limb(p, elbow, s * 0.211, s * 0.122)
      limb(elbow, q, s * 0.127, s * 0.05)
      if (depth > 0) {
        const spread = depth === 2 ? 1.257 : 0.628
        for (let j = 0; j < 4; j++) {
          const a = j * 1.57 + r() * 3.816
          const d = spread * (0.471 + 0.503 * r())
          bough(
            q,
            v(q.x + d * cos(a), q.y + spread * (0.086 + 0.574 * r()), q.z + d * sin(a)),
            s * 0.536,
            depth - 1,
          )
        }
      } else {
        for (let i = 0; i < 6; i++) {
          const a = 2.39996 * i + 0.5 * r(),
            l = 0.226 + 0.351 * r()
          const sprig = v(q.x + l * cos(a), q.y + 0.482 * r() - 0.155, q.z + l * sin(a))
          limb(q, sprig, 0.019, 0.008)
          growth(sprig, 8, 0.285 + 0.187 * r(), sprig.y > q.y + 0.183 || r() > 0.824, maple)
          if (!maple && i < 3 && r() > 0.547) {
            const f = 0.106 + 0.071 * r()
            const fx = sprig.clone().add(v(0, -f - 0.096, 0))
            limb(sprig, fx, 0.009, 0.004)
            woods.part(orangeGeo, fx.toArray(), [f, f * 0.923, f], sample(orange), skin)
            growth(fx.clone().add(v(0, f * 0.92, 0)), 2, 0.136, false)
          }
          if (i > 3 && r() > 0.487)
            petals(sprig.clone().add(v(0.024, 0.087, 0.041)), 0.071, sample(whites), a)
        }
      }
    }
    for (let i = 0; i < spec.length; i++)
      bough(i % 2 === 0 ? stem : joint, v(...spec[i]!), 0.799 + 0.31 * r(), 2)
  }
  citrus(
    [8.721, 1.176, -1.513],
    [
      [10.173, 6.672, -1.251],
      [8.832, 6.017, -2.583],
      [9.16, 4.293, 0.246],
      [10.956, 4.786, -1.439],
      [8.284, 3.764, -2.644],
    ],
  )
  citrus(
    [-6.413, 2.103, -2.456],
    [
      [-8.621, 6.247, -2.669],
      [-6.827, 7.551, -2.282],
      [-5.745, 6.798, -3.337],
      [-8.636, 4.894, -3.186],
    ],
  )
  // Reed clusters and bamboo canes, from low sections to leafy crowns.
  for (const [x, y, z, h] of [
    [-9.384, 2.76, -2.06, 4.651],
    [-5.231, 1.044, -4.291, 4.061],
    [6.24, 1.152, -2.741, 4.372],
    [9.566, 1.049, 1.131, 3.981],
    [5.571, 1.137, 0.474, 2.468],
    [-9.611, 0.432, 2.282, 2.719],
  ] as const) {
    for (let j = 0; j < 9; j++) {
      const base = v(x + r() - 0.5, y - 0.347, z + r() - 0.5)
      const tip = v(
        base.x + 1.147 * (r() - 0.492),
        base.y + (0.579 + 0.591 * r()) * h,
        base.z + 0.723 * (r() - 0.525),
      )
      const d = 0.032 + 0.037 * r()
      woods.rod(base.toArray(), tip.toArray(), d, sample(young), wood, d * 0.612, 8)
      for (let k = 1; k < 10; k++) {
        const p = base.clone().lerp(tip, k / 10)
        woods.rod(
          p.toArray(),
          p
            .clone()
            .add(v(0, 0.039, 0))
            .toArray(),
          d * (1.115 - 0.043 * k),
          0x617432,
          wood,
          undefined,
          8,
        )
        if (k < 4) continue
        const a = 2.39996 * k + 6 * r()
        const b = v(p.x + 0.542 * cos(a), p.y + 0.118 + 0.421 * r(), p.z + 0.562 * sin(a))
        woods.rod(p.toArray(), b.toArray(), 0.011, 0x59822d, wood, 0.004, 5)
        for (let i = 0; i < 9; i++) {
          const zeta = a + 1.741 * (r() - 0.5)
          const q = b.clone().lerp(p, 0.44 * r())
          const extent = 0.194 + 0.374 * r()
          leaves.blade(
            q,
            v(q.x + extent * cos(zeta), q.y + (0.29 - r()) * extent, q.z + extent * sin(zeta)),
            0.026 + 0.024 * r(),
            sample(r() < 0.316 ? young : leaf),
            r() - 0.5,
          )
        }
      }
    }
  }
  const free = (x: number, z: number) => {
    if (
      site.baths.some(
        ({ center, rx, rz }) => Math.hypot((x - center[0]!) / rx, (z - center[2]!) / rz) < 1.035,
      )
    )
      return false
    if (Math.abs(x) < 3.412 && Math.hypot(x, z + 1) < 3.791) return false
    if (Math.abs(x) < 5.339 && z < -4.293) return false
    if (x > 3.25 && x < 5.2 && z < 6.46) return false
    if (x > 5.193 && z > 4.91) return false
    if (x > 6 && x < 8.544 && z > 0.436 && z < 2.314) return false
    return true
  }
  function spray(x: number, y: number, z: number, s: number, tints: number[]) {
    const p = v(x, y - 0.073, z)
    for (let j = 0; j < 23; j++) {
      const a = j * 2.4,
        l = s * (0.286 + 0.743 * r()),
        h = s * (0.485 + r() * 0.789)
      const b = v(x + l * cos(a), p.y + h, z + l * sin(a))
      gardens.rod(p.toArray(), b.toArray(), 0.011, 0x507129, wood, 0.006, 4)
      growth(b, 6, s * 0.673, r() > 0.73)
      if (j % 2 === 0) {
        const size = s * (0.216 + 0.118 * r())
        petals(b.clone().add(v(0, 0.043, 0)), size, sample(tints), a)
        if (j % 4 === 0)
          petals(b.clone().add(v(0.061, 0.089, -0.047)), size * 0.86, sample(tints), a + 0.6)
      }
    }
  }
  for (let j = 0; j < 2461; j++) {
    const x = r() * 22.9 - 11.679,
      z = r() * 14.348 - 5.791
    if (!free(x, z)) continue
    const y = ground(x, z)
    if (y < 0.032 || y > 4.24) continue
    const size = 0.113 + 0.245 * r()
    if (j % 19 === 0) spray(x, y, z, size + 0.08, r() > 0.53 ? whites : azalea)
    else {
      const base = v(x, y - 0.059, z)
      growth(base, 7, size, r() > 0.68)
      if (j % 4 === 2)
        for (let i = 0; i < 5; i++) {
          const b = v(x + 0.2 * (r() - 0.5), y + size * (0.51 + r()), z + 0.261 * (r() - 0.5))
          leaves.blade(base, b, 0.017, sample(young), r() * tau)
          if (i % 3 === 0) petals(b, 0.04 + 0.04 * r(), sample(r() > 0.41 ? whites : orange), r())
        }
    }
  }
  // Hand-placed banks of azalea at the mouths and turns of the paths.
  for (const [x, z, s] of [
    [-9.737, 2.78, 0.62],
    [-8.231, 3.169, 0.454],
    [-6.144, 4.806, 0.451],
    [-5.991, 6.114, 0.474],
    [-5.15, 7.136, 0.374],
    [-1.531, 8.044, 0.271],
    [2.345, 6.815, 0.41],
    [3.051, 5.14, 0.392],
    [5.62, 3.878, 0.392],
    [8.979, 2.296, 0.537],
    [9.362, 0.845, 0.47],
    [-7.402, -1.692, 0.526],
    [-5.05, 2.427, 0.292],
    [-4.248, 2.243, 0.376],
  ] as const) {
    const y = ground(x, z)
    if (y > 0) spray(x, y, z, s, azalea)
  }
  action(woods.build(), 'tree', 'Citrus trees')
  action(gardens.build(), 'blossoms', 'Azaleas')
  action(leaves.finish(root, 'Summer foliage', 0.044), 'tree', 'Citrus trees')
  action(flowers.finish(root, 'Flowering shrubs', 0.027), 'blossoms', 'Azaleas')
  return {
    draw(wind: number) {
      gust.value = wind
    },
  }
}
