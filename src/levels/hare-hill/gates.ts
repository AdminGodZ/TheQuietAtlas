import * as T from 'three'
import { action } from '../../world/craft'
import type { Models } from '../../world/models'
import { facing, gates as sites, ground, thread } from './ground'
import { trails } from './rules'
import { strokes } from './signs'
import { loose, swing, type Hawthorn } from './hawthorn'

const { sin, cos, PI } = Math
// Two old hawthorns lean on each other across the path. Between them thorny rods are
// woven tight, and the pale peeled ones in front of them are bent to a sign. When the
// gate opens, the weave lets go to both sides, the may breaks out, and the sign rises
// into the crown, where it stays over everybody who passes.
const half = 0.76
const low = 0.88,
  rise = 0.78,
  signSize = 0.58
export const hedges = trails.flatMap(([, , sign], i) => (sign < 0 ? [] : [{ trail: i, sign, at: sites[i]! }]))
// The inner edge of the trunks at a height, as in art/hare-hill/gate.py.
const reach = (y: number) => 0.74 - 0.5 * T.MathUtils.smoothstep(y, 0.75, 1.62)

export function gates(root: T.Group, parts: Models, may: Hawthorn, software = false) {
  const { r } = may
  const poses: T.Matrix4[][] = [[], [], []]
  hedges.forEach(({ sign, at: [gx, gz, yaw] }, k) => {
    const [dx, dz] = facing(yaw)
    const base = ground(gx, gz)
    // How the ground rises across the path. The trunks follow it, upright.
    const lift =
      (ground(gx + half * dz, gz - half * dx) - ground(gx - half * dz, gz + half * dx)) / (2 * half)
    const spin = new T.Matrix4().makeRotationY((yaw * PI) / 180).setPosition(gx, base, gz)
    poses[k % 3]!.push(spin.multiply(new T.Matrix4().set(1, 0, 0, 0, lift, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)))

    // From the drawing of a gate, across and along the path, to the hill.
    const plan = (x: number, z: number) => [gx + x * dz + z * dx, gz - x * dx + z * dz] as const
    const lay = (x: number, y: number, z: number, side: number) => {
      const [wx, wz] = plan(x, z)
      if (side === 2) return { p: [wx, base + y, wz], h: [dx * 0.12, rise, dz * 0.12] }
      const p = [wx, base + lift * x + y, wz]
      if (!side) return { p, h: [0, 0, 0] }
      const [px, pz] = plan(side * half, 0)
      const a = side * (swing + 0.5 * loose),
        ex = wx - px,
        ez = wz - pz
      const under = ground(px + ex * cos(a) + ez * sin(a), pz + ez * cos(a) - ex * sin(a))
      return { p, h: [px, under - (base + lift * x), pz] }
    }
    // The sign belongs to neither side.
    may.plant(
      k,
      (x, y, z, side) => lay(x, y, z, side),
      (x, y, z) => [x * dz + z * dx, y, -x * dx + z * dz],
    )

    // Uprights and rods, in front of one another by turns, and thinner twigs between them.
    for (const side of [-1, 1]) {
      const rod = (from: number, to: number, end: number, fat: number, n = 9, wave = 0.055) => {
        const phase = r() * 6,
          bow = (r() - 0.5) * 0.22,
          chance = r()
        const line = Array.from({ length: n }, (_, j) => {
          const t = j / (n - 1),
            y = from + (to - from) * t + bow * sin(t * PI)
          return [
            side * (reach(y) + 0.04 + (end - reach(y) - 0.04) * t),
            y,
            -0.05 + wave * sin(phase + t * 7.5),
          ]
        })
        may.limb(line, (t) => fat * (1 - 0.6 * t), side, { sides: 5, chance })
        return { line, chance }
      }
      const rods = [
        ...Array.from({ length: 9 }, (_, i) =>
          rod(0.12 + i * 0.155 + 0.05 * r(), 0.16 + i * 0.14 + 0.34 * (r() - 0.4), -0.1 - 0.12 * r(), 0.019),
        ),
        ...Array.from({ length: software ? 5 : 13 }, () => {
          const y = 0.08 + 1.36 * r()
          return rod(
            y,
            Math.max(0.05, Math.min(1.55, y + (r() - 0.5) * 1.1)),
            0.32 * (r() - 0.4),
            0.0105,
            7,
            0.08,
          )
        }),
      ]
      for (let i = 0; i < 4; i++) {
        const x = 0.07 + 0.165 * i,
          tall = 1.5 - 0.95 * Math.max(0, x - 0.22),
          phase = r() * 6,
          chance = r()
        may.limb(
          Array.from({ length: 8 }, (_, j) => [
            side * (x + 0.035 * sin(phase + j)),
            -0.25 + ((tall + 0.25) * j) / 7,
            -0.05 + 0.05 * cos(phase + j * 1.4),
          ]),
          (t) => 0.018 - 0.01 * t,
          side,
          { sides: 5, chance },
        )
      }
      for (const { line, chance } of rods) {
        const thorns = software ? 2 : 6
        for (let i = 0; i < thorns; i++) {
          const [x, y, z] = line[1 + Math.floor(r() * (line.length - 1))]!
          may.thorn(x!, y!, z!, side, 0.07 + 0.09 * r(), chance, r() < 0.6 ? 0.5 : -0.4)
        }
        if (r() < 0.8) {
          const [x, y, z] = line[2 + Math.floor(r() * (line.length - 3))]!
          may.grow(may.leaves, x!, y!, z! + 0.02, side, [side * 0.4, 0.6, 0.8], 0.17 + 0.06 * r(), chance)
        }
        for (let i = 0; i < 2; i++) {
          const [x, y, z] = line[1 + Math.floor(r() * (line.length - 2))]!
          may.grow(
            may.may,
            x!,
            y!,
            z! + 0.03,
            side,
            [side * 0.3, 0.6, r() < 0.7 ? 0.9 : -0.8],
            0.15 + 0.04 * r(),
            chance,
          )
        }
      }
    }

    // The sign, large, in the middle: willowy branches without their bark.
    for (const stroke of strokes[sign]!) {
      const broad = Math.max(...stroke.map(([, , w]) => w!)) > 0.13
      // A wide stroke is a bundle that runs together at both ends.
      const lanes = broad ? [-0.8, -0.4, 0, 0.4, 0.8] : [0]
      const line = thread(stroke, broad ? 0.12 : 0.085)
      for (const lane of lanes)
        may.limb(
          line.map(([x, y, w], i) => {
            const [ax, ay] = line[Math.max(0, i - 1)]!,
              [bx, by] = line[Math.min(line.length - 1, i + 1)]!
            const l = Math.hypot(bx! - ax!, by! - ay!) || 1,
              off = broad ? lane * w! : 0
            return [
              (x! - (off * (by! - ay!)) / l) * signSize,
              low + (y! + (off * (bx! - ax!)) / l) * signSize,
              0.075 + 0.012 * sin(i * 1.7 + lane * 5) + (broad ? 0.03 * (1 - lane * lane) : 0),
            ]
          }),
          (t) => {
            const w = line[Math.round(t * (line.length - 1))]![2]!
            return signSize * (broad ? 0.24 * w + 0.012 : 0.62 * w) * (1 + 0.08 * sin(t * 40))
          },
          2,
          { sides: 8, tint: 0xe9e4d6, peeled: 1, chance: 0.35 },
        )
    }

    // The crown: sprigs that grow outwards from where the trunks meet, and the may on them.
    const crown = (i: number, n: number) => {
      const a = (-0.12 + (1.24 * (i + 0.7 * (r() - 0.5))) / (n - 1)) * PI
      return [0.62 * cos(a), 1.32 + 0.5 * Math.max(-0.3, sin(a)), cos(a), sin(a)] as const
    }
    const lush = software ? 18 : 64
    for (let i = 0; i < lush; i++) {
      const [x, y, cx, cy] = crown(i % 32, 32),
        z = 0.24 * (r() - 0.56)
      may.grow(
        may.leaves,
        x * (0.8 + 0.3 * r()),
        y - 0.12 * r(),
        z,
        0,
        [cx, cy + 0.35, 2.4 * z + 0.2],
        0.21 + 0.09 * r(),
      )
    }
    for (let i = 0; i < 44; i++) {
      const [x, y, cx, cy] = crown(i % 22, 22),
        z = 0.24 * (r() - 0.5)
      may.grow(
        may.may,
        x * (0.9 + 0.32 * r()),
        y + 0.1 * r(),
        z,
        0,
        [cx, cy + 0.5, 3 * z + 0.3],
        0.17 + 0.05 * r(),
      )
    }
  })
  poses.forEach((list, i) => {
    const model = parts.piece('Trunks' + i)
    model.updateWorldMatrix(true, true)
    model.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const copies = new T.InstancedMesh(o.geometry, o.material, list.length)
      list.forEach((m, k) => copies.setMatrixAt(k, m.clone().multiply(o.matrixWorld)))
      copies.castShadow = copies.receiveShadow = true
      copies.name = 'Thorn trunks'
      copies.raycast = () => {}
      root.add(copies)
    })
    model.removeFromParent()
  })

  // Generous volumes to point at.
  const pick = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  const box = new T.CapsuleGeometry(0.66, 0.8, 4, 10)
  hedges.forEach(({ at: [x, z] }, i) => {
    const h = action(new T.Mesh(box, pick), 'gate-' + i, 'Thorn gate')
    h.name = 'Pick volume'
    h.position.set(x, ground(x, z) + 1.05, z)
    root.add(h)
  })
}
