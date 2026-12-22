import * as T from 'three'
import { smooth } from '../../world/normals'
import type { Models } from '../../world/models'
import { action, Craft, mat, sequence, cos, sin, PI, tau, panel, type Point } from '../../world/craft'
import {
  wood,
  cloth,
  ivory,
  pine,
  walnut,
  oxblood,
  bronze,
  cap,
  snow,
  white,
  light,
  icicle,
  iron,
} from './atelier'

const hide = 0xc67b32,
  piping = 0x713b26
const half = 1.649,
  span = 1.294,
  peak = 2.792
const edge = (s: number, f: number, z: number, offset = 0): Point => {
  const slack = sin(f * PI) * (0.122 + 0.105 * cos((z / half) * PI - 0.074))
  return [
    s * (0.068 + (half - 0.068) * f + offset - slack * 0.374),
    peak - 2.316 * f - slack + offset * 0.65,
    z,
  ]
}
function tarp(c: Craft, s: number, r: () => number) {
  const p: number[] = [],
    tri: number[] = [],
    uv: number[] = []
  const rows = 24,
    n = 35
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= n; i++) {
      const t = j / rows,
        z = ((2 * i) / n - 1) * span
      const pt = edge(s, t, z)
      pt[1] += 0.012 * sin(z * 16 + 6 * t) * sin(t * PI)
      p.push(...pt)
      uv.push(t, z)
      const k = j * (n + 1) + i
      if (i && j) tri.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
    }
  c.part(panel(p, tri, uv), [0, 0, 0], [1, 1, 1], hide, cloth)
  for (const depth of [-0.997, -0.68, 0.05, 0.683, 0.998]) {
    const z = depth * span
    c.line(
      Array.from({ length: 16 }, (_, j) => edge(s, j / 15, z, 0.015)),
      Math.abs(depth) > 0.95 ? 0.038 : 0.012,
      piping,
      wood,
    )
  }
  // Snow gathered in folds, leaving the waxed sides exposed.
  const top: number[] = [],
    tr: number[] = []
  for (let j = 0; j <= 8; j++)
    for (let i = 0; i <= 43; i++) {
      const z = span * (i / 21.5 - 1)
      const max = 0.273 + 0.068 * sin(z * 6.45) + 0.044 * cos(z * 16.119) + 0.019 * cos(z * 34)
      const t = (max * j) / 8
      const d = 0.115 + 0.037 * sin(4.634 * z + 0.7) * cos(21 * t) + 0.008 * r()
      const pt = edge(s, t, z, d * (1 - (j / 8) ** 6))
      top.push(...pt)
      const k = j * 44 + i
      if (j && i) tr.push(k - 45, k - 44, k, k - 45, k, k - 1)
    }
  c.part(panel(top, tr), [0, 0, 0], [1, 1, 1], white, snow)
  for (let j = 0; j <= 14; j++) {
    const z = span * ((2 * j) / 14 - 1)
    cap(c, [s * half, 0.49, z], [0.132, 0.068 + 0.152 * r(), 0.253])
    if (j % 3 === 1) icicle(c, [s * 1.731, 0.456, z], 0.09 + r() * 0.361, 0.024 + r() * 0.022)
  }
  c.box([s * (half - 0.021), 0.248, 0], [0.039, 0.477, 2 * span], oxblood, cloth)
  for (const z of [-span, 0, span]) {
    c.rod([s * half, 0.082, z], [s * half, 0.567, z], 0.029, walnut)
    c.rod(
      [s * (half + 0.464), -0.062, z + 0.172],
      [s * (half + 0.532), 0.237, z + 0.172],
      0.032,
      walnut,
    )
    c.rod([s * half, 0.446, z], [s * (half + 0.497), 0.172, z + 0.172], 0.012, ivory)
  }
}
function fly(parent: T.Group, s: number) {
  const rows = 21,
    n = 16
  const points = new Float32Array((rows + 1) * (n + 1) * 3),
    tri = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= n; i++) {
      const k = j * (n + 1) + i
      if (i && j) tri.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
    }
  const geometry = new T.BufferGeometry()
  const attr = new T.BufferAttribute(points, 3)
  geometry.setAttribute('position', attr)
  geometry.setIndex(tri)
  const tint = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= n; i++) {
      const c = new T.Color(i < 1 || j === rows ? 0x6e2e1c : j === rows - 2 ? 0xffdf96 : 0xcc7531)
      tint.push(c.r, c.g, c.b)
    }
  geometry.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  const mesh = new T.Mesh(geometry, cloth)
  mesh.receiveShadow = mesh.castShadow = true
  mesh.frustumCulled = false
  parent.add(action(mesh, 'awning', 'Tent flaps'))
  // The two free edges are tied back along the A-frame. Increase the
  // pleat depth as the fabric gathers along the sides.
  function animate(open: number, t: number) {
    for (let j = 0; j <= rows; j++) {
      const f = j / rows,
        y = 0.064 + (peak - 0.064) * (1 - f)
      const q = Math.min(1, f * 1.168)
      const edge = 0.063 + (half - 0.08) * q
      for (let i = 0; i <= n; i++) {
        const u = i / n
        const drape = (1 - u) * sin(f * PI)
        const x = s * (edge * (u + open * (1 - u) * (0.764 + 0.151 * sin(f * 3.029))) + 0.016)
        const wave =
          sin(27 * u + 1.212 * f) * (0.024 + 0.134 * open) + 0.053 * sin(t * 1.958 + f * 2.13)
        const z = span + 0.043 + drape * wave
        attr.setXYZ(j * (n + 1) + i, x, y + 0.046 * open * drape, z)
      }
    }
    attr.needsUpdate = true
    smooth(geometry)
  }
  animate(1, 0)
  // This deforming mesh needs full-res dynamic bounds for ray tests.
  const stock = mesh.raycast
  mesh.raycast = function (ray, hits) {
    geometry.computeBoundingSphere()
    stock.call(mesh, ray, hits)
  }
  return animate
}
export function tent(parent: T.Group, parts: Models) {
  const base = new Craft(parent, 'Canvas bivouac', [-1.097, 0.046, -0.621])
  const r = sequence(573)
  const covering = new Craft(base.root, 'Flysheet')
  for (let j = -8; j <= 8; j++) {
    base.box([j * 0.194, 0.024, 0.021], [0.187, 0.103, 2.719], j % 2 ? pine : walnut, wood)
  }
  for (const s of [-1, 1]) {
    tarp(covering, s, r)
    for (const z of [-span, span]) {
      covering.rod([0.009 * s, peak - 0.008, z], [s * half, 0.456, z], 0.047, pine)
      covering.rod([0.023 * s, peak - 0.125, z], [s * (half - 0.034), 0.089, z], 0.022, walnut)
    }
    base.rod([s * 1.647, 0.08, -1.298], [s * 1.647, 0.064, 1.344], 0.049, bronze)
  }
  covering.rod([0, peak, -1.57], [0, peak, 1.612], 0.071, walnut)
  for (let j = 0; j < 20; j++)
    cap(covering, [0.021 * cos(j * 8), peak + 0.066, j * 0.133 - 1.27], [0.237, 0.166, 0.271])
  covering.part(
    panel(
      [0, peak, -span, -half, 0.481, -span, -half, 0, -span, half, 0, -span, half, 0.481, -span],
      [0, 1, 2, 0, 2, 3, 3, 4, 0],
    ),
    [0, 0, 0],
    [1, 1, 1],
    0xaf5925,
    cloth,
  )
  const flaps = [fly(covering.root, -1), fly(covering.root, 1)]
  const lamp = light(base.root, [0.189, 1.18, -0.149], 6.391, 3.489, 0xff9842)
  parts.piece('Outfit', base.root)
  for (let j = 0; j < 7; j++) {
    const a = (j * tau) / 7
    base.box([1.79 * cos(a), 0.02, 1.32 * sin(a)], [0.228, 0.068, 0.084], iron, mat.gold)
  }
  action(covering.build(), 'awning', 'Canvas awning')
  action(base.build(), 'awning', 'Tent')
  return {
    roof: covering.root,
    animate(open: number, t: number, lit: boolean) {
      flaps.forEach((fn) => fn(open, t))
      lamp.intensity = lit ? 6.393 + 0.366 * sin(3.113 * t) : 0.514
    },
  }
}
