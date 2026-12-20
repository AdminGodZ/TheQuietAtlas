import * as T from 'three'
import { action, mat, Craft, PI, sin, cos, tau, sequence, type Point } from '../../world/craft'
import {
  beam,
  chestnut,
  darkWood,
  cream,
  gold,
  forest,
  burgundy,
  ink,
  digits,
  flowerSeal,
} from './design'

const bone = 0xffedc9
const br = 0xc28c48
const bolt = 0x684531
const flat: Point = [PI / 2, 0, 0]

// A small enamel landscape plaque assembled from layers of painted metal.
export function scenicPlate(parent: T.Group, at: Point, size: number, angle = 0) {
  const p = new Craft(parent, 'Mountain line', at)
  p.root.rotation.y = angle
  p.root.scale.setScalar(size)
  p.box([0, 0, 0], [1.71, 0.933, 0.073], 0x674220, mat.wood, [0, 0, 0], true)
  p.box([0, 0, 0.043], [1.646, 0.874, 0.025], gold, mat.gold)
  p.box([0, 0, 0.062], [1.586, 0.813, 0.015], 0x88b3b4, mat.paint)
  p.rod([0.362, 0.181, 0.068], [0.362, 0.181, 0.081], 0.185, 0xe97747, mat.paint, 0.185, 32)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      p.box(
        [s * 0.564, 0.167 - i * 0.063, 0.086],
        [0.421 - i * 0.082, 0.016, 0.012],
        cream,
        mat.paint,
      )
  }
  const shapes = [
    [
      [-0.79, -0.07],
      [-0.49, 0.166],
      [-0.391, 0.114],
      [-0.21, 0.333],
      [0.064, 0.034],
      [0.318, 0.085],
      [0.479, -0.026],
      [0.685, 0.072],
      [0.79, 0.011],
    ],
    [
      [-0.79, 0.11],
      [-0.378, 0.022],
      [-0.156, -0.082],
      [0.236, -0.014],
      [0.391, -0.019],
      [0.79, 0.1],
    ],
    [
      [-0.79, -0.114],
      [-0.27, -0.158],
      [0.061, -0.24],
      [0.423, -0.1],
      [0.79, -0.21],
    ],
  ]
  for (const [i, profile] of shapes.entries()) {
    const s = new T.Shape()
    s.moveTo(-0.79, -0.405)
    for (const [x, y] of profile) s.lineTo(x!, y!)
    s.lineTo(0.79, -0.405)
    s.closePath()
    p.part(
      new T.ShapeGeometry(s),
      [0, 0, 0.095 + i * 0.01],
      [1, 1, 1],
      [0x536886, 0x29595c, 0x163f3e][i]!,
      mat.paint,
    )
  }
  for (let i = 0; i < 7; i++) {
    const x = 0.546 + (i - 3) * 0.052
    p.rod(
      [x, -0.222, 0.135],
      [x, 0.049 + 0.066 * sin(i * 14), 0.135],
      0.046,
      0x133533,
      mat.paint,
      0.001,
      5,
    )
  }
  for (const x of [-0.789, 0.789])
    for (const y of [-0.391, 0.391]) p.ball([x, y, 0.125], [0.016, 0.016, 0.009], gold, mat.gold)
  for (let i = 0; i < 3; i++)
    flowerSeal(p, [-0.198 + 0.198 * i, -0.29, 0.134], 0.064, bone, mat.paint)
  return p.build()
}

export function parasol(parent: T.Group, p: Point, angle: number, tint: number) {
  const u = new Craft(parent, 'Folded parasol', p)
  u.root.rotation.z = angle
  u.rod([0, 0.019, 0], [0, 1.004, 0], 0.019, darkWood, mat.wood)
  u.rod([0, 0.037, 0], [0, 0.783, 0], 0.017, tint, mat.paint, 0.113, 12)
  for (let i = 0; i < 12; i++) {
    const t = (tau * i) / 12
    u.rod(
      [0.024 * cos(t), 0.067, 0.024 * sin(t)],
      [0.116 * cos(t), 0.819, 0.116 * sin(t)],
      0.006,
      i % 2 ? cream : bolt,
      mat.paint,
    )
  }
  for (const h of [0.446, 0.461, 0.764])
    u.ring([0, h, 0], 0.014 + h * 0.129, 0.012, cream, mat.paint, flat)
  u.rod([0, 0.94, 0], [0, 1.217, 0], 0.028, gold)
  u.ball([0, 1.201, 0], [0.033, 0.074, 0.033], chestnut, mat.wood)
  return u.build()
}

function brassTelephone(h: Craft) {
  const phone = new Craft(h.root, 'Rotary telephone', [-0.807, 0.94, 0.685])
  phone.root.rotation.y = 0.26
  phone.box([0, 0.046, 0], [0.393, 0.087, 0.305], ink, mat.gold, [0, 0, 0], true)
  phone.rod([0, 0.09, 0.041], [0, 0.12, 0.041], 0.124, br)
  const wheel = new Craft(phone.root, 'Rotary dial', [0, 0.125, 0.041])
  wheel.ring([0, 0, 0], 0.098, 0.021, 0x312724, mat.gold, flat)
  wheel.rod([0, -0.007, 0], [0, 0.011, 0], 0.068, ivory, mat.paint)
  flowerSeal(wheel, [0, 0.014, 0], 0.038, ink, mat.paint)
  wheel.box([0.041, 0.017, -0.064], [0.017, 0.01, 0.082], gold, mat.gold, [0, 0.9, 0])
  for (let i = 0; i < 10; i++) {
    const a = ((i - 3) * tau) / 11
    wheel.ball([0.095 * cos(a), 0.011, 0.095 * sin(a)], [0.016, 0.009, 0.016], ivory)
  }
  phone.rod([0, 0.061, -0.095], [0, 0.367, -0.095], 0.064, ink)
  for (let i = 0; i < 3; i++)
    phone.ring([0, 0.196 + 0.055 * i, -0.095], 0.066, 0.009, br, mat.gold, flat)
  phone.line(
    [
      [-0.132, 0.369, -0.095],
      [0, 0.416, -0.095],
      [0.131, 0.369, -0.095],
    ],
    0.031,
    ink,
    mat.gold,
  )
  for (const s of [-1, 1])
    phone.rod([s * 0.129, 0.371, -0.095], [s * 0.146, 0.3, -0.095], 0.045, ink, mat.gold, 0.063)
  phone.line(
    [
      [-0.118, 0.406, -0.093],
      [-0.22, 0.271, -0.086],
      [-0.208, 0.071, -0.14],
      [-0.076, 0.074, -0.088],
    ],
    0.009,
    ink,
  )
  action(phone.build(), 'phone', 'Rotary phone')
  return wheel.build()
}
const ivory = 0xffecc2

export function officeTools(h: Craft, rear: T.Group) {
  const rand = sequence(5544)
  // A richly bound ledger, pencil and mail with cropped stamp corners.
  const page = new Craft(h.root, 'Ledger', [-0.288, 0.976, 0.741])
  page.root.rotation.y = 0.13
  for (const s of [-1, 1]) {
    page.box([s * 0.176, -0.018, 0], [0.348, 0.036, 0.436], 0x893822)
    page.box([s * 0.163, 0.009, 0], [0.314, 0.042, 0.396], bone, mat.paint, [0, 0, s * 0.061])
    for (let i = 0; i < 11; i++) {
      const l = 0.158 + rand() * 0.088
      page.box(
        [s * (0.03 + l / 2), 0.046, -0.146 + i * 0.029],
        [l, 0.004, 0.005],
        i === 0 ? burgundy : 0x5b5547,
        mat.paint,
        [0, 0, s * 0.061],
      )
    }
  }
  page.box([-0.067, 0.061, 0.113], [0.022, 0.009, 0.203], burgundy)
  page.rod([0.415, -0.025, 0.183], [0.397, -0.025, -0.171], 0.012, 0xb58431)
  const leaf = new Craft(page.root, 'Timetable leaf', [0, 0.061, 0])
  leaf.box([0.159, 0, 0], [0.318, 0.003, 0.396], bone, mat.paint)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const w = side < 0 && i > 6 ? 0.079 : 0.16 + 0.033 * sin(i * 3.76)
      leaf.box(
        [0.033 + w / 2, side * 0.0023, -0.156 + i * 0.028],
        [w, 0.001, 0.004],
        i === 0 ? burgundy : ink,
        mat.paint,
      )
    }
    leaf.rod(
      [0.237, side * 0.002, 0.117],
      [0.237, side * 0.003, 0.117],
      0.037,
      burgundy,
      mat.paint,
      0.037,
      18,
    )
    leaf.ring([0.237, side * 0.004, 0.117], 0.029, 0.002, cream, mat.paint, flat)
  }
  leaf.build()
  action(page.build(), 'ledger', 'Ledger')
  const phone = brassTelephone(h)
  h.box([0.679, 0.612, 0.728], [0.723, 0.06, 0.693], darkWood)
  for (const s of [-1, 1]) h.box([0.685 + 0.339 * s, 0.759, 0.721], [0.041, 0.178, 0.643], darkWood)
  for (let i = 0; i < 3; i++) {
    const x = 0.5 + i * 0.124
    h.box(
      [x, 0.972 + i * 0.016, 0.582 + i * 0.034],
      [0.265, 0.021, 0.205],
      i % 2 ? 0xa2b395 : bone,
      mat.paint,
      [0, 0.26 - i * 0.19, 0],
    )
    h.box(
      [x + 0.071, 0.984 + i * 0.016, 0.528 + i * 0.034],
      [0.043, 0.008, 0.046],
      i === 1 ? forest : burgundy,
      mat.paint,
    )
  }
  // Runner woven into the passage between the ticket counter and sorting bins.
  h.box([0.262, 0.001, -0.158], [1.987, 0.026, 1.081], 0x5b2c27, mat.wood)
  for (let i = 0; i < 13; i++) {
    const x = -0.612 + i * 0.144
    for (const j of [-1, 1]) {
      h.box([x, 0.019, -0.158 + j * 0.473], [0.084, 0.008, 0.084], 0xc38b57, mat.paint, [
        0,
        PI / 4,
        0,
      ])
    }
  }
  for (const x of [-0.62, 0.62]) {
    h.ring([x, 0.163, -0.037], 0.138, 0.017, br, mat.gold, flat)
    h.rod([x, 0.313, -0.037], [x, 0.044, -0.037], 0.048, ink, mat.gold, 0.18)
    h.ring([x, 0.495, -0.037], 0.231, 0.009, gold, mat.gold, flat)
    h.ball([x, 0.582, -0.037], [0.24, 0.045, 0.24], 0x6e2826)
  }
  scenicPlate(rear, [0, 2.571, -1.287], 0.809)
  scenicPlate(rear, [0, 1.71, -1.479], 1.35, PI)
  for (const x of [-1.53, 1.53]) {
    for (let j = 0; j < 5; j++) h.box([x, 0.85 + j * 0.305, -1.4], [0.211, 0.043, 0.072], br)
  }
  // Two sturdy pots and a pair of travellers' parasols.
  for (const [x, z] of [
    [1.491, 0.738],
    [1.486, -0.736],
  ] as [number, number][]) {
    h.rod([x, 0.007, z], [x, 0.478, z], 0.163, teal, mat.gold, 0.214, 22)
    h.ring([x, 0.478, z], 0.208, 0.015, gold, mat.gold, flat)
    h.rod([x, 0.48, z], [x, 0.495, z], 0.194, ink)
  }
  parasol(h.root, [1.46, 0.476, 0.66], 0.24, 0xb62e24)
  parasol(h.root, [1.57, 0.478, 0.781], -0.149, 0x295d4e)
  for (let i = 0; i < 11; i++) {
    const t = i * 2.4,
      y = 0.46 + rand() * 0.984
    h.rod(
      [1.486, 0.473, -0.736],
      [1.486 + 0.29 * cos(t), y, -0.736 + 0.292 * sin(t)],
      0.01,
      0x74803b,
      mat.paint,
    )
    for (let j = 0; j < 4; j++)
      h.ball(
        [
          1.486 + 0.27 * cos(t) + 0.052 * sin((j * PI) / 2),
          y,
          -0.736 + 0.272 * sin(t) + 0.045 * cos((j * PI) / 2),
        ],
        [0.049, 0.033, 0.041],
        i % 2 ? 0xeaa8a5 : bone,
        mat.blossom,
      )
  }
  return { leaf: leaf.root, phone }
}
const teal = 0x375e55

export function carriageTools(h: Craft, desk: Craft) {
  const r = sequence(397)
  // Low baggage mesh at either end, overhead grab poles and parcel racks.
  for (const s of [-1, 1]) {
    for (const sc of [-1, 1]) {
      const x = sc * 2.014
      beam(h, [x, 2.542, s * 0.691], [x, 2.199, s * 0.984], 0.021, 0.029, br, mat.gold)
      h.rod([x, 2.14, s * 0.984], [x, 2.642, s * 0.984], 0.021, br)
      h.rod([x, 1.094, s * 0.991], [x, 2.238, s * 0.991], 0.042, darkWood, mat.wood)
    }
    for (let i = 0; i < 4; i++) {
      h.rod([-2.017, 2.31, s * (0.77 + i * 0.089)], [2.017, 2.31, s * (0.77 + i * 0.089)], 0.012, br)
    }
    for (let i = 0; i < 31; i++) {
      const x = -2.019 + 0.134 * i
      h.rod([x, 2.306, s * 0.741], [x, 2.306, s * 1.071], 0.008, br)
    }
    for (let j = 0; j < 8; j++) {
      const x = (j - 3.5) * 0.507
      h.box([x, 1.175, s * 0.738], [0.503, 0.028, 0.485], 0x7b4b26)
      h.box([x, 1.448, s * 1.08], [0.494, 0.452, 0.053], chestnut)
      for (let i = 0; i < 7; i++)
        h.ball([x - 0.176 + i * 0.059, 1.208, s * 0.535], [0.009, 0.009, 0.01], gold, mat.gold)
    }
  }
  const hat = new Craft(h.root, 'Conductor’s cap', [-1.39, 1.302, -0.725])
  hat.root.rotation.y = 0.48
  hat.rod([0, 0.026, 0], [0, 0.152, 0], 0.149, 0x272830, mat.paint, 0.204, 24)
  hat.ring([0, 0.052, 0], 0.161, 0.013, gold, mat.gold, flat)
  hat.ball([0, 0.033, 0.131], [0.172, 0.017, 0.135], ink, mat.gold)
  flowerSeal(hat, [0, 0.108, 0.193], 0.046)
  hat.build()
  const broadsheet = new Craft(h.root, 'Travel journal', [0.621, 1.319, -0.734])
  broadsheet.root.rotation.y = -0.28
  broadsheet.box([0, 0, 0], [0.41, 0.032, 0.377], bone, mat.paint)
  broadsheet.box([0, 0.023, -0.134], [0.354, 0.008, 0.032], ink, mat.paint)
  for (const s of [-1, 1])
    for (let j = 0; j < 9; j++)
      broadsheet.box(
        [s * 0.092, 0.021, -0.074 + j * 0.026],
        [0.122 + r() * 0.052, 0.003, 0.008],
        0x464040,
        mat.paint,
      )
  broadsheet.build()
  // A tiny leather satchel on the rack, brass clips and a linen roll.
  h.box([1.372, 2.443, -0.899], [0.651, 0.247, 0.27], chestnut, mat.wood, [0, 0, 0], true)
  for (const s of [-1, 1]) h.box([1.372 + s * 0.171, 2.443, -0.899], [0.036, 0.26, 0.282], 0x482317)
  h.rod([-1.331, 2.423, -0.897], [-0.414, 2.423, -0.897], 0.094, cream, mat.wood)
  for (const x of [-1.216, -0.56])
    h.ring([x, 2.423, -0.897], 0.102, 0.013, bolt, mat.wood, [0, PI / 2, 0])
  for (let i = 0; i < 6; i++)
    desk.ball([-0.292 + i * 0.116, 1.642, 0.135], [0.022, 0.021, 0.022], i % 2 ? gold : burgundy)
  digits(desk, [0.007, 1.245, -0.184], '02', 0.134, cream, mat.paint)
  parasol(h.root, [-2.45, 0.844, -0.84], 0.18, 0x92312b)
  // Pink petals blown in through an open window.
  for (let i = 0; i < 95; i++) {
    h.ball(
      [4.1 * r() - 2.05, 0.848, r() * 0.89 - 0.44],
      [0.02 + r() * 0.018, 0.005, 0.018],
      i % 2 ? 0xffbdba : 0xffe1d5,
      mat.blossom,
      [0, tau * r(), 0],
    )
  }
}
