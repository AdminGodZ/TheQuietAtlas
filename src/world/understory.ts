import * as T from 'three'
import { Craft, mat, panel, sequence, sin, cos, v, PI, tau, type Point } from './craft'

// Bent, tapered blade with a pale ridge. Color varies along each blade rather
// than using the same value for the shaded roots and the tips.
export const blade = panel(
  [-0.15, 0, 0, 0.15, 0, 0, -0.41, 0.03, 0.53, 0.41, 0.035, 0.53, 0, 0.119, 0.45, 0, -0.19, 1],
  [0, 2, 4, 0, 4, 1, 1, 4, 3, 2, 5, 4, 3, 4, 5],
)
blade.setAttribute(
  'color',
  new T.Float32BufferAttribute(
    [
      0.16, 0.21, 0.09, 0.15, 0.21, 0.085, 0.67, 0.75, 0.6, 0.62, 0.66, 0.5, 0.97, 1, 0.87, 1.45, 1.31,
      0.9,
    ],
    3,
  ),
)
export const tuft = panel(
  [0, 0, 0, 0.07, 0.49, 0.03, -0.065, 0.48, 0.011, -0.04, 0.91, 0.42],
  [0, 1, 2, 1, 3, 2],
)
tuft.setAttribute(
  'color',
  new T.Float32BufferAttribute(
    [0.13, 0.17, 0.09, 0.54, 0.61, 0.4, 0.58, 0.67, 0.49, 1.5, 1.36, 1.09],
    3,
  ),
)
const bud = new T.IcosahedronGeometry(1, 0)
const pod = new T.DodecahedronGeometry(1)
const greens = [0xa1af36, 0x778e2e, 0x556f1b, 0x687c1a, 0x9aae42, 0xacb440, 0x547025, 0x476622, 0x7b9528]
const fern = [0x32642b, 0x5c8b29, 0xabbb3a, 0x668f27, 0x44680e]

export function understory(parent: T.Group, home: boolean) {
  const rng = sequence(home ? 1727 : 8831)
  const plants = new Craft(parent, 'Moss, maidenhair and starflowers', [0, 0, 0], true)
  const pick = (colors: number[]) => colors[Math.floor(rng() * colors.length)]!
  const tint = () => new T.Color(pick(greens)).multiplyScalar(0.55 + rng() * 0.67)
  const stem = (p: Point, end: Point, r: number) =>
    plants.rod(p, end, r, 0x586126, mat.paint, r * 0.55, 4)
  function flowers(x: number, y: number, z: number, height: number) {
    const tip: Point = [x + (rng() - 0.5) * height, y + height, z + height * (rng() - 0.5)]
    stem([x, y, z], tip, 0.005)
    const color = rng() > 0.16 ? 0xfff1c1 : 0xff9c24
    const w = 0.019 + rng() * 0.016
    for (let k = 0; k < 5; k++) {
      const a = (tau * k) / 5
      plants.part(
        bud,
        [tip[0] + w * 0.74 * sin(a), tip[1], tip[2] + w * 0.74 * cos(a)],
        [w * 0.6, w * 0.4, w * 0.72],
        color,
        mat.leaf,
        [0, a, 0.2],
      )
    }
    plants.part(bud, [tip[0], tip[1] + 0.009, tip[2]], [0.012, 0.014, 0.012], 0xffbb18, mat.glow)
  }
  function frond(x: number, y: number, z: number, scale: number) {
    const a = tau * rng(),
      u = cos(a),
      v = sin(a)
    const point = (f: number): Point => [
      x + scale * u * f,
      y + scale * (1.34 * f - 0.96 * f * f),
      z + scale * v * f,
    ]
    let prev = point(0)
    const color = pick(fern)
    for (let i = 1; i < 9; i++) {
      const f = i / 8,
        at = point(f)
      stem(prev, at, 0.006)
      for (const sign of [-1, 1]) {
        const l = scale * (0.058 + 0.174 * sin(f * PI))
        plants.part(blade, at, [l * 0.48, l, l], color, mat.leaf, [
          -0.35,
          PI / 2 - a + sign * 1.09,
          0.05,
        ])
      }
      prev = at
    }
  }
  function patch(x: number, y: number, z: number, scale: number, density: number) {
    const r = scale * (0.24 + 0.21 * rng())
    plants.part(pod, [x, y - 0.026, z], [r * 0.35, 0.088 * scale, r * 0.32], tint(), mat.leaf, [
      0,
      rng(),
      0,
    ])
    for (let j = 0; j < density; j++) {
      const a = tau * rng(),
        d = r * rng() ** 0.67
      const l = scale * (0.091 + 0.32 * rng()) * (1.17 - (0.4 * d) / r)
      const px = x + cos(a) * d,
        pz = z + sin(a) * d
      plants.part(tuft, [px, y - 0.043, pz], [l * 0.66, l, l], tint(), mat.leaf, [
        rng() * 0.57,
        a,
        rng() - 0.5,
      ])
      if (j < 2 && rng() > 0.76) flowers(px, y, pz, scale * (0.18 + 0.38 * rng()))
    }
  }
  // Sample the actual stone surfaces. Grass roots sit on the triangular faces
  // regardless of irregular rock shapes, mirrored geometry and stair placement.
  parent.updateMatrixWorld(true)
  const a = v(),
    b = v(),
    c = v(),
    ab = v(),
    ac = v(),
    n = v(),
    p = v()
  parent.traverse((o) => {
    if (!(o instanceof T.Mesh) || o.material !== mat.stone) return
    const g = o.geometry as T.BufferGeometry
    const idx = g.index!,
      pos = g.getAttribute('position')
    for (let i = 0; i < idx.count; i += 3) {
      a.fromBufferAttribute(pos, idx.getX(i)).applyMatrix4(o.matrixWorld)
      b.fromBufferAttribute(pos, idx.getX(i + 1)).applyMatrix4(o.matrixWorld)
      c.fromBufferAttribute(pos, idx.getX(i + 2)).applyMatrix4(o.matrixWorld)
      if (Math.max(a.y, b.y, c.y) < 0.1 || Math.min(a.y, b.y, c.y) > 1.23) continue
      ab.subVectors(b, a)
      ac.subVectors(c, a)
      n.crossVectors(ab, ac)
      const area = n.length() * 0.5
      if (Math.abs(n.y) < area * 0.81) continue
      const count = Math.floor(area * 17 + rng())
      for (let j = 0; j < count; j++) {
        const u = rng(),
          w = rng() * (1 - u)
        p.copy(a).addScaledVector(ab, u).addScaledVector(ac, w)
        const { x, y, z } = p
        if (y < 0.1 || y > 1.22) continue
        if (home) {
          if (
            Math.hypot(x + 0.58, z + 0.2) < 2.61 ||
            (z > 2 && Math.abs(x + 0.58) < 1.19) ||
            (x < -2.2 && z > 1 && Math.abs(z + 0.2 + (x + 0.58) * 0.76) < 0.42)
          )
            continue
        } else if ((Math.abs(x) < 3.58 && z > -1.9) || (x > 3.59 && z > -2 && z < 0.88)) continue
        const s = 0.46 + rng() * 0.69
        patch(x, y, z, s, 26)
        if (rng() < 0.135) frond(x, y, z, 0.47 + rng() * 0.39)
      }
    }
  })
  function trail(x: number, y: number, z: number, length: number, theta: number) {
    const t0 = tau * rng()
    let prev: Point = [x, y, z]
    for (let d = 0.062; d < length; d += 0.062) {
      const sway = 0.05 * sin(5 * d + t0) + 0.026 * sin(9 * d + t0)
      const at: Point = [x + cos(theta) * sway, y - d, z - sin(theta) * sway]
      stem(prev, at, 0.008)
      for (let j = 0; j < 3; j++) {
        const l = (0.063 + 0.127 * rng()) * (1 - (0.51 * d) / length)
        plants.part(blade, at, [l * 0.81, l, l], tint(), mat.leaf, [
          0.36 + rng(),
          theta + 2.03 * j + rng(),
          0.3,
        ])
      }
      prev = at
    }
  }
  if (home) {
    for (let i = 0; i < 170; i++) {
      const angle = tau * rng()
      if (Math.abs(sin(angle)) < 0.42 && cos(angle) > 0) continue
      const d = 2.56 + rng() * 0.22,
        px = -0.58 + d * sin(angle),
        pz = -0.2 + d * cos(angle)
      if (sin(angle * 7) + 0.81 * cos(angle * 4) < 0.34) continue
      patch(px, 3.55, pz, 0.68, 21)
      if (rng() < 0.51)
        trail(
          -0.58 + 2.857 * sin(angle),
          3.55,
          -0.2 + 2.857 * cos(angle),
          0.35 + rng() ** 2 * 1.28,
          angle,
        )
    }
  } else {
    for (const center of [-3.92, -3.71, -3.21, -2.68, -1.7, 1.42, 2.82, 3.77, 4.05]) {
      for (let j = 0; j < 22; j++) {
        const x = center + (rng() - 0.5) * 0.52,
          d = 2.66 - 1.31 * rng() ** 2
        const y = roofHeight(x, d)
        patch(x, y + 0.01, d, 0.42 + rng() * 0.41, 31)
        if (j % 6 === 0) trail(x, roofHeight(x, 2.66), 2.71, 0.36 + rng() ** 1.66 * 1.22, 0)
      }
    }
    for (let i = 0; i < 145; i++) {
      const x = rng() * 8.25 - 4.125
      if (Math.abs(x) < 1.12) continue
      patch(x, 0.504, 2.04, 0.44 + rng() * 0.68, 23)
    }
    for (let i = 0; i < 90; i++) {
      const x = (rng() - 0.5) * 10.55
      if (Math.abs(x) < 0.43 || Math.abs(x) > 4.91) continue
      const z = 3.46 + rng() * 0.14
      patch(x, 0.463, z, 0.26 + rng() * 0.23, 13)
      if (rng() > 0.75) trail(x, 0.46, 3.65, 0.16 + rng() * 0.24, 0)
    }
  }
  const cover = plants.build()
  cover.traverse((obj) => {
    obj.raycast = () => {}
  })
  return cover
}

export const roofHeight = (x: number, z: number) =>
  4.42 +
  0.24 * (x / 4.3) ** 6 -
  1.04 * z +
  0.194 * z * z +
  (0.21 * (x / 4.3) ** 6 * z) / 2.65 +
  0.038 * cos(tau * 4 * x) +
  0.016

// Slender segmented stems and alternating sprays around the far bank.
export function bamboo(root: T.Group, home: boolean) {
  const rnd = sequence(223)
  const grove = new Craft(root, 'Bamboo thicket', [0, 0, 0], true)
  const beds = home
    ? [
        [-2.75, -2.67, 4.54],
        [2.1, -2.85, 3.7],
        [4.76, -0.58, 3.25],
      ]
    : [
        [-5.866, -2.291, 4.761],
        [3.285, -3.274, 5.936],
        [3.051, -3.319, 5.209],
        [1.771, -3.188, 4.17],
        [-6.169, -1.144, 2.172],
      ]
  for (const bed of beds) {
    const [x0, z0, height] = bed as Point
    for (let j = 0; j < 7; j++) {
      const x = x0 + (rnd() - 0.5) * 1.09,
        z = z0 + (rnd() - 0.5) * 0.89
      const lean = (x < 0 ? -1 : 1) * (0.27 + rnd() * 1.56),
        slant = rnd() - 0.48
      const h = height * (0.6 + 0.53 * rnd()),
        thickness = 0.021 + rnd() * 0.034
      const pos = (s: number): Point => [x + lean * s ** 1.38, 0.09 + s * h, z + slant * s]
      for (let k = 0; k < 11; k++) {
        const a = pos(k / 11),
          b = pos((k + 1) / 11),
          r = thickness * (1 - 0.064 * k)
        grove.rod(a, b, r, 0x596124, mat.paint, r * 0.951, 6)
        grove.rod(b, [b[0], b[1] + 0.031, b[2]], r * 1.09, 0xae9e46, mat.paint, r * 1.2, 6)
        if (k < 3 || rnd() < 0.2) continue
        const t = rnd() * tau
        for (let m = 0; m < 2; m++) {
          const angle = t + m * PI,
            span = 0.22 + 0.45 * rnd()
          const end: Point = [b[0] + sin(angle) * span, b[1] + span * 0.6, b[2] + cos(angle) * span]
          grove.rod(b, end, 0.011, 0x6a7228, mat.paint, 0.004, 4)
          for (let n = 0; n < 12; n++) {
            const u = 0.29 + 0.68 * rnd(),
              l = 0.16 + 0.26 * rnd()
            const at: Point = [
              b[0] + sin(angle) * span * u,
              b[1] + span * 0.6 * u,
              b[2] + cos(angle) * span * u,
            ]
            grove.part(
              blade,
              at,
              [l * 0.176, l, l],
              greens[Math.floor(rnd() * greens.length)]!,
              mat.leaf,
              [-0.89 + rnd() * 1.51, angle + 2.63 * (rnd() - 0.5), rnd() - 0.5],
            )
          }
        }
      }
    }
  }
  grove.build().traverse((o) => {
    o.raycast = () => {}
  })
}
