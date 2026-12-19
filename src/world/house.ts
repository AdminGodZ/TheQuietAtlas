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
  sequence,
  sin,
  tau,
  type Point,
} from './craft'

const dark = 0x39221f,
  rim = 0x633c26
const timbers = [0x70432e, 0xa86e40, 0x905837, 0x634237, 0x8c5332]
function roof(h: Craft) {
  const rand = sequence(722)
  const tile = [0x314550, 0x47636b, 0x436473, 0x253947, 0x4d646b, 0x385058]
  const ridge = (x: number) => 4.42 + 0.24 * (x / 4.3) ** 6
  const height = (x: number, z: number) =>
    ridge(x) - 1.04 * z + 0.194 * z * z + (0.21 * (x / 4.3) ** 6 * z) / 2.65
  // Each pantile follows the same curved roof profile as the structural beams beneath.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 34; i++) {
      const x = -4.25 + 0.25 * i
      for (let j = 0; j < 10; j++) {
        const z = j * 0.265
        const p: number[] = [],
          idx: number[] = [],
          uv: number[] = []
        for (let row = 0; row < 3; row++) {
          const offset = row === 0 ? 0 : 0.29
          for (let k = 0; k <= 6; k++) {
            const xx = x + (0.25 * k) / 6,
              zz = z + offset
            p.push(
              xx,
              height(xx, zz) + 0.038 * cos((tau * k) / 6) + [0, 0.031, -0.024][row]!,
              side * (zz - (row === 2 ? 0.006 : 0)),
            )
            uv.push(k / 6, row)
            const n = row * 7 + k
            if (row && k) idx.push(n - 8, n - 1, n, n - 8, n, n - 7)
          }
        }
        if (side < 0) idx.reverse()
        h.part(
          panel(p, idx, uv),
          [0, 0, 0],
          [1, 1, 1],
          tile[Math.floor(rand() * tile.length)]!,
          mat.slate,
        )
      }
      const y = height(x, 2.65)
      h.rod([x, y, side * 2.63], [x, y, side * 2.69], 0.053, 0x58707b, mat.slate)
      h.rod([x, y, side * 2.69], [x, y, side * 2.702], 0.024, 0xa48353)
      if (i % 2 === 0) {
        h.box([x, y - 0.18, side * 2.43], [0.14, 0.17, 0.55], rim)
        h.box([x, y - 0.18, side * 2.71], [0.12, 0.15, 0.02], brass, mat.gold)
      }
    }
    for (let i = 0; i < 32; i++) {
      const x = -4.24 + i * 0.265,
        y = height(x, 2.65) - 0.097
      h.box([x + 0.133, y, side * 2.618], [0.279, 0.153, 0.117], dark, mat.wood, [
        0,
        0,
        (height(x + 0.265, 2.65) - height(x, 2.65)) / 0.265,
      ])
      h.box([x + 0.133, y - 0.008, side * 2.683], [0.275, 0.026, 0.014], brass, mat.gold, [
        0,
        0,
        (height(x + 0.265, 2.65) - height(x, 2.65)) / 0.265,
      ])
    }
    for (const x of [-4.21, -3.48, -2.55, -1.55, -0.55, 0.55, 1.55, 2.55, 3.48, 4.21]) {
      for (let i = 0; i < 9; i++) {
        const z0 = i * 0.285,
          z1 = z0 + 0.285
        const y0 = height(x, z0) - 0.25,
          y1 = height(x, z1) - 0.25
        h.box(
          [x, (y0 + y1) / 2, (side * (z0 + z1)) / 2],
          [0.18, 0.24, Math.hypot(y1 - y0, z1 - z0) + 0.045],
          dark,
          mat.wood,
          [side * Math.atan2(y0 - y1, z1 - z0), 0, 0],
        )
      }
    }
  }
  for (let i = 0; i < 32; i++) {
    const x = -4.48 + i * 0.28
    h.rod([x, ridge(x) + 0.07, 0], [x + 0.285, ridge(x + 0.285) + 0.07, 0], 0.145, 0x394855, mat.slate)
    h.rod([x, ridge(x) + 0.07, 0], [x + 0.024, ridge(x + 0.024) + 0.07, 0], 0.154, 0x776a52)
  }
  for (const s of [-1, 1]) {
    const x = s * 4.34
    h.ball([x, 4.85, 0], [0.14, 0.18, 0.14], brass, mat.gold)
    h.rod([x, 4.86, 0], [x, 5.22, 0], 0.099, brass, mat.gold, 0.003)
  }
}

function windowFrame(wall: T.Group, x: number, key: string, openers: T.Group[]) {
  const f = new Craft(wall, 'Lattice window', [x, 1.78, 0])
  const light = new T.MeshBasicMaterial({ color: 0xffab42, vertexColors: true, toneMapped: false })
  f.box([0, 0, 0.026], [1.12, 1.1, 0.062], 0xffffff, light)
  for (const s of [-1, 1]) {
    f.box([0, s * 0.537, 0.086], [1.29, 0.095, 0.18], rim)
    f.box([s * 0.561, 0, 0.085], [0.088, 1.06, 0.18], rim)
    f.box([0, s * 0.46, 0.1], [1.11, 0.025, 0.04], dark)
    const shutter = new Craft(f.root, 'Cedar shutter', [s * 0.6, 0, 0.122])
    for (let i = 0; i < 4; i++)
      shutter.box([-s * (0.08 + i * 0.144), 0, 0], [1.02, 0.139, 0.065], timbers[i]!, mat.wood, [
        0,
        0,
        PI / 2,
      ])
    for (const side of [-1, 1]) {
      shutter.box([-s * 0.29, side * 0.35, 0.042], [0.57, 0.07, 0.045], iron, mat.gold)
      shutter.box([-s * 0.29, side * 0.35, -0.042], [0.57, 0.07, 0.045], oak)
      shutter.rod([0, side * 0.35 - 0.08, 0.05], [0, side * 0.35 + 0.08, 0.05], 0.033, brass)
    }
    shutter.root.userData.side = s
    shutter.root.rotation.y = s * 2.91
    openers.push(shutter.build())
  }
  for (let i = -2; i <= 2; i++) f.box([i * 0.18, 0, 0.092], [0.032, 1.05, 0.052], dark)
  for (let i = -1; i <= 1; i++) f.box([0, 0.29 * i, 0.1], [1.1, 0.036, 0.042], dark)
  f.box([0, -0.598, 0.11], [1.39, 0.058, 0.29], oak)
  f.box([0, 0.65, 0.17], [1.47, 0.088, 0.5], dark, mat.wood, [0.17, 0, 0])
  const flare = radiance(f.root, [0, 0, 0.36], 3.13, 0xff8819, 0.69)
  const root = action(f.build(), key, 'Shutters')
  return { root, light, flare }
}

export function house(parent: T.Group) {
  const h = new Craft(parent, 'The boathouse'),
    rand = sequence(97841)
  const shutters: T.Group[][] = [],
    windows = []
  for (let side = 0; side < 4; side++) {
    const front = side === 0,
      end = side % 2 === 1
    const span = end ? 1.81 : 3.58
    const wall = new Craft(h.root, 'Cedar siding')
    wall.root.rotation.y = (side * PI) / 2
    wall.root.translateZ(end ? 3.58 : 1.81)
    const count = end ? 16 : 32
    for (let i = 0; i < count; i++) {
      const x = (((i + 0.5) / count) * 2 - 1) * span
      const bottom = front && Math.abs(x) < 1.03 ? 1.5 + Math.sqrt(Math.max(0, 1.12 ** 2 - x * x)) : 0.41
      const top = end ? 4.35 - 0.993 * Math.abs(x) + 0.195 * x * x : 3.01
      wall.box(
        [x, (bottom + top) / 2, -0.082],
        [top - bottom, (span * 2) / count - 0.006, 0.129],
        timbers[Math.floor(rand() * 5)]!,
        mat.wood,
        [0, 0, PI / 2],
      )
    }
    for (const s of [-1, 1]) {
      const x = s * (span - 0.05)
      wall.box([x, 1.73, 0.003], [2.58, 0.2, 0.18], dark, mat.wood, [0, 0, PI / 2])
      wall.box([x, 0.65, 0.016], [0.24, 0.32, 0.2], iron, mat.gold)
      for (const y of [0.53, 0.78, 2.47, 2.72])
        wall.box([x, y, 0.026], [0.26, 0.051, 0.239], brass, mat.gold)
      if (!end) {
        wall.box([s * 1.265, 1.67, 0.038], [2.46, 0.133, 0.17], dark, mat.wood, [0, 0, PI / 2])
        wall.box([s * 2.395, 0.87, 0.01], [2.32, 0.113, 0.114], dark)
        wall.box([s * 2.395, 0.575, 0.01], [2.32, 0.2, 0.114], rim)
      }
    }
    for (const y of [2.72, 2.94]) wall.box([0, y, 0], [2 * span + 0.3, 0.15, 0.24], dark)
    if (end) {
      for (let i = 0; i < 8; i++) wall.box([0, 3.13 + i * 0.111, 0], [2.8 - i * 0.33, 0.086, 0.09], rim)
      wall.ring([0, 3.38, 0.074], 0.29, 0.05, brass)
      for (const s of [-1, 1])
        wall.box([s * 0.8, 3.41, 0.128], [1.94, 0.122, 0.12], dark, mat.wood, [0, 0, -0.55 * s])
    }
    if (side !== 1) {
      for (const x of end ? [0] : [-2.34, 2.34]) {
        const moving: T.Group[] = []
        windows.push(windowFrame(wall.root, x, 'shutter-' + shutters.length, moving))
        shutters.push(moving)
      }
    }
    if (side === 2)
      for (let i = 0; i < 3; i++) wall.box([0, 0.82 + i * 0.26, 0.09], [2.52, 0.16, 0.17], dark)
    wall.build()
  }
  roof(h)
  // A shallow attic seals the eaves when looking up from the water.
  h.box([0, 2.98, 0], [7.54, 0.14, 4.35], dark)
  h.box([0, 0.34, 0], [7.23, 0.28, 3.78], dark)
  for (const z of [-1.76, 1.76]) h.box([0, 2.907, z], [7.95, 0.297, 0.3], dark)
  for (const x of [-3.55, 3.55]) h.box([x, 2.87, 0], [0.22, 0.27, 4.6], dark)
  // Deep bronze surround, wooden circular door and free-swinging knocker.
  const pivot: Point = [-1.015, 1.5, 1.915]
  h.ring([0, 1.5, 1.86], 1.076, 0.127, dark, mat.wood)
  h.ring([0, 1.5, 1.947], 1.021, 0.062, brass)
  h.ring([0, 1.5, 1.915], 1.17, 0.019, 0xa57f59)
  h.box([0, 0.496, 2.052], [1.73, 0.06, 0.52], 0x6d6050, mat.stone)
  const gate = new Craft(h.root, 'Round door', pivot)
  gate.rod([1.015, 0, -0.045], [1.015, 0, 0.025], 0.992, dark, mat.wood, 0.992, 64)
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.15
    gate.box(
      [1.015 + x, 0, 0.034],
      [Math.sqrt(0.975 ** 2 - x * x) * 2, 0.142, 0.048],
      timbers[(i + 6) % 5]!,
      mat.wood,
      [0, 0, PI / 2],
    )
  }
  gate.ring([1.015, 0, 0.054], 0.918, 0.048, 0x3b302a)
  for (let i = 0; i < 28; i++) {
    const t = (i * tau) / 28
    gate.ball([1.015 + cos(t) * 0.918, sin(t) * 0.918, 0.097], [0.026, 0.026, 0.02], brass, mat.gold)
  }
  for (const s of [-1, 1]) {
    gate.box([0.56, s * 0.497, 0.062], [0.719, 0.093, 0.053], iron, mat.gold)
    for (let j = 0; j < 4; j++)
      gate.ball([0.29 + j * 0.16, s * 0.497, 0.095], [0.022, 0.022, 0.02], brass, mat.gold)
  }
  gate.rod([1.015, 0, 0.056], [1.015, 0, 0.158], 0.159, brass, mat.gold, 0.11)
  gate.ring([1.015, 0, 0.156], 0.09, 0.018, 0xffcf78)
  gate.ball([1.015, 0, 0.19], [0.057, 0.06, 0.055], brass, mat.gold)
  const knocker = new Craft(gate.root, 'Knocker', [1.015, 0, 0.221])
  knocker.ring([0, -0.142, 0], 0.144, 0.028, 0xf5b75c)
  knocker.build()
  const door = action(gate.build(), 'door', 'Door knocker')
  const shrine = new Craft(h.root, 'Star chamber', [0, 1.5, 1.62])
  shrine.rod([0, 0, -0.3], [0, 0, 0], 1.11, 0x081e30, mat.glow, 1.11, 48)
  for (let i = 0; i < 120; i++) {
    const t = rand() * tau,
      r = rand() ** 0.5 * 0.97,
      s = rand() * 0.013
    shrine.ball([cos(t) * r, sin(t) * r, 0.009], [s, s, s], 0xffebc1, mat.glow)
  }
  for (const r of [0.36, 0.62, 0.88]) shrine.ring([0, 0, 0.016], r, 0.007, 0xe9ab57, mat.glow)
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? 0.335 : 0.773,
      t = (i * tau) / 8
    shrine.rod([0, 0, 0.05], [cos(t) * r, sin(t) * r, 0.05], 0.061, 0xffdb84, mat.glow, 0.002)
  }
  shrine.ball([0, 0, 0.078], [0.13, 0.13, 0.1], 0xfff7bc, mat.glow)
  radiance(shrine.root, [0, 0, 0.11], 2.79, 0xff9b2f, 0.88)
  shrine.build()
  h.build()
  return { door, knocker: knocker.root, shutters, windows }
}
