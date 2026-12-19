import { carriageTools } from './keepsakes'
import * as T from 'three'
import { Craft, mat, PI, sin, cos, action, radiance, type Point } from '../../world/craft'
import {
  ink,
  rail,
  cream,
  gold,
  forest,
  spruce,
  track,
  beam,
  flowerSeal,
  digits,
  chestnut,
  darkWood,
  pearl,
  rivets,
} from './design'

const half = 3.445,
  width = 1.136,
  nose = 0.89
const vertical: Point = [0, 0, PI / 2],
  upright: Point = [0, PI / 2, 0]
const enamel = mat.gold
const liner = 0xccaa7b
function hull(y: number, depth: number, lip: number) {
  // Sweep an elliptical vestibule at either end into a straight-sided saloon.
  const shape = new T.Shape()
  shape.moveTo(-half, -width - lip)
  shape.lineTo(half, -width - lip)
  shape.absellipse(half, 0, nose + lip, width + lip, -PI / 2, PI / 2, false, 0)
  shape.lineTo(-half, width + lip)
  shape.absellipse(-half, 0, nose + lip, width + lip, PI / 2, 1.5 * PI, false, 0)
  shape.closePath()
  const e = new T.ExtrudeGeometry(shape, {
    depth,
    curveSegments: 24,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.018,
    bevelThickness: 0.012,
  })
  e.rotateX(-PI / 2)
  return e.translate(0, y, 0)
}
function plate(h: Craft, y: number, d: number, lip: number, color: number, m: T.Material = enamel) {
  h.part(hull(y, d, lip), [0, 0, 0], [1, 1, 1], color, m)
}
function chassis(h: Craft) {
  plate(h, 0.569, 0.102, 0.004, ink)
  plate(h, 0.674, 0.1, 0, forest)
  plate(h, 0.698, 0.019, 0.022, gold)
  plate(h, 0.78, 0.03, -0.055, chestnut, mat.wood)
  for (let i = -10; i <= 10; i++) {
    const z = i * 0.098
    const l = 2 * (half + (nose - 0.065) * Math.sqrt(Math.max(0, 1 - (z * z) / (width - 0.073) ** 2)))
    h.box([0, 0.828, z], [l, 0.034, 0.094], i % 3 ? 0x935a36 : 0xab7148)
  }
  for (const x of [-2.408, 1.93]) {
    h.box([x, 0.498, 0], [2.18, 0.195, 1.57], rail, enamel)
    for (const j of [-1, 1]) {
      const a = x + 0.646 * j
      h.rod([a, 0.298, -0.833], [a, 0.298, 0.833], 0.077, rail)
      for (const s of [-1, 1]) {
        h.rod([a, 0.298, 0.605 * s], [a, 0.298, 0.708 * s], 0.298, ink, enamel, 0.298, 32)
        h.ring([a, 0.298, 0.72 * s], 0.258, 0.036, rail)
        h.rod([a, 0.298, 0.707 * s], [a, 0.298, 0.825 * s], 0.13, 0x776144)
        h.ring([a, 0.298, 0.829 * s], 0.087, 0.016, rail)
      }
    }
    for (const s of [-1, 1]) {
      h.box([x, 0.425, 0.854 * s], [1.82, 0.101, 0.081], ink, enamel)
      h.box([x, 0.21, 0.803 * s], [0.687, 0.11, 0.099], ink, enamel)
      for (let i = -1; i <= 1; i++)
        for (let j = 0; j < 4; j++) {
          h.ring([x + i * 0.181, 0.267 + 0.041 * j, s * 0.822], 0.061, 0.014, rail, enamel, [
            PI / 2,
            0,
            0,
          ])
        }
    }
  }
  for (const s of [-1, 1]) {
    h.rod([s * 3.87, 0.421, 0], [s * 4.56, 0.421, 0], 0.071, ink)
    h.rod([s * 4.56, 0.421, 0], [s * 4.687, 0.421, 0], 0.183, rail)
    h.box([s * 4.278, 0.547, 0], [0.162, 0.13, 1.48], 0x292725, enamel, [0, 0, 0], true)
    for (let k = -5; k <= 5; k++)
      h.rod([s * 4.286, 0.504, k * 0.115], [s * 4.473, 0.272, k * 0.115], 0.017, rail)
    h.box([s * 4.47, 0.27, 0], [0.036, 0.05, 1.4], rail, enamel)
  }
}
function sideWall(root: T.Group, side: number, glass: T.Material, doors: T.Group[]) {
  const h = new Craft(root, 'Varnished saloon', [0, 0, width * side])
  h.root.rotation.y = side > 0 ? 0 : PI
  h.box([0, 1.226, 0], [4.62, 0.91, 0.1], forest, enamel)
  h.box([0, 2.827, 0], [2 * half, 0.276, 0.12], cream, mat.wood)
  h.box([0, 1.623, 0], [4.57, 0.144, 0.173], liner)
  h.box([0, 2.657, 0], [4.51, 0.092, 0.142], liner)
  for (const y of [0.866, 1.467, 1.53, 2.741, 2.935]) {
    h.box([0, y, 0.06], [y > 2 ? 6.94 : 4.56, 0.024, 0.016], gold, enamel)
  }
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.744
    h.box([x, 2.127, 0], [0.681, 0.931, 0.021], 0xffffff, glass)
    h.box([x, 2.413, 0], [0.72, 0.046, 0.082], liner)
    h.box([x, 2.439, 0.044], [0.664, 0.013, 0.012], brass)
    h.box([x, 1.189, 0.057], [0.687, 0.47, 0.039], spruce, enamel, [0, 0, 0], true)
    h.box([x, 1.189, 0.078], [0.625, 0.423, 0.012], forest, enamel)
    for (const y of [0.99, 1.391]) h.box([x, y, 0.093], [0.6, 0.009, 0.011], 0xc49a63, enamel)
    for (const s of [-1, 1]) h.box([x + 0.3 * s, 1.19, 0.093], [0.009, 0.407, 0.011], 0xc49a63, enamel)
    if (i % 2 === 0) rivulet(h, x)
  }
  for (let i = 0; i <= 6; i++) {
    const x = (i - 3) * 0.744
    h.box([x, 2.127, 0], [1.066, 0.081, 0.127], cream, mat.wood, vertical)
    h.box([x, 2.127, 0.067], [0.022, 1.01, 0.012], gold, enamel)
  }
  h.box([0, 1.202, 0.113], [1.07, 0.39, 0.039], 0x0a3028, enamel, [0, 0, 0], true)
  flowerSeal(h, [-0.318, 1.2, 0.142], 0.132)
  digits(h, [0.124, 1.2, 0.14], '02', 0.222)
  for (const s of [-1, 1]) {
    const x = 2.849 * s
    for (const post of [-0.56, 0.56])
      h.box([x + post, 1.799, 0], [2.055, 0.083, 0.132], cream, mat.wood, vertical)
    const doorway = new Craft(h.root, 'Platform steps', [x, 0, 0])
    for (const dx of [-0.493, 0.493]) {
      doorway.rod([dx, 0.722, 0.251], [dx, 2.267, 0.251], 0.023, gold)
      for (const y of [0.753, 2.255]) doorway.rod([dx, y, 0.045], [dx, y, 0.251], 0.026, gold)
    }
    for (let j = 0; j < 2; j++) {
      doorway.box([0, 0.671 - 0.211 * j, 0.141 + j * 0.166], [1.022, 0.064, 0.262], rail, enamel)
      doorway.box([0, 0.678 - 0.211 * j, 0.278 + j * 0.166], [1.023, 0.03, 0.023], gold, enamel)
    }
    for (const d of [-1, 1]) {
      const panel = new Craft(doorway.root, 'Sliding oak door', [d * 0.261, 0, 0])
      panel.root.userData.sign = d
      panel.box([0, 1.214, -0.031], [0.514, 0.775, 0.083], darkWood)
      panel.box([0, 1.244, 0.021], [0.391, 0.532, 0.018], chestnut)
      panel.box([0, 2.11, -0.019], [0.434, 1.121, 0.027], 0xffffff, glass)
      for (const dir of [-1, 1])
        panel.box([dir * 0.218, 1.787, -0.023], [1.942, 0.057, 0.078], chestnut, mat.wood, vertical)
      for (const y of [1.602, 2.545, 2.679]) panel.box([0, y, -0.025], [0.517, 0.095, 0.089], darkWood)
      panel.rod([-d * 0.145, 1.571, 0.043], [-d * 0.145, 1.849, 0.043], 0.022, gold)
      doors.push(panel.build())
    }
    action(doorway.build(), 'doors', 'Carriage doors')
  }
  return action(h.build(), 'tram', 'Saloon')
}
const brass = 0xc58b43
function rivulet(h: Craft, x: number) {
  rivets(h, [x - 0.298, 0.819, 0.08], [x + 0.298, 0.819, 0.08], 7, 0.012, brass)
}

function vestibule(root: T.Group, s: number, glass: T.Material) {
  const cab = new Craft(root, 'Vestibule', [half * s, 0, 0])
  cab.root.rotation.y = s > 0 ? 0 : PI
  for (let j = 0; j < 8; j++) {
    const a = (j / 8 - 0.5) * PI,
      b = a + PI / 8
    const x = nose * (cos(a) + cos(b)) * 0.5,
      z = width * (sin(a) + sin(b)) * 0.5
    const dx = nose * (cos(b) - cos(a)),
      dz = width * (sin(b) - sin(a))
    const w = Math.hypot(dx, dz),
      yaw = Math.atan2(-dz, dx)
    const r: Point = [0, yaw, 0]
    cab.box([x, 1.195, z], [w + 0.024, 0.914, 0.114], forest, enamel, r)
    cab.box([x, 2.122, z], [w, 0.985, 0.032], 0xffffff, glass, r)
    cab.box([x, 2.818, z], [w + 0.019, 0.279, 0.125], cream, mat.wood, r)
    for (const y of [0.85, 1.493, 1.612, 2.655, 2.939])
      cab.box(
        [x, y, z],
        [w + 0.031, y === 1.612 || y === 2.655 ? 0.092 : 0.026, 0.174],
        y === 1.612 || y === 2.655 ? cream : gold,
        enamel,
        r,
      )
  }
  for (let j = 0; j < 9; j++) {
    const t = (j / 8 - 0.5) * PI
    cab.box([nose * cos(t), 2.128, width * sin(t)], [0.12, 1.135, 0.076], cream, mat.wood, [0, -t, 0])
  }
  for (const end of [-1, 1]) {
    cab.rod([0.563, 1.727, end * 0.764], [0.563, 2.481, end * 0.764], 0.014, rail)
    cab.rod([0.563, 2.48, end * 0.764], [0.699, 2.48, end * 1.174], 0.021, brass)
    cab.ball([0.699, 2.475, end * 1.178], [0.042, 0.128, 0.067], rail, enamel)
  }
  const lamp = new Craft(cab.root, 'Headlamp', [nose + 0.05, 1.19, 0])
  lamp.rod([-0.044, 0, 0], [0.111, 0, 0], 0.217, brass, enamel, 0.197, 32)
  lamp.ring([0.126, 0, 0], 0.176, 0.022, cream, enamel, upright)
  const lens = new T.MeshBasicMaterial({ color: 0xffbf54 })
  lamp.ball([0.133, 0, 0], [0.048, 0.153, 0.153], 0xffffff, lens)
  const flare = radiance(lamp.root, [0.201, 0, 0], 2.23, 0xff8926, 1.51)
  action(lamp.build(), 'light', 'Headlamp')
  const sign = new Craft(cab.root, 'Rollsign', [nose + 0.072, 2.816, 0])
  sign.root.rotation.y = PI / 2
  sign.box([0, 0, 0], [1.232, 0.32, 0.057], ink, enamel, [0, 0, 0], true)
  sign.box([0, 0, 0.042], [1.17, 0.276, 0.019], 0x78552a, enamel)
  // An enamel prism indexes through 120 degrees. Its axle and housing
  // stay fixed to the brow when the destination is changed.
  const prism = new Craft(sign.root, 'Destination drum', [0, 0, 0.062])
  for (const s of [-1, 1]) {
    sign.box([s * 0.571, 0, 0.081], [0.049, 0.281, 0.116], brass, enamel)
    sign.rod([s * 0.587, 0, 0.065], [s * 0.531, 0, 0.065], 0.037, ink)
  }
  for (let i = 0; i < 3; i++) {
    const face = new Craft(prism.root, 'Route emblem')
    face.root.rotation.x = (-i * 2 * PI) / 3
    face.box([0, 0, 0.061], [1.087, 0.223, 0.015], i === 1 ? 0x863321 : 0x12281e, enamel)
    if (i === 0) {
      digits(face, [-0.325, 0, 0.077], '02', 0.161, cream, mat.glow)
      for (let j = 0; j < 3; j++) flowerSeal(face, [j * 0.197 - 0.02, 0, 0.079], 0.074, cream, mat.glow)
    } else {
      face.ball([-0.293, 0.014, 0.077], [0.061, 0.061, 0.006], 0xffdf93, mat.glow)
      const ridge: Point[] = [
        [-0.446, -0.058, 0.078],
        [-0.32, -0.058, 0.078],
        [-0.171, 0.068, 0.078],
        [0.005, -0.053, 0.078],
        [0.121, 0.048, 0.078],
        [0.266, -0.053, 0.078],
        [0.443, -0.053, 0.078],
      ]
      for (let k = 1; k < ridge.length; k++)
        beam(face, ridge[k - 1]!, ridge[k]!, 0.019, 0.008, cream, mat.glow)
    }
    face.build()
  }
  action(sign.build(), 'blind', 'Route board')
  return { root: action(cab.build(), 'tram', 'Driver’s cab'), lens, flare, sign: prism.build() }
}

function interior(root: T.Group) {
  const h = new Craft(root, 'Interior')
  const loops: T.Group[] = []
  for (const side of [-1, 1]) {
    // Slatted benches with leather upholstery, turned feet and fluted brass ends.
    for (let x = -1.92; x <= 2; x += 0.82)
      for (const z of [0.611, 0.944]) {
        h.rod([x, 0.849, z * side], [x, 1.168, z * side], 0.045, brass)
        h.ring([x, 0.866, z * side], 0.066, 0.015, gold, enamel, [PI / 2, 0, 0])
      }
    h.box([0, 1.16, side * 0.809], [4.23, 0.098, 0.584], darkWood)
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 0.507
      h.box([x, 1.238, side * 0.805], [0.487, 0.122, 0.539], 0x914329, mat.paint, [0, 0, 0], true)
      h.box(
        [x, 1.441, side * 1.013],
        [0.487, 0.442, 0.097],
        0x873728,
        mat.paint,
        [-side * 0.139, 0, 0],
        true,
      )
      h.ball([x, 1.5, side * 0.951], [0.022, 0.021, 0.017], brass, enamel)
    }
    for (const s of [-1, 1]) {
      h.rod([s * 2.089, 0.846, side * 0.568], [s * 2.089, 2.91, side * 0.568], 0.023, gold)
      h.rod([s * 2.089, 1.528, side * 0.564], [s * 2.089, 1.528, side * 1.027], 0.03, brass)
    }
    h.rod([-2.129, 2.742, side * 0.611], [2.129, 2.742, side * 0.611], 0.025, brass)
    for (let i = 0; i < 5; i++) {
      const hook = new Craft(h.root, 'Leather strap', [(i - 2) * 0.809, 2.746, side * 0.611])
      hook.ring([0, 0, 0], 0.041, 0.012, gold, enamel, upright)
      hook.box([0, -0.132, 0], [0.041, 0.224, 0.019], 0x704126)
      hook.ring([0, -0.32, 0], 0.091, 0.016, porcelain)
      loops.push(action(hook.build(), 'handle', 'Leather strap'))
    }
  }
  const desk = new Craft(h.root, 'Driver’s desk', [3.756, 0, 0])
  desk.root.rotation.y = PI / 2
  desk.box([0, 1.202, 0], [1.214, 0.741, 0.35], oak)
  desk.box([0, 1.59, 0], [1.28, 0.075, 0.493], darkWood, mat.wood, [0, 0, 0], true)
  desk.rod([0, 1.604, -0.071], [0, 1.739, -0.071], 0.181, ironGray)
  desk.ring([0, 1.753, -0.071], 0.144, 0.013, gold, enamel, [PI / 2, 0, 0])
  const throttle = new Craft(desk.root, 'Power controller', [0, 1.764, -0.071])
  throttle.rod([0, 0, 0], [0, 0, -0.28], 0.026, gold)
  throttle.ball([0, 0.045, -0.28], [0.067, 0.078, 0.067], 0x9f442f)
  action(throttle.build(), 'dial', 'Master controller')
  for (const d of [-1, 1]) {
    desk.rod([d * 0.405, 1.604, -0.061], [d * 0.405, 1.654, -0.061], 0.096, brass)
    desk.rod([d * 0.405, 1.653, -0.061], [d * 0.405, 1.663, -0.061], 0.078, cream, mat.paint)
    desk.rod([d * 0.405, 1.674, -0.061], [d * 0.405 + 0.026, 1.674, -0.01], 0.006, ink)
  }
  carriageTools(h, desk)
  action(desk.build(), 'dial', 'Driver’s desk')
  const gong = new Craft(h.root, 'Bell push', [3.4, 1.55, 0.738])
  gong.rod([0, -0.714, 0], [0, 0, 0], 0.049, rail)
  gong.ball([0, 0, 0], [0.12, 0.12, 0.12], 0xbc2621)
  action(gong.build(), 'whistle', 'Tram gong')
  const seat = new Craft(h.root, 'Fare box', [-3.57, 0, 0])
  seat.box([0, 1.271, 0], [0.467, 0.896, 0.743], forest, enamel)
  seat.box([0, 1.709, 0], [0.508, 0.054, 0.79], gold, enamel)
  for (let i = 0; i < 6; i++)
    seat.rod([0.248, 1.194 + i * 0.043, -0.211], [0.248, 1.194 + i * 0.043, 0.211], 0.011, rail)
  seat.box([0, 1.751, 0], [0.09, 0.045, 0.39], ink, enamel)
  action(seat.build(), 'whistle', 'Ticket punch')
  h.build()
  return { loops, gong: gong.root, throttle: throttle.root }
}
const oak = 0x8c5432,
  ironGray = 0x424146,
  porcelain = 0xf4e4bd

function crown(parent: T.Group) {
  const roof = new Craft(parent, 'Clerestory roof')
  plate(roof, 2.953, 0.145, 0.106, 0x41584e, mat.slate)
  plate(roof, 3.082, 0.084, 0.081, 0x809180, mat.slate)
  plate(roof, 2.985, 0.032, 0.12, liner)
  roof.box([-0.41, 3.193, 0], [5.354, 0.27, 0.83], forest, enamel, [0, 0, 0], true)
  roof.box([-0.41, 3.364, 0], [5.57, 0.102, 1.01], 0x657567, mat.slate, [0, 0, 0], true)
  for (let i = 0; i < 12; i++)
    for (const s of [-1, 1]) {
      roof.box([-2.866 + i * 0.446, 3.252, s * 0.426], [0.357, 0.155, 0.042], 0xb7844b, mat.glow)
    }
  for (const x of [-2.25, -1.28, 0.42]) {
    roof.ball([x, 2.913, 0], [0.168, 0.097, 0.168], pearl, mat.glow)
    roof.ring([x, 2.931, 0], 0.167, 0.02, gold, enamel, [PI / 2, 0, 0])
  }
  const harp = new Craft(roof.root, 'Trolley bow', [-1.67, 3.492, 0])
  for (const z of [-0.402, 0.402]) {
    harp.rod([0, 0, z], [1.09, 0.98, z], 0.036, ironGray)
    harp.rod([1.09, 0.98, z], [1.733, 1.018, z], 0.03, ironGray)
    harp.rod([0.76, 0.678, z], [0.813, 0.854, -z], 0.013, brass)
    harp.ball([0, 0, z], [0.075, 0.075, 0.075], rail, enamel)
  }
  harp.line(
    [
      [1.62, 0.98, -0.68],
      [1.681, 1.013, -0.53],
      [1.68, 1.018, 0],
      [1.681, 1.013, 0.53],
      [1.62, 0.98, 0.68],
    ],
    0.038,
    ink,
    enamel,
  )
  action(harp.build(), 'collector', 'Collector bow')
  for (const x of [-1.67, -0.86])
    for (const s of [-1, 1]) {
      roof.rod([x, 3.402, s * 0.371], [x, 3.52, s * 0.371], 0.064, porcelain, mat.paint)
    }
  return { roof: action(roof.build(), 'tram', 'Tram roof'), collector: harp.root }
}

export function carriage(parent: T.Group) {
  const tram = new Craft(parent, 'Car No. 2', [track.x, track.y, track.z])
  const pane = new T.MeshStandardMaterial({
    color: 0xadcac3,
    transparent: true,
    opacity: 0.235,
    metalness: 0.28,
    roughness: 0.18,
    depthWrite: false,
  })
  const doors: T.Group[] = []
  chassis(tram)
  const walls = [sideWall(tram.root, -1, pane, doors), sideWall(tram.root, 1, pane, doors)]
  const cabs = [vestibule(tram.root, -1, pane), vestibule(tram.root, 1, pane)]
  const fittings = interior(tram.root)
  const { roof, collector } = crown(tram.root)
  const lamps: T.PointLight[] = []
  for (const x of [-2.36, 0, 2.54]) {
    const point = new T.PointLight(0xff9a3d, 1.4, 2.43)
    point.position.set(x, 2.19, 0)
    tram.root.add(point)
    lamps.push(point)
  }
  action(tram.build(), 'tram', 'Carriage')
  return { roof, collector, root: tram.root, walls, cabs, doors, lamps, ...fittings }
}
