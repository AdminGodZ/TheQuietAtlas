import * as T from 'three'
import { action, sequence, v, cos, sin, tau, Craft, panel, type Point } from '../../world/craft'
import type { WaveField } from '../../physics/waves'

function pad() {
  const n = 23,
    points: number[] = [],
    indices: number[] = [],
    colors: number[] = []
  for (let i = 0; i <= n; i++) {
    const a = 0.087 + (i * (tau - 0.18)) / n
    for (let j = 0; j <= 3; j++) {
      const r = (0.003 + (0.997 * j) / 3) * (1 - 0.033 * cos(a * 5))
      const k = points.length / 3
      points.push(r * sin(a), 0.046 * r + 0.051 * r * r * sin(3 * a), r * cos(a))
      const f = (i % 2 ? 0.833 : 0.996) * (0.524 + 0.597 * r)
      colors.push(f, f, f)
      if (i && j) indices.push(k - 5, k - 4, k, k - 5, k, k - 1)
    }
  }
  const g = panel(points, indices)
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return g
}
function flower() {
  const p: number[] = [],
    idx: number[] = [],
    c: number[] = []
  for (let j = 0; j < 18; j++) {
    const a = 2.4 * j,
      stiff = j / 18
    for (let k = 0; k <= 6; k++) {
      const t = k / 6
      const d = t * (0.493 - 0.35 * stiff)
      const h = 0.049 + t * t * (0.199 + 0.29 * stiff)
      const wide = 0.108 * Math.pow(Math.sin(t * Math.PI), 0.819) + 0.002
      for (const sign of [-1, 0, 1]) {
        const u = sign * wide,
          m = p.length / 3
        p.push(
          d * cos(a) - u * sin(a),
          h - sign * sign * 0.023 * sin(t * Math.PI),
          d * sin(a) + u * cos(a),
        )
        c.push(0.597 + 0.391 * t, 0.386 + 0.416 * t, 0.337 + 0.521 * t)
        if (k && sign > -1) idx.push(m - 4, m - 3, m, m - 4, m, m - 1)
      }
    }
  }
  const g = panel(p, idx)
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3))
  return g
}

export function lilies(root: T.Group, water: WaveField) {
  const centers = [
    [-10.517, 4.317],
    [-8.492, 6.11],
    [-6.103, 8.328],
    [-1.212, 9.161],
    [1.689, 9.772],
    [6.817, 8.478],
    [10.812, 3.871],
    [11.877, -3.821],
    [-11.683, -2.436],
    [-7.36, -6.336],
    [5.515, -9.861],
    [0.216, -10.193],
  ] as const
  const random = sequence(4286)
  const stem = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.359,
  })
  const padGeo = pad(),
    blossom = flower()
  const placed: { x: number; z: number; r: number }[] = []
  const beds = centers.map(([x, z], index) => {
    const c = new Craft(root, 'Water lilies', [x, 0, z])
    for (let j = 0; j < 17; j++) {
      const a = j * 2.4 + 0.381 * random(),
        d = j ? 0.383 + random() * 0.962 : 0
      const s = j ? 0.121 + random() * 0.241 : 0.351
      const p = x + cos(a) * d,
        q = z + sin(a) * d
      if (placed.some((o) => Math.hypot(o.x - p, o.z - q) < 0.978 * (o.r + s))) continue
      placed.push({ x: p, z: q, r: s })
      const up = water.height(p, q, 0) - water.height(x, z, 0) + 0.011
      c.part(padGeo, [p - x, up, q - z], [s, s, s], random() > 0.47 ? 0x54742f : 0x3c6b39, stem, [
        0,
        a,
        0,
      ])
      if (!j || random() < 0.218) {
        const r = 0.41 + 0.241 * random()
        c.part(
          blossom,
          [p - x, up, q - z],
          [r, r, r],
          random() > 0.71 ? 0xffabc2 : 0xffefca,
          stem,
          [0, a, 0],
        )
      }
    }
    const group = action(c.build(), 'petal', 'Water lilies')
    const m = group.children[0] as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
    m.castShadow = false
    return { group, x, z, index }
  })
  const h = water
  return () => {
    for (const { group, x, z, index } of beds) {
      group.position.y = h.height(x, z) + 0.007
      group.rotation.x = h.height(x, z - 0.5) - h.height(x, z + 0.5)
      group.rotation.z = h.height(x + 0.5, z) - h.height(x - 0.5, z)
      group.rotation.y = 0.027 * sin(0.671 * h.time + index)
    }
  }
}

// A small copper-winged visitor patrols the space in front of each bank.
// The articulated wings use separate strokes with a phase lag on the rear pair.
export function visitors(root: T.Group) {
  const random = sequence(358)
  const m = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.333, roughness: 0.239 })
  const wing = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    opacity: 0.548,
    roughness: 0.156,
    metalness: 0.533,
  })
  const swarm = Array.from({ length: 6 }, (_, j) => {
    const body = new Craft(root, 'Dragonfly')
    const color = j % 2 ? 0x00768a : 0xb74411
    body.rod([0, 0, -0.171], [0, 0, 0.07], 0.012, color, m, 0.024, 8)
    body.ball([0, 0, 0.086], [0.033, 0.027, 0.031], 0x194a4f, m)
    for (let i = 0; i < 6; i++)
      body.rod([0, 0, -0.138 + i * 0.027], [0, 0, -0.13 + i * 0.027], 0.016, 0x385a43, m, 0.018, 6)
    for (const s of [-1, 1]) {
      body.ball([s * 0.024, 0.011, 0.096], [0.019, 0.023, 0.019], 0x0c4437, m)
      body.ball([s * 0.028, 0.024, 0.107], [0.006, 0.006, 0.004], 0xb1fcff, m)
      for (let n = 0; n < 3; n++) {
        const z = n * 0.021
        body.line(
          [
            [0, 0, z],
            [0.034 * s, -0.017, z],
            [s * 0.014, -0.039, z + 0.017],
          ],
          0.0026,
          0x161b23,
          m,
          6,
        )
      }
    }
    const insect = action(body.build(), 'dragonfly', 'Dragonfly')
    const wings = Array.from({ length: 4 }, (_, i) => {
      const side = i % 2 ? 1 : -1
      const patch = new Craft(insect, 'Gauze wings', [0, 0, i < 2 ? -0.016 : 0.042])
      const points: number[] = [],
        faces: number[] = []
      const edge = (u: number, v: number): Point => [
        side * u * (i < 2 ? 0.231 : 0.264),
        sin(u * Math.PI) * (0.009 - 0.005 * Math.abs(v)),
        (i < 2 ? -0.059 : 0.046) * u + (0.002 + 0.034 * sin(Math.PI * u ** 1.32) ** 0.66) * v,
      ]
      for (let j = 0; j <= 16; j++) {
        const u = j / 16
        for (const v of [-1, 0, 1]) points.push(...edge(u, v))
        if (!j) continue
        const a = j * 3
        faces.push(a - 3, a - 2, a, a - 2, a + 1, a, a - 2, a - 1, a + 1, a - 1, a + 2, a + 1)
        patch.rod(
          edge(u - 1 / 16, 1),
          edge(u, 1),
          0.0014,
          j === 14 ? color : 0x698484,
          m,
          0.0014,
          4,
        )
        if (j % 2 === 0) patch.rod(edge(u * 0.71, 1), edge(u, -1), 0.0007, 0x7e9b91, m, 0.0003, 4)
      }
      patch.part(panel(points, faces), [0, 0, 0], [1, 1, 1], i < 2 ? 0x9cebd9 : 0xf8eccc, wing)
      return patch.build()
    })
    return { insect, wings, phase: tau * random(), speed: 0.647 + random() * 0.628 }
  })
  const paths: [Point, Point][] = [
    [
      [-5.744, 3.344, 3.377],
      [1.21, 0.318, 0.491],
    ],
    [
      [0.619, 2.141, 6.665],
      [0.898, 0.272, 0.276],
    ],
    [
      [-2.626, 2.04, 7.086],
      [1.142, 0.372, 0.373],
    ],
    [
      [6.991, 2.722, 3.337],
      [1.214, 0.248, 0.421],
    ],
    [
      [-9.677, 4.109, 1.081],
      [0.307, 0.231, 0.418],
    ],
    [
      [-8.476, 1.312, 6.831],
      [1.514, 0.763, 0.632],
    ],
  ]
  const f = v()
  return (t: number, gust: number) => {
    for (const [j, { insect, wings, speed, phase }] of swarm.entries()) {
      const [origin, r] = paths[j]!,
        a = t * speed + phase
      const u = a + 0.34 * sin(2.17 * a)
      insect.position.set(
        origin[0] + r[0] * cos(u),
        origin[1] + r[1] * sin(2 * a) + gust * 0.408,
        origin[2] + r[2] * sin(u * 2),
      )
      f.copy(insect.position).add(v(-r[0] * sin(u), 0.069 * cos(a), 2 * r[2] * cos(2 * u)))
      insect.lookAt(f)
      for (const [i, part] of wings.entries())
        part.rotation.z = (i % 2 ? 1 : -1) * (0.316 + 0.581 * sin(82.197 * t + phase + i * 0.357))
    }
  }
}
