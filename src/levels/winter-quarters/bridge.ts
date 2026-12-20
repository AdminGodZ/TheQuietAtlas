import * as T from 'three'
import { Craft, action, mat, sequence, sin, cos, PI, tau, type Point } from '../../world/craft'
import { height } from './terrain'
import {
  cap,
  bronze,
  brass,
  iron,
  walnut,
  pine,
  wood,
  icicle,
  white,
  snow,
  strut,
  oxblood,
  ivory,
} from './atelier'
import { lantern } from './lantern'
import { Suspension } from './mechanics'

const rope = 0x987352
export const crossing = -3.259
const deck = 2.874
export function bridge(root: T.Group) {
  const h = new Craft(root, 'The washed-out bridge', [0, deck, crossing])
  const random = sequence(9222)
  for (const side of [-1, 1]) {
    const z = side * 0.672
    for (const [index, x] of [2.553, 2.832, 5.774, 6.981].entries()) {
      const base = Math.min(0.025, height(x, crossing + z) - 0.273)
      h.rod([x, base - deck, z], [x, 1.022, z], 0.091, walnut, wood, 0.079, 9)
      cap(h, [x, 1.049, z], [0.153, 0.126, 0.146])
      for (const p of [-0.13, 0.686, 0.924]) {
        for (let j = 0; j < 3; j++)
          h.ring([x, p + j * 0.031, z], 0.098, 0.023, p < 0 ? iron : rope, mat.wood, [PI / 2, 0, 0])
      }
      const s = index % 2 === 0 ? 1 : -1
      strut(h, [x, -1.343, z], [x + s * (index < 2 ? 0.237 : 0.841), -0.164, z], 0.137, 0.147, pine)
      h.box([x, -0.251, z], [0.176, 0.165, 0.189], iron, mat.gold)
      h.rod([x, -0.244, z], [x, -0.244, z + side * 0.157], 0.051, brass, mat.gold, 0.051, 6)
    }
    for (const [x, w] of [
      [2.943, 1.057],
      [6.217, 2.184],
    ] as const) {
      h.box([x, -0.151, z], [w, 0.19, 0.142], walnut)
      h.box([x, -0.216, z], [w, 0.036, 0.153], bronze, mat.gold)
    }
    // Catenary profile under its own weight between surviving posts.
    for (const [x1, x2] of [
      [2.553, 2.832],
      [5.747, 6.99],
    ] as const) {
      const a = 1.611
      for (let j = 0; j < 2; j++) {
        const path: Point[] = Array.from({ length: 13 }, (_, i) => {
          const u = i / 12,
            half = 0.5 * (x2 - x1)
          return [
            x1 + u * 2 * half,
            0.943 - j * 0.334 + a * (Math.cosh(((2 * u - 1) * half) / a) - Math.cosh(half / a)),
            z,
          ]
        })
        h.line(path, 0.031, rope, wood, 18)
      }
    }
    for (let i = 0; i < 3; i++) {
      h.line(
        [
          [2.792, 0.914 - i * 0.027, z],
          [2.863, 0.639 - i * 0.031, z],
          [3.129, 0.351 - i * 0.056, z + 0.027 * i],
          [3.324, -0.124 - i * 0.041, z + i * 0.023],
        ],
        0.016,
        rope,
        wood,
      )
      h.line(
        [
          [5.752, 0.941 - i * 0.029, z],
          [5.596, 0.524 - i * 0.021, z],
          [5.227, 0.124 - i * 0.042, z],
          [5.147, -0.124 - i * 0.054, z + 0.044 * i],
        ],
        0.016,
        rope,
        wood,
      )
    }
    for (let i = 0; i < 6; i++) {
      const x = 3.236 + random() * 0.108
      h.rod(
        [x, -0.151, z],
        [x + 0.161 + random() * 0.27, -0.124 - random() * 0.173, z + random() * 0.097],
        0.043,
        0xc38958,
        wood,
        0.001,
        4,
      )
    }
  }
  for (const [x1, n] of [
    [2.541, 5],
    [5.18, 10],
  ] as const) {
    for (let i = 0; i < n; i++) {
      const x = x1 + 0.224 * i
      const y = (random() - 0.5) * 0.041
      h.box(
        [x, y, 0],
        [1.598, 0.116, 0.216],
        i % 2 ? pine : 0x754535,
        wood,
        [0, PI / 2, (random() - 0.5) * 0.043],
        true,
      )
      for (const s of [-1, 1]) {
        h.rod([x, 0.052 + y, s * 0.578], [x, 0.077 + y, s * 0.578], 0.017, iron)
        if (random() > 0.46)
          icicle(h, [x, -0.041, s * 0.799], 0.206 + random() * 0.477, 0.043 + random() * 0.031)
        cap(
          h,
          [x, 0.091 + y, s * (0.546 + random() * 0.188)],
          [0.171, 0.052 + random() * 0.131, 0.18 + random() * 0.136],
        )
      }
      if (i % 3 === 0) h.box([x, 0.069, 0], [0.196, 0.016, 0.496], 0x81a0b3, snow)
    }
  }
  for (let j = 0; j < 11; j++) {
    const x = 7.278 + j * 0.113,
      y = -0.141 * j,
      z = 0.076 + 0.188 * j
    h.box([x, y, z], [1.691, 0.13, 0.28], j % 3 ? pine : walnut, wood, [0, -0.513, 0])
    cap(h, [x + 0.622, y + 0.083, z + 0.279], [0.28, 0.063, 0.15])
    if (j % 3 === 0)
      h.rod([x - 0.574, y - 0.012, z - 0.322], [x - 0.574, y + 0.767, z - 0.322], 0.046, bronze)
  }
  h.rod([6.704, 0.767, -0.246], [7.721, -0.501, 1.446], 0.036, brass)
  for (const side of [-1, 1]) {
    const k = side * 0.475
    strut(
      h,
      [7.246 + k, -0.196, 0.047 + k * 0.428],
      [8.444 + k, -1.715, 2.087 + k * 0.428],
      0.169,
      0.162,
      walnut,
    )
  }
  // Scraps of an old painted safety rail hang at the broken edge.
  for (let j = 0; j < 8; j++) {
    const x = 2.689 + 0.088 * j
    h.box(
      [x, 0.318, 0.656],
      [0.072, 0.133, 0.043],
      j % 2 ? ivory : oxblood,
      mat.paint,
      [0, 0, -0.251],
    )
  }
  h.rod([2.719, 0.179, 0.656], [3.354, 0.438, 0.656], 0.022, iron)

  const signal = new Craft(root, 'Pole light', [5.774, deck + 0.965, crossing + 0.661])
  signal.rod([0, -0.044, 0], [0, 1.158, 0], 0.034, iron)
  signal.rod([0.069, 1.161, 0], [-0.522, 1.161, 0], 0.029, bronze)
  signal.rod([0, 0.775, 0], [-0.271, 1.159, 0], 0.019, brass)
  signal.ball([0, 1.197, 0], [0.058, 0.065, 0.058], brass, mat.gold)
  const glow = lantern(signal.root, [-0.436, 1.142, 0], 1.014, 'lamp-bridge', 4.281)
  action(signal.build(), 'lamp-bridge', 'Pole light')
  const physics = new Suspension()
  // Two outboard iron straps carry the axle beyond the damaged span.
  // The crank clears the posts at both swing limits, even when the lamp
  // swings in phase with the boards.
  const fork = 4.694
  for (const s of [-1, 1]) {
    const z = 0.848 * s
    strut(h, [fork, -0.171, z], [5.796, -0.171, z], 0.119, 0.119, walnut)
    strut(h, [fork + 0.023, -0.172, z], [5.778, -0.761, 0.676 * s], 0.076, 0.079, iron)
    h.ring([fork, -0.171, z], 0.083, 0.02, brass)
    h.rod([fork, -0.171, z + 0.09 * s], [fork, -0.171, 0.712 * s], 0.034, iron)
    h.rod(
      [fork, -0.171, z + 0.061 * s],
      [fork, -0.171, z + 0.083 * s],
      0.048,
      brass,
      mat.gold,
      0.048,
      6,
    )
    h.line(
      [
        [5.754, 0.947, 0.676 * s],
        [5.559, 0.358, s * 0.78],
        [fork + 0.395, 0.154, s * 0.832],
        [fork, -0.151, z],
      ],
      0.023,
      rope,
      wood,
    )
  }
  action(h.build(), 'bridge', 'Old crossing')
  const timber = new Craft(root, 'Suspended boards', [fork, deck - 0.171, crossing])
  for (const s of [-1, 1]) {
    timber.rod([0, 0, 0.554 * s], [0, -physics.l1, 0.554 * s], 0.036, rope, wood)
    timber.ring([0, 0, 0.554 * s], 0.075, 0.024, bronze)
  }
  timber.rod([0, 0, -0.707], [0, 0, 0.707], 0.071, bronze)
  for (let j = 0; j < 6; j++) {
    if (j === 3) continue
    const y = -0.193 - 0.226 * j
    timber.box([0, y, 0], [0.079, 0.225, 1.228 + random() * 0.289], j % 2 ? 0x886045 : pine, wood, [
      0.044 * sin(j * 7),
      0,
      0.012,
    ])
    for (let t = 0; t < 3; t++)
      timber.rod(
        [-0.051, y - 0.042, 0.61],
        [0.046, y - 0.087 - random() * 0.093, 0.837 + random() * 0.141],
        0.032,
        0xad8555,
        wood,
        0.002,
        4,
      )
  }
  timber.rod([0, -physics.l1, -0.619], [0, -physics.l1, 0.617], 0.046, iron)
  const ring = new Craft(timber.root, 'Pendant', [0, -physics.l1, 0])
  ring.ring([0, 0, 0], 0.067, 0.013, brass)
  const size = 0.974
  const anchor = -physics.l2 + 0.443 * size
  ring.rod([0, -0.063, 0], [0, anchor - 0.026, 0], 0.022, bronze)
  const lamp = lantern(ring.root, [0, anchor, 0], size, 'lamp-bridge', 3.437)
  ring.build()
  action(timber.build(), 'bridge', 'Swinging boards')
  const sign = new Craft(root, 'Waypost', [6.941, deck + 1.04, crossing + 0.663])
  sign.rod([0, -0.261, 0], [0, 1.013, 0], 0.062, iron)
  sign.box([0, 0.623, 0], [1.192, 0.388, 0.094], walnut, wood, [0, 0, 0.123])
  sign.box([0, 0.624, 0.056], [1.14, 0.331, 0.024], oxblood, mat.paint, [0, 0, 0.123])
  for (const s of [-1, 1]) {
    sign.box(
      [0.243 * s, 0.631 + s * 0.029, 0.079],
      [0.37, 0.061, 0.026],
      ivory,
      mat.paint,
      [0, 0, 0.123],
    )
  }
  for (let j = 0; j < 7; j++)
    cap(sign, [-0.546 + 0.166 * j, 0.766 + j * 0.021, 0.056], [0.134, 0.097, 0.112], white)
  for (let j = 0; j < 5; j++)
    sign.rod(
      [0.207 * cos((j * tau) / 5), 0.632 + 0.113 * sin((j * tau) / 5), 0.079],
      [0.132 * cos(((j + 2) * tau) / 5), 0.632 + 0.124 * sin(((j + 2) * tau) / 5), 0.083],
      0.016,
      brass,
    )
  action(sign.build(), 'bridge', 'Waypost')
  return {
    physics,
    bulb: glow.bulb,
    animate(t: number, on: boolean) {
      timber.root.rotation.z = physics.a
      ring.root.rotation.z = physics.b - physics.a
      lamp.set(t, on)
      glow.set(t + 0.872, on)
    },
  }
}
