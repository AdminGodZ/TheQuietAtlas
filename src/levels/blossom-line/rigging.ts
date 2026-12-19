import * as T from 'three'
import { action, Craft, mat, cos, sin, tau, PI } from '../../world/craft'
import { railway as rig, slots, heights, shelfZ, bridgeZ, type Carriers } from './mechanics'
import { eastWing, flowerSeal, ink, gold, forest, chestnut, cream, darkWood } from './design'

const copper = 0xba7840,
  jade = 0x205648
const z = rig.cableDepth
const y = rig.axle
const radius = rig.radius
const pivotA = rig.left + radius,
  pivotB = rig.right - radius

function drum(parent: T.Group, x: number) {
  const d = new Craft(parent, 'Brass sheave', [x, y, z])
  d.rod([0, 0, -0.11], [0, 0, 0.11], 0.087, copper)
  d.rod([0, 0, 0.113], [0, 0, 0.175], 0.063, ink)
  for (const side of [-1, 1]) d.ring([0, 0, 0.05 * side], radius, 0.029, gold)
  for (let j = 0; j < 7; j++) {
    const theta = (tau * j) / 7
    d.rod([0, 0, 0.012], [cos(theta) * radius, sin(theta) * radius, 0.012], 0.028, copper)
    d.ball([cos(theta) * 0.227, sin(theta) * 0.227, 0.051], [0.016, 0.016, 0.023], cream, mat.gold)
  }
  return action(d.build(), 'flywheel', 'Pulley')
}

function passenger(parent: T.Group) {
  const h = new Craft(parent, 'Wicker carriage', [rig.left, 0, z])
  h.box([0, -0.074, 0], [1.32, 0.137, 1.179], chestnut, mat.wood, [0, 0, 0], true)
  for (let j = 0; j < 9; j++)
    h.box([(j - 4) * 0.143, 0.003, 0], [1.151, 0.026, 0.14], 0xb38e52, mat.wood, [0, PI / 2, 0])
  for (const s of [-1, 1]) {
    const x = 0.618 * s
    for (const w of [-0.531, 0.531]) {
      h.rod([x, -0.125, w], [x, 0.943, w], 0.037, jade)
      h.rod([x, 0.911, w], [0, 1.44, 0], 0.022, copper)
      h.ball([x, 0.929, w], [0.053, 0.049, 0.055], gold, mat.gold)
    }
    for (let i = 0; i < 6; i++)
      h.box([x, 0.117 + i * 0.09, 0], [0.029, 0.054, 1.031], i % 2 ? 0xc38f43 : 0x95632b)
    h.rod([x, 0.621, -0.56], [x, 0.621, 0.56], 0.044, gold)
  }
  h.rod([-0.644, 0.223, 0.557], [0.644, 0.223, 0.557], 0.037, copper)
  for (let i = -6; i <= 6; i++) h.rod([i * 0.092, 0, 0.558], [i * 0.092, 0.22, 0.558], 0.013, gold)
  h.ring([0, 1.492, 0], 0.077, 0.023, gold)
  h.box([0, -0.075, 0.59], [1.236, 0.144, 0.032], forest, mat.gold)
  flowerSeal(h, [0, -0.067, 0.623], 0.065)
  const flap = new Craft(h.root, 'Landing bridge', [0, 0.046, -0.576])
  flap.box([0, 0.253, 0], [1.16, 0.5, 0.059], 0x924d27)
  for (const q of [-1, 1]) flap.box([q * 0.496, 0.243, 0], [0.051, 0.488, 0.092], gold, mat.gold)
  flap.rod([-0.626, 0, 0], [0.626, 0, 0], 0.033, copper)
  flap.build()
  return { root: action(h.build(), 'gate', 'Carriage gate'), flap: flap.root }
}

function freight(parent: T.Group) {
  const h = new Craft(parent, 'Freight platform', [rig.right, 0, z])
  h.box([0, -0.062, 0], [2.222, 0.136, 1.067], darkWood, mat.wood, [0, 0, 0], true)
  for (let j = 0; j < 11; j++)
    h.box([(j - 5) * 0.2, 0.008, 0], [1.07, 0.022, 0.195], 0xa57754, mat.wood, [0, PI / 2, 0])
  for (const s of [-1, 1]) {
    for (const w of [-0.48, 0.48]) {
      h.rod([1.085 * s, 0, w], [1.085 * s, 1.015, w], 0.025, copper)
      h.rod([1.085 * s, 1.015, w], [0, 1.41, 0], 0.022, copper)
    }
    h.box([0, -0.056, 0.536 * s], [2.224, 0.097, 0.025], jade, mat.gold)
    h.box([0, 0.03, 0.52 * s], [2.2, 0.037, 0.052], gold, mat.gold)
    for (const sx of [-1, 1]) h.ball([sx * 1.08, 0.022, s * 0.48], [0.052, 0.048, 0.046], gold, mat.gold)
  }
  for (const x of slots) {
    h.box([x, 0.025, 0], [0.625, 0.012, 0.479], 0x754731)
    for (const i of [-1, 1]) h.box([x, 0.032, i * 0.242], [0.624, 0.011, 0.025], copper, mat.gold)
  }
  h.rod([1.04, -0.055, -0.32], [1.279, -0.055, -0.32], 0.057, copper)
  h.rod([1.279, -0.073, -0.32], [1.279, -0.016, -0.32], 0.126, ink)
  h.ring([0, 1.493, 0], 0.075, 0.024, gold)
  return action(h.build(), 'flywheel', 'Freight deck')
}

function cases(parent: T.Group, i: number) {
  const colors = [0x4d8070, 0xca832d, 0x912e2e],
    height = heights[i]!
  const bag = new Craft(parent, ['Canvas bag', 'Leather valise', 'Trunk'][i]!)
  const handle = new Craft(bag.root, 'Handle', [0, height, 0])
  const w = 0.435 + i * 0.084,
    d = 0.39 + i * 0.036
  bag.box([0, height / 2, 0], [w, height, d], colors[i]!, mat.wood, [0, 0, 0], true)
  for (const side of [-1, 1]) {
    bag.box([0, height * 0.72, side * (d * 0.5 + 0.004)], [w, 0.036, 0.016], 0x3f2522)
    for (const s of [-1, 1]) {
      const x = s * w * 0.32
      bag.box([x, height * 0.509, side * d * 0.5], [0.046, height, 0.034], darkWood)
      bag.box([x, height * 0.63, side * (d / 2 + 0.021)], [0.073, 0.076, 0.023], gold, mat.gold)
      bag.box(
        [s * w * 0.429, height * (side === 1 ? 0.926 : 0.086), d * 0.501],
        [0.082, 0.051, 0.026],
        copper,
        mat.gold,
      )
    }
    bag.box([w * 0.32 * side, height + 0.008, 0], [0.048, 0.021, d], darkWood)
    handle.rod([side * 0.079, 0, 0], [side * 0.079, 0.076, 0], 0.014, gold)
    for (let j = 0; j <= i; j++)
      bag.ball(
        [0.066 * (j - i / 2), height * 0.337, side * (d * 0.5 + 0.014)],
        [0.024, 0.024, 0.009],
        cream,
        mat.gold,
      )
  }
  handle.rod([-0.091, 0.075, 0], [0.091, 0.075, 0], 0.023, 0x381f15, mat.wood)
  return { handle: handle.build(), bag: action(bag.build(), 'case-' + i, 'Luggage') }
}

export function rigging(parent: T.Group) {
  const root = new T.Group()
  root.position.x = eastWing
  parent.add(root)
  const frame = new Craft(root, 'Goods lift')
  for (const x of [2.575, 4.413, 7.18]) {
    frame.box([x, 3.481, 2.923], [0.124, 5.906, 0.128], forest, mat.gold)
    frame.box([x, 0.764, 2.923], [0.276, 0.363, 0.237], ink, mat.gold)
    for (const h of [0.9, 2.26, 3.61, 5.56, 6.15])
      frame.box([x, h, 2.923], [0.166, 0.053, 0.172], gold, mat.gold)
    frame.rod([x, 5.529, 2.923], [x, 6.33, 3.532], 0.044, jade)
    frame.rod([x, 6.33, 2.86], [x, 6.33, 3.632], 0.056, jade)
    frame.ball([x, 6.477, 2.923], [0.086, 0.087, 0.085], gold, mat.gold)
  }
  for (const x of [pivotA, pivotB]) {
    frame.rod([x, y, 2.93], [x, y, 3.625], 0.071, ink)
    frame.box([x, y + 0.159, 2.93], [0.146, 0.398, 0.123], gold, mat.gold)
  }
  frame.box([4.874, 6.357, 2.923], [4.808, 0.185, 0.168], jade, mat.gold)
  frame.box([4.874, 6.414, 3.006], [4.829, 0.036, 0.059], gold, mat.gold)
  frame.box([4.88, 0.59, z], [4.93, 0.094, 1.441], 0x544537)
  for (const x of [2.198, 3.36, 4.249, 6.287]) frame.rod([x, 0.579, z], [x, 0.714, z], 0.048, rail)
  // Guide rails and a mechanical landing marker.
  for (const x of [2.708, 4.067, 4.712, 7.007]) {
    frame.rod([x, 0.628, 2.994], [x, 5.364, 2.994], 0.028, copper)
  }
  for (const s of [-1, 1]) {
    const x = rig.left + s * 0.765
    frame.box([x, rig.landing - 0.054, 2.89], [0.105, 0.186, 0.387], gold, mat.gold)
    frame.box([x, rig.landing - 0.025, 3.082], [0.143, 0.061, 0.018], cream, mat.glow)
    frame.box([x, rig.landing + 0.273, 2.695], [0.098, 0.654, 0.098], chestnut)
    frame.ball([x, rig.landing + 0.649, 2.695], [0.078, 0.084, 0.078], gold, mat.gold)
  }
  for (const x of [2.861, 4.152, 4.662, 7.057, 7.15]) {
    frame.box([x, 0.634, 5.26], [0.152, 0.269, 0.869], darkWood)
  }
  for (let j = -8; j <= 8; j++)
    frame.box(
      [5.045 + 0.269 * j, rig.shelf - 0.045, shelfZ],
      [0.265, 0.09, 1.1],
      j % 2 ? chestnut : 0x94623a,
    )
  for (const x of [2.716, 7.181]) {
    frame.box([x, 0.813, 5.183], [0.134, 0.393, 0.132], copper, mat.gold)
    frame.ball([x, 1.039, 5.183], [0.083, 0.078, 0.081], gold, mat.gold)
  }
  for (let j = 0; j < 7; j++)
    frame.ring(
      [3.148, rig.shelf + 0.02 + j * 0.042, 5.25],
      0.311 - j * 0.024,
      0.022,
      0xbb8758,
      mat.wood,
      [PI / 2, 0, 0],
    )
  for (let j = 0; j < 3; j++)
    for (const s of [-1, 1]) {
      frame.box(
        [rig.right + slots[j]!, rig.shelf + 0.009, shelfZ + s * 0.302],
        [0.614, 0.02, 0.054],
        copper,
        mat.gold,
      )
    }
  // Wire wraps and idler wheels.
  frame.rod([pivotA, y + radius, z], [pivotB, y + radius, z], 0.019, ink)
  frame.ring([pivotA, y, z], radius, 0.019, ink, mat.gold, [0, 0, PI / 2], PI / 2)
  frame.ring([pivotB, y, z], radius, 0.019, ink, mat.gold, [0, 0, 0], PI / 2)
  // The spring and hydraulic brake are on the two axles. The drum
  // rims stay fixed while the inner bearings turn with the sheaves.
  for (const px of [pivotA, pivotB]) {
    frame.rod([px, y, 3.032], [px, y, 3.284], 0.203, ink, mat.gold, 0.189, 28)
    for (const dz of [3.064, 3.243]) frame.ring([px, y, dz], 0.197, 0.017, copper)
    frame.rod([px, y, 3.284], [px, y, 3.409], 0.061, gold)
    frame.rod([px, y - 0.149, 3.145], [px, y - 0.267, 2.925], 0.028, copper)
    for (let j = 0; j < 10; j++) {
      const a = (j * tau) / 10
      frame.ball([px + 0.164 * cos(a), y + 0.164 * sin(a), 3.284], [0.021, 0.021, 0.014], gold)
    }
  }
  for (const x of [4.413, 7.18]) {
    frame.rod([x, 5.807, 2.908], [x, 5.807, bridgeZ + 0.067], 0.058, jade)
    frame.rod([x, 6.366, 2.93], [x, 5.798, bridgeZ], 0.025, gold)
  }
  frame.box([rig.right, 5.81, bridgeZ], [2.722, 0.081, 0.103], jade, mat.gold)
  frame.box([rig.right, 5.881, bridgeZ], [2.722, 0.044, 0.153], gold, mat.gold)
  const truck = new Craft(root, 'Travelling winch', [rig.right, 5.803, bridgeZ])
  for (const s of [-1, 1]) {
    truck.rod([0.113 * s, 0.124, -0.078], [0.113 * s, 0.124, 0.082], 0.066, ink)
    truck.ball([0.113 * s, 0.124, 0.081], [0.034, 0.034, 0.026], gold, mat.gold)
    truck.box([s * 0.118, 0.017, 0.063], [0.037, 0.187, 0.045], copper, mat.gold)
  }
  truck.rod([-0.156, -0.124, 0], [0.156, -0.124, 0], 0.086, ink)
  truck.ring([0, -0.124, 0], 0.084, 0.016, gold, mat.gold, [0, Math.PI / 2, 0])
  truck.build()
  const shuttle = new Craft(root, 'Lifting yoke')
  shuttle.box([0, 0.056, 0], [0.219, 0.097, 0.152], jade, mat.gold)
  shuttle.box([0, 0, 0], [0.229, 0.035, 0.189], gold, mat.gold)
  shuttle.build()
  const suspension = new Craft(root, 'Suspension cables', [rig.right, 5.676, bridgeZ])
  for (const s of [-1, 1]) suspension.rod([s * 0.077, 0, 0], [s * 0.077, -1, 0], 0.011, ink)
  suspension.build()
  const pick = new Craft(root, 'Telescoping fork')
  pick.rod([0, 0, 0], [0, 0, 1], 0.023, gold)
  pick.build()
  const tool = new Craft(root, 'Luggage hook')
  tool.rod([-0.107, 0, 0], [0.107, 0, 0], 0.023, copper)
  for (const s of [-1, 1])
    tool.ring([s * 0.043, 0, 0], 0.032, 0.011, ink, mat.gold, [0, Math.PI / 2, 0], Math.PI * 1.23)
  tool.build()
  for (const h of [truck, shuttle, suspension, pick, tool])
    h.root.traverse((o) => {
      o.raycast = () => {}
    })
  action(frame.build(), 'flywheel', 'Guide frame')
  const cabin = passenger(root),
    rack = freight(root)
  const sheaves = [drum(root, pivotA), drum(root, pivotB)]
  const cargo = slots.map((_, i) => cases(root, i))
  const cords = [rig.left, rig.right].map((x) => {
    const c = new Craft(root, 'Wire rope', [x, y, z])
    c.rod([0, 0, 0], [0, -1, 0], 0.018, ink)
    return c.build()
  })
  return {
    cabin,
    cargo,
    rack,
    draw(model: Carriers, gate: number, requested: number) {
      const { x, y: alt, z: depth } = model.hook
      truck.root.position.x = suspension.root.position.x = x
      suspension.root.scale.y = 5.591 - alt
      shuttle.root.position.set(x, alt, bridgeZ)
      pick.root.position.set(x, alt, Math.min(bridgeZ, depth))
      pick.root.scale.z = Math.max(0.002, Math.abs(bridgeZ - depth))
      tool.root.position.set(x, alt, depth)
      cabin.root.position.y = model.carHeight
      cabin.flap.rotation.x = -gate
      rack.position.y = model.trayHeight
      for (const [i, c] of cords.entries()) {
        const level = i ? model.trayHeight : model.carHeight
        c.scale.y = y - level - 1.55
        sheaves[i]!.rotation.z = -model.q / radius
      }
      cargo.forEach(({ bag, handle }, i) => {
        const onRack = !!(model.mask & (1 << i))
        const t = model.held?.index === i ? model.held : null
        const pending = (requested ^ model.mask) & (1 << i)
        handle.rotation.x = t || pending ? 0 : 1.31
        bag.position.set(
          rig.right + slots[i]!,
          t ? t.y : onRack ? model.trayHeight + 0.035 : rig.shelf,
          t ? t.z : onRack ? z : shelfZ,
        )
      })
    },
  }
}
const rail = 0x4f4540
