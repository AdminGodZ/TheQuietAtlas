import * as T from 'three'
import { action, Craft, mat } from '../../world/craft'
import type { Models } from '../../world/models'
import { eastWing } from './design'
import { railway as rig, slots, heights, bridgeZ, shelfZ, Pivot, type Carriers } from './mechanics'

export function rigging(parent: T.Group, parts: Models) {
  const root = new T.Group()
  root.name = 'Baggage lift'
  root.position.x = eastWing
  parent.add(root)
  const piece = (name: string) => parts.piece(name, root)
  action(piece('LiftFrame'), 'flywheel', 'Pulley frame')
  action(piece('Landing'), 'platform', 'Luggage landing')
  const cabin = action(piece('Carrier'), 'gate', 'Wicker carriage')
  const flap = action(parts.piece('Gangplank', cabin), 'gate', 'Landing bridge')
  const rack = action(piece('LiftTray'), 'flywheel', 'Freight tray')
  const drum = [rig.left + rig.radius, rig.right - rig.radius].map((x) => {
    const wheel = action(piece('Wheel'), 'flywheel', 'Pulley')
    wheel.position.set(x, rig.axle, rig.cableDepth)
    return wheel
  })
  const cargo = slots.map((dx, i) => {
    const bag = action(piece('Case' + i), 'case-' + i, 'Luggage')
    const handle = parts.piece('Handle' + i, bag)
    handle.position.y = heights[i]! + 0.016
    const pivot = new Pivot(0, 26, 248, 1.18, 0)
    return { bag, dx, pivot, handle }
  })
  const hoist = piece('Hoist')
  const hook = piece('Hook')
  const ropes = [rig.left, rig.right].map((x) => {
    const h = new Craft(root, 'Suspension cable', [x, rig.axle, rig.cableDepth])
    h.rod([0, 0, 0], [0, -1, 0], 0.015, 0x392e28, mat.gold)
    return h.build()
  })
  const yoke = new Craft(root, 'Shuttle yoke')
  yoke.box([0, 0.079, 0], [0.238, 0.119, 0.178], 0x12443c, mat.gold)
  yoke.box([0, 0.027, 0], [0.244, 0.032, 0.187], 0xbd803f, mat.gold)
  yoke.build()
  const wires = new Craft(root, 'Hoisting ropes', [rig.right, 5.58, bridgeZ])
  for (const s of [-1, 1]) wires.rod([s * 0.072, 0, 0], [s * 0.072, -1, 0], 0.012, 0x492517, mat.gold)
  wires.build()
  const boom = new Craft(root, 'Telescoping brass arm')
  boom.rod([0, 0, 0], [0, 0, 1], 0.018, 0xc58434, mat.gold)
  boom.build()
  for (const part of [hoist, hook, wires.root, yoke.root, boom.root])
    part.traverse((o) => (o.raycast = () => {}))
  function pivots(model: Carriers, requested: number, dt = 0) {
    cargo.forEach(({ pivot }, i) => {
      pivot.target = model.held?.index === i || (requested ^ model.mask) & (1 << i) ? 0 : pivot.limit
      if (dt) pivot.advance(dt)
      else pivot.stop(pivot.target)
    })
  }
  return {
    pivots,
    draw(model: Carriers, gate: number) {
      const { x, y, z } = model.hook
      hoist.position.set(x, 5.807, bridgeZ)
      yoke.root.position.set(x, y, bridgeZ)
      hook.position.set(x, y, z)
      wires.root.position.x = x
      wires.root.scale.y = Math.max(0.001, 5.58 - y - 0.14)
      const offset = z - bridgeZ
      boom.root.position.set(x, y + 0.067, Math.min(z, bridgeZ) + 0.073)
      boom.root.scale.z = Math.max(0.001, Math.abs(offset) - 0.146)
      boom.root.visible = Math.abs(offset) > 0.146
      cabin.position.set(rig.left, model.carHeight, rig.cableDepth)
      flap.rotation.x = -gate
      rack.position.set(rig.right, model.trayHeight, rig.cableDepth)
      for (const [i, c] of ropes.entries()) {
        c.scale.y = rig.axle - (i ? model.trayHeight : model.carHeight) - 1.558
        drum[i]!.rotation.z = -model.q / rig.radius
      }
      cargo.forEach(({ bag, dx, handle, pivot }, i) => {
        const loaded = !!(model.mask & (1 << i))
        const pass = model.held?.index === i ? model.held : undefined
        handle.rotation.x = pivot.angle
        bag.position.set(
          rig.right + dx,
          pass ? pass.y : loaded ? model.trayHeight + 0.035 : rig.shelf,
          pass ? pass.z : loaded ? rig.cableDepth : shelfZ,
        )
      })
    },
  }
}
