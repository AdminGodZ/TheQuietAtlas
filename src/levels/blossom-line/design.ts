import * as T from 'three'
import { smooth } from '../../world/normals'
import layout from './layout.json' with { type: 'json' }
import { Craft, mat, panel, PI, tau, cos, sin, v, type Point, type Surface } from '../../world/craft'

export const ink = 0x20242b,
  rail = 0x4c4740,
  cream = 0xffedbb,
  gold = 0xe2aa54,
  burgundy = 0x912f26,
  forest = 0x114a3e,
  chestnut = 0x794229,
  darkWood = 0x492d24
export const eastWing = layout.eastWing
export const track = { x: layout.track[0]!, y: layout.track[1]!, z: layout.track[2]! }
export const glitter = new T.Color(0xffb139).multiplyScalar(3.9)

export function beam(
  c: Craft,
  start: Point,
  end: Point,
  width: number,
  depth: number,
  color: number,
  m: Surface = mat.wood,
) {
  const a = v(...start),
    dir = v(...end).sub(a)
  const q = new T.Quaternion().setFromUnitVectors(v(1), dir.clone().normalize())
  c.part(unit, a.lerp(v(...end), 0.5).toArray(), [dir.length(), width, depth], color, m, q)
}
const unit = new T.BoxGeometry()

export function archBlock(inside: number, outside: number, a: number, b: number, thickness: number) {
  const points = []
  for (const z of [-thickness / 2, thickness / 2]) {
    for (const [t, r] of [
      [a, inside],
      [a, outside],
      [b, outside],
      [b, inside],
    ] as [number, number][]) {
      points.push(cos(t) * r, sin(t) * r, z)
    }
  }
  const g = panel(
    points,
    [
      0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0,
      4, 3, 4, 7,
    ],
  ).toNonIndexed()
  smooth(g)
  return g
}

export function flowerSeal(c: Craft, at: Point, r: number, color = gold, metal: Surface = mat.gold) {
  const [x, y, z] = at
  for (let i = 0; i < 5; i++) {
    const t = (tau * i) / 5
    c.ball(
      [x + 0.58 * r * sin(t), y + 0.58 * r * cos(t), z],
      [0.28 * r, 0.45 * r, 0.08 * r],
      color,
      metal,
      [0, 0, -t],
    )
  }
  c.ball([x, y, z], [r * 0.16, r * 0.16, r * 0.11], color, metal)
}

export const symbols = [
  [0, 1, 2, 3, 4, 5],
  [1, 2],
  [0, 1, 6, 4, 3],
  [0, 1, 2, 3, 6],
  [1, 2, 5, 6],
  [0, 2, 3, 5, 6],
  [0, 2, 3, 4, 5, 6],
  [0, 1, 2],
  [0, 1, 2, 3, 4, 5, 6],
  [0, 1, 2, 3, 5, 6],
]
export function digits(
  c: Craft,
  at: Point,
  text: string,
  h: number,
  tint = cream,
  m: Surface = mat.paint,
) {
  const [x, y, z] = at
  for (const [index, char] of Array.from(text).entries()) {
    const values = symbols[Number(char)]!
    const dx = x + (index - (text.length - 1) / 2) * h * 0.72
    for (const slot of values) {
      const a = [0, 0.26, 0.26, 0, -0.26, -0.26, 0][slot]!
      const b = [0.49, 0.25, -0.25, -0.49, -0.25, 0.25, 0][slot]!
      const wide = slot === 0 || slot === 3 || slot === 6
      c.box(
        [dx + a * h, y + b * h, z],
        [h * (wide ? 0.51 : 0.084), h * (wide ? 0.084 : 0.478), 0.009],
        tint,
        m,
      )
    }
  }
}

export function paperLantern(c: Craft, p: Point, s: number, light: Surface = mat.glow) {
  const [x, y, z] = p
  c.ball(p, [0.175 * s, 0.25 * s, 0.175 * s], glitter, light)
  for (let i = -4; i <= 4; i++) {
    const h = i * 0.051
    c.ring(
      [x, y + h * s, z],
      s * 0.176 * Math.sqrt(1 - (h / 0.25) ** 2),
      0.007 * s,
      0x6a3019,
      mat.wood,
      [PI / 2, 0, 0],
    )
  }
  for (const sign of [-1, 1])
    c.rod([x, y + sign * 0.217 * s, z], [x, y + sign * 0.274 * s, z], s * 0.104, ink, mat.gold)
}
