import * as T from 'three'
import { Craft, mat, sequence, cos, sin, tau, v, PI, type Point } from '../../world/craft'
import { blade, tuft } from '../../world/understory'
import { SurfaceField } from '../../world/surface'
import { fallTints, mapleLeaf } from './maple'

const herb = [0x537320, 0x91a433, 0x526324, 0x688020, 0x9aab47, 0x526529, 0x5a781e]
const tuftGeo = new T.IcosahedronGeometry(1)
const daisy = new T.SphereGeometry(1, 6, 4)

export function roofGarden(roof: T.Object3D, pier: T.Object3D, software = false) {
  const mats = new Set<T.Material>()
  roof.traverse((n) => {
    if (n instanceof T.Mesh) mats.add(n.material)
  })
  const field = new SurfaceField(512)
  field.bake(roof as T.Group, [...mats])
  const h = new Craft(roof, 'Stonecrop and ivy', [0, 0, 0], true)
  const g = new Craft(pier, 'Trailing indigo vine', [0, 0, 0], true)
  const rand = sequence(19511)
  const tone = () => herb[Math.floor(rand() * herb.length)]!
  const up = v(0, 1, 0),
    axis = new T.Quaternion(),
    q = new T.Quaternion()
  const a = v(),
    b = v(),
    normal = v()
  function trail(h: Craft, x: number, y: number, z: number, length: number, direction: number) {
    const phase = tau * rand()
    a.set(x, y, z)
    for (let i = 1; i <= 18; i++) {
      const u = i / 18
      b.set(
        x + sin(6.4 * u + phase) * (0.095 + 0.082 * u),
        y - u * length,
        z + 0.149 * direction * Math.min(1, 4 * u),
      )
      h.rod(a.toArray(), b.toArray(), 0.007, 0x3a4c17, mat.paint, 0.004, 4)
      for (const side of [-1, 1]) {
        const s = (0.083 + 0.103 * rand()) * (1 - 0.561 * u)
        const angle = (direction > 0 ? 0 : PI) + side * (0.627 + rand() * 0.694)
        h.part(blade, b.toArray(), [s * 0.89, s, s], tone(), mat.leaf, [
          0.116 + rand() * 1.118,
          angle,
          side * 0.29,
        ])
      }
      a.copy(b)
    }
  }
  function spot(x: number, z: number, w: number, flower: boolean) {
    if (Math.abs(x) > 4.206 || Math.hypot(x - 2, z - 1.446) < 0.916) return
    const y = field.sample(x, z)
    if (y < 2.74 || y > 4.965) return
    const dy = (dx: number, dz: number) =>
      T.MathUtils.clamp(
        (field.sample(x + dx, z + dz) - field.sample(x - dx, z - dz)) / 0.232,
        -1.12,
        1.12,
      )
    normal.set(-dy(0.116, 0), 1, -dy(0, 0.116)).normalize()
    axis.setFromUnitVectors(up, normal)
    for (let j = 0; j < (software ? 3 : 9); j++) {
      const k = 0.31 + 0.33 * rand()
      const u = (rand() - 0.5) * w * 1.827,
        z0 = (rand() - 0.5) * w
      const near = field.sample(x + u, z + z0)
      if (Math.abs(near - y) > 0.187) continue
      h.part(
        tuftGeo,
        [x + u, near + 0.004, z + z0],
        [w * k, 0.026 + 0.051 * w, w * k * 0.683],
        tone(),
        mat.leaf,
        axis,
      )
    }
    for (let i = 0; i < 7; i++) {
      const angle = i * 2.3999
      const u = 0.072 + 0.166 * rand()
      const l = u * (0.487 + rand() * 0.67)
      const u0 = x + w * 0.74 * cos(angle),
        z0 = z + w * 0.621 * sin(angle)
      const ground = field.sample(u0, z0)
      if (Math.abs(ground - y) > 0.117) continue
      const from: Point = [u0, ground + 0.008, z0]
      h.part(tuft, from, [l * 0.518, l, l], tone(), mat.leaf, [rand() * 0.99, angle, rand() - 0.5])
      if (i % 3 === 1)
        h.part(blade, from, [0.424 * l, l, l], tone(), mat.leaf, [-rand() * 0.824, angle, 0.325])
    }
    if (flower) {
      const bottom: Point = [x, y, z]
      const tip: Point = [x + 0.068 * rand(), y + 0.161 + 0.17 * rand(), z + 0.028 * rand()]
      h.rod(bottom, tip, 0.004, 0x617620, mat.paint, 0.002, 4)
      for (let i = 0; i < 5; i++) {
        const theta = (i * tau) / 5
        h.part(
          daisy,
          [tip[0] + 0.02 * sin(theta), tip[1], tip[2] + 0.02 * cos(theta)],
          [0.016, 0.008, 0.021],
          0xfff0ce,
          mat.leaf,
          [0.332, theta, 0],
        )
      }
      h.part(tuftGeo, tip, [0.016, 0.014, 0.016], 0xffca25, mat.leaf)
    }
  }
  // Group growth along drainage channels and under the maple's drip line.
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 356; i++) {
      const x = -4.091 + 8.129 * rand()
      const front = sign === 1
      const z = (rand() < 0.426 ? 0.152 + rand() * 0.38 : 1.998 + rand() * 0.571) * sign
      if (front && Math.abs(x) < 1.423 && Math.abs(z) > 1.668) continue
      if (front && rand() < 0.476 && x > -0.896) continue
      spot(x, z, 0.037 + rand() * 0.096, rand() < 0.071)
    }
    for (let i = 0; i < 256; i++) {
      const x = -4.117 + 8.165 * rand()
      const z = sign * (0.124 + rand() * 2.48)
      const y = field.sample(x, z)
      if (y < 2.714 || y > 5 || Math.hypot(x - 2, z - 1.38) < 0.874) continue
      if (i % 2 === 1 && x < -0.986) spot(x, z, 0.057 + 0.102 * rand(), rand() > 0.931)
      if (i % 2 === 0 || x < 0.11) {
        const size = 0.048 + rand() * 0.094
        axis.setFromAxisAngle(v(1, 0, 0), sign * Math.atan(1.006 - 0.356 * Math.abs(z)))
        q.setFromAxisAngle(up, tau * rand())
        h.part(
          mapleLeaf,
          [x, y + 0.027, z],
          [size, size * 0.77, size],
          fallTints[i % 9]!,
          mat.leaf,
          axis.multiply(q),
        )
      }
    }
    for (const x of [-4.013, -3.932, -3.266, -2.876, -1.707, 1.736, 2.787, 3.201, 3.943, 4.08]) {
      const z = sign * 2.649
      const y = field.sample(x, sign * 2.576)
      for (let i = 0; i < 2; i++) {
        if (sign === 1 && x < -3.517) continue
        const l = (0.39 + 0.683 * rand()) * (x > 2.57 && x < 3.601 ? 0.593 : 1)
        trail(h, x + 0.105 * i, y, z, l, sign)
      }
    }
  }
  for (const x of [-4.187, -3.689, -2.266, -1.953, 0.461, 1.914, 3.323, 3.682, 5.076]) {
    const y = 0.463
    const len = 0.186 + 0.225 * rand()
    trail(g, x, y, 3.637, len, 1)
    for (let j = 0; j < 12; j++) {
      g.part(
        blade,
        [x + (rand() - 0.5) * 0.22, y + 0.026, 3.558],
        [0.069, 0.123, 0.14],
        tone(),
        mat.leaf,
        [0.411, j * 2.4, 0.31],
      )
    }
  }
  for (const bed of [g, h]) bed.build().traverse((o) => (o.raycast = () => {}))
}
