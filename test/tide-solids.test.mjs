import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { clearance } from './solids.mjs'
import { withIsland } from '../art/velvet-tide/assembly.mjs'
import { geometry } from '../art/common/geometry.mjs'
import layout from '../src/levels/velvet-tide/layout.json' with { type: 'json' }
import { flight, placement } from '../src/levels/velvet-tide/movement.ts'
import { trace, original } from '../src/levels/velvet-tide/rules.ts'
import { arrangements } from './tide-search.mjs'

test('Normal-mapped materials retain a usable tangent frame after compression', async () => {
  const glb = await geometry('velvet-tide/theatre.glb')
  const n = new Vector3(),
    d = new Vector3()
  let count = 0
  glb.traverse((o) => {
    if (!o.isMesh) return
    const { normal, tangent } = o.geometry.attributes
    if (!tangent) return
    for (let j = 0; j < normal.count; j++) {
      n.fromBufferAttribute(normal, j).normalize()
      d.fromBufferAttribute(tangent, j).normalize()
      assert.ok(
        n.lengthSq() > 0.99 && d.lengthSq() > 0.99 && Math.abs(n.dot(d)) < 0.995,
        'Singular texture mapping',
      )
      count++
    }
  })
  assert.ok(count > 100000)
})

test('Both otters look up without losing their keepsakes or drifting in reduced motion', async () => {
  await withIsland((root, island) => {
    const pair = ['Otter', 'Kit'].map((name, i) => {
      const otter = root.getObjectByName(name)
      const head = otter.getObjectByName(name + 'Head')
      const paws = otter.getObjectByName(name + 'Paws')
      const held = paws.getObjectByName(i ? 'KitAcorn' : 'OperaTicket')
      assert.equal(otter.userData.action, 'otter')
      return { head, held, rest: head.position.clone(), grip: held.matrix.clone() }
    })
    island.hit('otter', new Vector3())
    island.animate(1, 0)
    const poses = pair.map(({ head }) => head.quaternion.clone())
    island.animate(9, 0)
    root.updateMatrixWorld(true)
    for (const [i, { head, held, rest, grip }] of pair.entries()) {
      assert.ok(head.position.y > rest.y)
      assert.ok(head.quaternion.equals(poses[i]))
      assert.ok(held.matrix.equals(grip))
    }
    island.hit('otter', new Vector3())
    island.animate(10, 0)
    for (const { head, rest } of pair) assert.ok(head.position.equals(rest))
  })
})

test('The assembled machine clears its supports and neighbours across the full travel', async () => {
  await withIsland((root, island) => {
    const one = (name) => root.getObjectByName(name)
    const all = (name) => root.getObjectsByProperty('name', name)
    const check = clearance(root, [
      'Swallow',
      'Paddle',
      'Otter',
      'Kit',
      'Bell',
      'Clapper',
      'Ribbon',
      'PianoKey',
      'PianoSharp',
      'Tile',
      'ShutterL',
      'ShutterR',
      'Drawer',
      'PressHead',
      'Counter',
      'Crank',
      'Spin',
      'Right drape',
      'Left drape',
      'Drift',
    ])
    const { bell, stage, reader, salon } = layout
    assert.equal(all('Tile').length, 10)
    const sweep = (i, j) => {
      const slider = { from: i, to: j, order: original }
      for (let k = 0; k <= 28; k++) {
        const t = k / 28
        island.animate(t * 8, 0.037)
        one('Paddle').rotation.z = (t * 2 * Math.PI) / 16
        one('PressHead').position.y = 0.343 - 0.146 * t
        one('Drawer').position.z = t * salon.slide
        one('Bell').rotation.z = (2 * t - 1) * bell.limit
        const clapper = one('Clapper')
        clapper.position
          .copy(one('Bell').position)
          .add(new Vector3(0, -0.187, 0).applyQuaternion(one('Bell').quaternion))
        clapper.rotation.z = one('Bell').rotation.z + 0.37 * Math.sin(t * 4 * Math.PI)
        all('PianoKey').forEach((o, j) => (o.rotation.x = 0.108 * (j % 2 ? 1 - t : t)))
        all('PianoSharp').forEach((o, j) => (o.rotation.x = 0.043 * (j % 2 ? t : 1 - t)))
        all('Ribbon').forEach((o, j) => (o.rotation.z = (j - 6) * (0.024 + t * 0.176) - 0.023))
        all('Spin').forEach((o) => (o.rotation.z = (2 * Math.PI * t) / 12))
        one('Crank').rotation.z = 2 * Math.PI * t
        one('Counter').rotation.z = -2 * Math.PI * t
        one('ShutterL').position.x = -1.423 - 2.876 * t
        one('ShutterR').position.x = 1.423 + 2.876 * t
        all('Tile').forEach((o, j) => {
          const { x, z } = placement(slider, t, j)
          o.position.set(x, reader.height, z)
        })
        check()
      }
    }
    sweep(0, 9)
    island.hit('otter', new Vector3())
    island.hit('curtain', new Vector3())
    sweep(3, 4)
    island.hit('curtain', new Vector3())
    sweep(8, 1)
    assert.ok(
      Math.abs(one('Swallow').position.y - stage.at[1] - stage.bottom - stage.rest * stage.lift) <
        1e-6,
    )
  }, false)
})

test('The travelling figure clears the real scenery along every reachable segment', async () => {
  await withIsland((root, island) => {
    island.hit('stage', new Vector3())
    island.animate(0.99, 0.99)
    const wing = root.getObjectByName('FeatherProximal')
    const far = root.getObjectByName('FeatherFar')
    const actor = root.getObjectByName('Swallow')
    const wire = root.getObjectByName('Suspension wire')
    const check = clearance(root, ['Swallow'])
    const travelled = new Set()
    for (const { order } of arrangements()) {
      const route = trace(order)
      for (let i = 0; i < route.heights.length - 1; i++) {
        const key = [i, route.heights[i], route.heights[i + 1]].join('/')
        if (travelled.has(key)) continue
        travelled.add(key)
        for (let t = 0; t <= 12; t++) {
          const pos = flight(route, i + t / 12)
          const origin = layout.stage.at
          actor.position.set(pos.x, pos.y + origin[1], origin[2] + 0.009)
          wing.rotation.x = 0.604 * Math.cos(t * 1.572)
          far.rotation.x = -wing.rotation.x
          wire.position.set(pos.x, (4.57 + pos.y) * 0.5, -0.402)
          wire.scale.y = 4.57 - pos.y
          check()
        }
      }
    }
    assert.ok(travelled.size >= 70)
  }, false)
})
