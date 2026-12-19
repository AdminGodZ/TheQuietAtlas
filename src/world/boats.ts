import * as T from 'three'
import {
  action,
  brass,
  cos,
  Craft,
  iron,
  mat,
  oak,
  panel,
  PI,
  radiance,
  sin,
  tau,
  type Point,
} from './craft'

export function lamp(parent: T.Group, x: number, i: number) {
  const body = new Craft(parent, 'Lantern', [x, 0.457, 3.29])
  const y = (h: number): Point => [0, h, 0]
  const foot = 0x603d2d
  body.rod(y(0), y(0.081), 0.294, iron, mat.gold, 0.286, 8)
  body.rod(y(0.08), y(0.157), 0.265, brass, mat.gold, 0.18, 8)
  body.rod(y(0.15), y(0.21), 0.21, foot, mat.gold, 0.266, 8)
  for (const h of [0.21, 0.658]) body.rod(y(h), y(h + 0.043), 0.262, brass, mat.gold, 0.262, 8)
  for (let j = 0; j < 8; j++) {
    const t = (j * PI) / 4
    body.rod([cos(t) * 0.223, 0.22, sin(t) * 0.223], [cos(t) * 0.223, 0.68, sin(t) * 0.223], 0.016, iron)
  }
  for (const h of [0.31, 0.595]) body.ring(y(h), 0.224, 0.01, foot, mat.gold, [PI / 2, 0, 0])
  body.rod(y(0.69), y(0.72), 0.339, brass, mat.gold, 0.33, 8)
  body.rod(y(0.712), y(0.81), 0.344, iron, mat.gold, 0.17, 8)
  body.rod(y(0.81), y(0.926), 0.171, 0x634126, mat.gold, 0.025, 8)
  body.ball(y(0.94), [0.046, 0.054, 0.046], brass, mat.gold)
  body.ring(y(1.02), 0.074, 0.015, brass)
  const pane = new T.MeshStandardMaterial({ color: 0x6b8385, roughness: 0.25, metalness: 0.16 })
  body.rod(y(0.23), y(0.68), 0.218, 0xffffff, pane, 0.218, 8)
  for (let j = 0; j < 8; j++) {
    const t = ((j + 0.5) * tau) / 8
    const badge: Point = [sin(t) * 0.207, 0.452, cos(t) * 0.207]
    body.ring(badge, 0.048, 0.006, brass, mat.gold, [0, t, 0])
    body.ball(badge, [0.013, 0.019, 0.013], 0xe2bc6b, mat.gold)
    for (const height of [0.252, 0.652]) {
      body.ball([sin(t) * 0.234, height, cos(t) * 0.234], [0.012, 0.012, 0.012], brass, mat.gold)
    }
  }
  const root = action(body.build(), 'lamp-' + i, 'Lantern ' + (i + 1))
  const aura = radiance(root, y(0.469), 2.12, 0xff9b29, 0)
  const footlight = radiance(root, y(0.033), 1.68, 0xff8c18, 0)
  footlight.scale.y = 0.39
  const focus = new T.Mesh(
    new T.TorusGeometry(0.363, 0.014, 6, 44),
    new T.MeshBasicMaterial({ color: 0xffebac }),
  )
  focus.rotation.x = PI / 2
  focus.position.y = 0.052
  focus.visible = false
  root.add(focus)
  return { root, pane, aura, footlight, focus }
}

export function boat(parent: T.Group) {
  const skiff = new Craft(parent, 'Rowboat', [5.24, 0, 1.55])
  const point = (u: number, l: number, s: number): Point => [
    s * (0.47 + l * 0.24) * (1 - u * u * 0.94),
    -0.16 + 0.57 * l + 0.25 * u * u,
    1.832 * u,
  ]
  // Four overlapping strakes on each side, with separate seats, ribs and oars.
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const p: number[] = [],
        indices: number[] = [],
        uv: number[] = []
      for (let j = 0; j <= 24; j++) {
        const u = j / 12 - 1
        for (let k = 0; k < 2; k++) {
          p.push(...point(u, (i + k) / 4, sign))
          uv.push(j / 24, k)
        }
        const n = j * 2
        if (j) indices.push(n - 2, n - 1, n, n - 1, n + 1, n)
      }
      if (sign < 0) indices.reverse()
      const g = panel(p, indices, uv)
      skiff.part(g, [0, 0, 0], [1, 1, 1], i % 2 ? 0xaa5b30 : 0x894123, mat.wood)
      indices.reverse()
      const inside = panel(p, indices, uv)
      skiff.part(inside, [0, 0, 0], [0.96, 1, 1], oak, mat.wood)
      skiff.line(
        Array.from({ length: 9 }, (_, j) => point(j / 4 - 1, (i + 1) / 4, sign)),
        i === 3 ? 0.047 : 0.016,
        i === 3 ? 0xd29b58 : 0x422319,
        mat.wood,
        24,
      )
    }
    skiff.rod([0, -0.04, sign * 1.83], [0, 0.745, sign * 1.83], 0.06, oak, mat.wood)
    skiff.rod([sign * 0.38, 0.43, -1], [sign * 0.42, 0.43, 0.98], 0.036, 0xd2a568, mat.wood)
    skiff.ball([sign * 0.414, 0.426, -0.98], [0.094, 0.036, 0.409], oak, mat.wood)
  }
  for (let i = -4; i <= 4; i++) {
    const z = i * 0.36,
      w = 0.53 * (1 - (z * z) / 3.8)
    skiff.box([0, 0.068, z], [w * 2, 0.087, 0.39], 0x61371e)
    if (i % 2 === 0 && Math.abs(i) < 4)
      skiff.box([0, 0.312, z], [w * 2.31, 0.072, 0.26], 0xb57543, mat.wood, [0, 0, 0], true)
    for (const s of [-1, 1])
      skiff.rod([s * w * 0.69, 0.08, z], [s * w * 1.19, 0.4, z], 0.035, 0x5e3321, mat.wood)
  }
  return action(skiff.build(), 'boat', 'Move the boat')
}
