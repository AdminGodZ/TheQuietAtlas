import * as T from 'three'
import { action } from '../../world/craft'
import { facing, gates as sites, ground, thread } from './ground'
import { trails } from './rules'
import { Ribbons, signLight, strokes } from './signs'
import { swing, type Hawthorn } from './hawthorn'

const { sin, cos, PI } = Math
// A hawthorn arch over a path. Two thorny wings close it, and its sign grows on top.
const half = 0.74,
  crown = 1.1,
  size = 0.94
const signAt = 1.64,
  signSize = 0.52
export const hedges = trails.flatMap(([, , sign], i) => (sign < 0 ? [] : [{ trail: i, sign, at: sites[i]! }]))

export function gates(root: T.Group, may: Hawthorn, software = false) {
  const { r } = may
  const glow = new Ribbons()
  hedges.forEach(({ sign, at: [gx, gz, yaw] }, k) => {
    const [dx, dz] = facing(yaw)
    const base = ground(gx, gz)
    // From the drawing of a gate, across and along the path, to the hill.
    const plan = (x: number, z: number) =>
      [gx + size * (x * dz + z * dx), gz + size * (-x * dx + z * dz)] as const
    const lay = (x: number, y: number, z: number, side: number) => {
      const [wx, wz] = plan(x, z)
      const under = ground(wx, wz)
      if (!side) {
        // The arch evens out most of the slope towards its top.
        const f = T.MathUtils.clamp(y / 1.3, 0, 1)
        return { p: [wx, under + (base - under) * f * 0.85 + size * y, wz], h: [wx, 0, wz] }
      }
      const [px, pz] = plan(side * half, 0)
      const a = side * swing,
        ex = wx - px,
        ez = wz - pz
      const open = ground(px + ex * cos(a) + ez * sin(a), pz + ez * cos(a) - ex * sin(a))
      return { p: [wx, under + size * y, wz], h: [px, open - under, pz] }
    }
    const turnOut = (x: number, y: number, z: number) => [x * dz + z * dx, y, -x * dx + z * dz]

    may.plant(k, lay, turnOut)

    // Two stems on each side, wound around each other until they meet.
    const arch = (t: number) => {
      const a = (t * PI) / 2
      // Past the top a branch crosses over to the other side.
      return [half * Math.sign(cos(a)) * Math.abs(cos(a)) ** 0.72 + 0.03, crown * sin(a) ** 0.86] as const
    }
    for (const side of [-1, 1])
      for (const strand of [0, 1]) {
        const line = Array.from({ length: 15 }, (_, i) => {
          const t = i / 14,
            [x, y] = arch(t * (1.05 - 0.05 * strand)),
            a = t * 7 + strand * PI + side
          const w = 0.052 * (1 - 0.5 * t)
          return [
            side * (x + w * cos(a)) - side * 0.12 * Math.max(0, t - 0.9) * 10 * strand,
            i ? y + 0.03 * sin(i * 2.1 + side) : -0.3,
            w * sin(a) + 0.02 * sin(i * 1.7 + strand),
          ]
        })
        may.limb(line, (t) => 0.056 * (1 - 0.62 * t) + 0.012 * sin(t * 19 + strand) ** 2, 0, 7)
      }
    // The sign: living twigs, bent and tied while they were young.
    const dy = signAt
    for (const s of [-1, 1])
      may.limb(
        [
          [s * 0.16, crown - 0.05, 0],
          [s * 0.1, crown + 0.06, 0.01],
          [s * 0.03, dy - signSize * 0.93, 0],
        ],
        (t) => 0.024 - 0.008 * t,
        0,
        5,
      )
    // It always looks at the player, however the path runs.
    const lookX = dz,
      lookZ = dx
    for (const stroke of strokes[sign]!) {
      const line = thread(stroke, 0.11)
      may.limb(
        line.map(([x, y], i) => [
          x! * signSize * lookX,
          dy + y! * signSize,
          x! * signSize * lookZ + 0.012 * sin(i * 1.9),
        ]),
        (t) => signSize * (line[Math.round(t * (line.length - 1))]![2]! * 0.8) + 0.004,
        0,
        6,
        0xd4d0c2,
      )
      for (const [x, y, w] of thread(stroke, 0.075)) {
        const px = x! * signSize * lookX,
          pz = x! * signSize * lookZ
        for (let i = 0; i < 2; i++) {
          const a = r() * 2 * PI,
            d = signSize * w! * 0.8
          may.grow(
            may.bloom,
            px + d * cos(a) * lookX,
            dy + y! * signSize + d * sin(a),
            pz + d * cos(a) * lookZ + 0.03 * (r() - 0.3),
            0,
            [0.2 * cos(a), 0.2 * sin(a), 1],
            0.72,
          )
        }
        if (r() < 0.16) may.spine(px, dy + y! * signSize, pz, 0, 0.05 + 0.03 * r())
      }
    }
    {
      const [wx, wz] = plan(0, 0)
      const y0 = base + size * dy
      glow.add(sign, signSize * size, (u, w) => new T.Vector3(wx + u, y0 + w, wz + 0.05), 0.9)
    }

    // Wings: stakes, woven rods and a tangle of thorns.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = side * (0.06 + i * 0.15),
          top = 0.8 + 0.2 * r() + 0.1 * (i / 4)
        may.limb(
          Array.from({ length: 6 }, (_, j) => [
            x + 0.03 * sin(j * 1.9 + i),
            -0.12 + ((top + 0.12) * j) / 5,
            0.045 * cos(j * 2.3 + i * 1.7),
          ]),
          (t) => 0.021 - 0.013 * t,
          side,
          5,
        )
      }
      for (let i = 0; i < 4; i++) {
        const y = 0.13 + i * 0.2 + 0.05 * r()
        may.limb(
          Array.from({ length: 10 }, (_, j) => [
            side * (0.02 + j * 0.076),
            y + 0.05 * sin(j * 0.9 + i * 2),
            0.062 * sin((j * PI) / 2 + i * PI),
          ]),
          () => 0.015,
          side,
          5,
        )
      }
      for (let i = 0; i < 20; i++) {
        const x = side * r() * 0.72,
          y = 0.08 + 0.8 * r(),
          a = r() * PI
        const l = 0.16 + 0.16 * r()
        may.limb(
          [-0.5, 0, 0.5].map((t) => [
            x + l * t * cos(a),
            y + l * t * sin(a),
            0.1 * (r() - 0.5) + 0.05 * (1 - 4 * t * t),
          ]),
          (t) => 0.011 * (1 - 0.6 * t),
          side,
          4,
        )
      }
      for (let i = 0; i < 150; i++)
        may.spine(side * r() * 0.76, 0.02 + 0.98 * r(), (r() < 0.5 ? -1 : 1) * 0.06, side, 0.11 + 0.12 * r())
      const lush = software ? 150 : 640
      for (let i = 0; i < lush; i++) {
        const x = r() * 0.76,
          y = 0.1 + 0.98 * r() ** 0.62,
          front = r() < 0.5 ? -1 : 1
        const bulge = 0.13 + 0.05 * sin(x * 9 + y * 7) + 0.04 * r()
        if (y > 0.9 + 0.13 * sin(x * 11 + side)) continue
        may.grow(
          may.leaf,
          side * x,
          y,
          front * bulge * (0.6 + 0.4 * r()),
          side,
          [0.1 * side, 0.4 * y, front],
          0.8 + 0.4 * r(),
        )
      }
      for (let i = 0; i < 46; i++) {
        const x = r() * 0.74,
          y = 0.25 + 0.75 * r() ** 0.6,
          front = r() < 0.5 ? -1 : 1
        may.cluster(side * x, y, front * 0.18, side, [0, 0.3, front], 0.8)
      }
    }
    // Leaves and may along the arch.
    const lush = software ? 200 : 1050
    for (let i = 0; i < lush; i++) {
      const side = r() < 0.5 ? -1 : 1,
        [x, y] = arch(0.16 + 0.86 * r() ** 0.8)
      const a = r() * 2 * PI,
        d = 0.06 + 0.13 * Math.sqrt(r())
      may.grow(
        may.leaf,
        side * x + d * cos(a),
        y + d * sin(a) * 0.8,
        0.15 * (r() - 0.5) * 2,
        0,
        [cos(a), sin(a) + 0.3, 2 * (r() - 0.5)],
        0.8 + 0.5 * r(),
      )
    }
    for (let i = 0; i < 92; i++) {
      const side = r() < 0.5 ? -1 : 1,
        [x, y] = arch(0.1 + 0.9 * r() ** 0.7)
      const a = r() * 2 * PI
      may.cluster(
        side * x + 0.15 * cos(a),
        y + 0.13 * sin(a),
        0.16 * (r() < 0.5 ? -1 : 1),
        0,
        [cos(a), sin(a) + 0.4, r() < 0.5 ? -1 : 1],
        1,
      )
    }
  })

  const marks = glow.mesh(signLight(0.0, 0.55, 2, true))
  marks.name = 'Signs in the hedges'
  marks.renderOrder = 2
  root.add(marks)

  // Generous volumes to point at.
  const pick = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  const box = new T.CapsuleGeometry(0.62, 0.85, 4, 10)
  hedges.forEach(({ at: [x, z] }, i) => {
    const h = action(new T.Mesh(box, pick), 'gate-' + i, 'Thorn hedge')
    h.name = 'Pick volume'
    h.position.set(x, ground(x, z) + 1, z)
    root.add(h)
  })
}
