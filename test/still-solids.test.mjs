import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import R from '#rapier'
import {
  ready,
  Physics,
  box,
  vec,
  position,
  rotation,
  pointOn,
  yAxis,
  copyPose,
} from '../src/physics/world.ts'
import { paddleTorque } from '../src/physics/water.ts'
import { WaveField, HullOpening } from '../src/physics/waves.ts'
import { harborWorld, boatPull, angle, glass } from '../src/levels/still-water/simulation.ts'
import { meshes } from './assets.mjs'
import dimensions from '../src/levels/still-water/dimensions.json' with { type: 'json' }
import { fixedClock, step } from '../src/world/motion.ts'

await ready()
const near = (a, b, tolerance = 0.0001) =>
  assert.ok(Math.abs(a - b) < tolerance, 'Physical tolerance exceeded')

test('Continuous collision detection stops a fast projectile at a thin wall', () => {
  const p = new Physics()
  try {
    p.solid('wall', box(0.016, 2, 2), [0, 0, 0])
    const b = p.body('projectile', [-0.5, 0, 0])
    p.shape('projectile', b, R.ColliderDesc.ball(0.041).setMass(1))
    b.applyImpulse(vec(244, 0, 0), true)
    for (let j = 0; j < 9; j++) {
      p.advance()
      assert.ok(b.translation().x <= -0.049)
    }
  } finally {
    p.dispose()
  }
})

test('Door, shutters, striker, bell, wheel and vane clear the exported Blender geometry', async () => {
  const { scene, group, intersect } = await meshes()
  function sweep(a, b, ax, amount) {
    const n = group(a),
      q = n.quaternion.clone()
    for (let j = 0; j <= 72; j++) {
      n.rotation[ax] = (amount * j) / 72
      n.updateWorldMatrix(true, true)
      for (const other of b)
        assert.equal(intersect(a, other), undefined, a + ' intersects ' + other + ' at step ' + j)
    }
    n.quaternion.copy(q)
    scene.updateMatrixWorld(true)
  }
  const furnishing = [
    'Workshop',
    'Alcove',
    'CabinetL',
    'CabinetR',
    'Cradle',
    'Teapot',
    'Drawer0',
    'Drawer1',
    'Drawer2',
    'Drawer3',
  ]
  const walls = [
    'Wall0Surface',
    'Wall1Surface',
    'Wall2Surface',
    'Wall3Surface',
    'Eaves',
    'Jetty',
    'MountainMaple',
    'HouseFloor',
  ]
  for (let j = 0; j < 5; j++)
    for (const s of [-1, 1]) {
      const id = 'Shutter' + j + (s < 0 ? 'A' : 'B')
      sweep(
        id,
        [
          ...walls,
          'Paper' + j + 'Surface',
          'MoonDoor',
          'Wheel',
          'Bell',
          'Shutter' + j + (s < 0 ? 'B' : 'A'),
        ],
        'y',
        s * 2.881,
      )
    }
  sweep('Koi', ['Eaves', 'Fox', 'Mast', 'MountainMaple'], 'y', Math.PI * 2)
  sweep('Wheel', ['Mast', 'Eaves', 'Jetty', 'Wall1', 'MillMount', 'Skiff'], 'x', Math.PI * 2)
  sweep('MoonDoor', [...walls, ...furnishing, 'Wall0', 'Wall1', 'Wall3'], 'y', 1.759)
  sweep('Knocker', ['MoonDoorSurface', 'Wall0'], 'x', -0.947)
  for (const s of [-1, 1]) sweep('Bell', [...walls, 'Wall0', 'BellMount'], 'z', 0.473 * s)
  for (const s of [-1, 1]) sweep('Teapot', ['Workshop', 'Alcove', 'CabinetL'], 'y', 1.118 * s)
  for (let j = 0; j < 5; j++) {
    const { pivot, spacing } = dimensions.cradle
    group('Pendulum').position.x = pivot[0] + spacing * (j - 2)
    for (const s of [-1, 1]) sweep('Pendulum', [...furnishing, 'Wall1'], 'z', 1.231 * s)
  }
  for (const a of ['MountainMaple', 'Fox']) assert.equal(intersect(a, 'Eaves'), undefined)
  for (const a of ['MountainMaple', 'HouseFloor']) assert.equal(intersect(a, 'Jetty'), undefined)
  assert.equal(intersect('Alcove', 'Workshop'), undefined)
  for (let i = 0; i < 4; i++) {
    const key = 'Drawer' + i
    const tray = group(key),
      closed = tray.position.z
    const length = dimensions.cabinet.travel[Math.floor(i / 2)]
    for (let j = 0; j <= 36; j++) {
      tray.position.z = closed + (length * j) / 36
      tray.updateWorldMatrix(true, true)
      for (const part of [...furnishing, 'Wall1', 'Wall3', 'MoonDoor'])
        if (part !== key)
          assert.equal(intersect(key, part), undefined, key + ' into ' + part + ' at step ' + j)
    }
    tray.position.z = closed
    tray.updateWorldMatrix(true, true)
  }
  for (let i = 0; i <= 40; i++) {
    group('Shutter0A').rotation.y = (-2.88 * i) / 40
    group('Shutter0A').updateWorldMatrix(true, true)
    sweep('Bell', ['Shutter0A'], 'z', 0.473)
  }
})

test('The moored hull and both lines clear the visible wood and moving buoy', async (t) => {
  const { scene, group, surface, intersect } = await meshes()
  const h = harborWorld()
  t.after(() => h.dispose())
  const p = h.physics
  const skiff = group('Skiff'),
    buoy = group('FishingFloat')
  buoy.scale.setScalar(0.251 / 0.134)
  const hull = surface('Skiff').boundsTree,
    berth = surface('Jetty').boundsTree
  const point = new Vector3()
  let hits = 0
  for (let i = 0; i < 120 * 52; i++) {
    if (i % 61 === 0) {
      const a = (i / 61) * 1.47
      p.take(
        h.boat,
        pointOn(h.boat, vec(0.295 * Math.sin(a * 0.6), 0.452, 1.163 * Math.cos(a * 0.57))),
        boatPull,
      )
      p.move(position(h.boat).add(vec(4 * Math.cos(a), 0, 3 * Math.sin(a))))
    }
    h.step()
    p.world.contactPairsWith(h.boat.collider(0), () => hits++)
    if (i % 7) continue
    copyPose(h.boat, skiff)
    copyPose(h.buoy, buoy)
    scene.updateMatrixWorld(true)
    for (const other of ['Jetty', 'Wheel', 'FishingFloat'])
      assert.equal(intersect('Skiff', other), undefined, other + ' at ' + i)
    const inverse = skiff.matrixWorld.clone().invert()
    for (const line of h.lines) {
      const hook = pointOn(h.boat, line.hook)
      const path = line.trace()
      let length = 0
      for (let j = 1; j < path.length; j++) {
        length += path[j].distanceTo(path[j - 1])
        for (const f of [0.5, 1]) {
          point.lerpVectors(path[j - 1], path[j], f)
          // Skip the tied ends where the rope is attached to the rings.
          if (point.distanceTo(hook) > 0.12) {
            const gap = hull.closestPointToPoint(point.clone().applyMatrix4(inverse)).distance
            assert.ok(gap > 0.0138, 'Gunwale clearance at ' + i + ' gap ' + gap)
          }
          if (point.distanceTo(line.pin) > 0.11)
            assert.ok(berth.closestPointToPoint(point).distance > 0.0138, 'Pier clearance at ' + i)
        }
      }
      near(length, line.length, 0.00015)
    }
  }
  assert.ok(hits > 0)
})

test('Dragging against stops cannot pull floats through the tray or one another', (t) => {
  const h = harborWorld()
  t.after(() => h.dispose())
  let worst = 1,
    collisions = 0
  h.physics.onImpact = () => collisions++
  for (let i = 0; i < 4800; i++) {
    if (i % 47 === 0) {
      const b = h.floats[i % 3]
      h.physics.take(b, position(b), 9)
      h.physics.move(position(b).add(vec(220 * Math.sin(i * 0.145), 0, 108 * Math.cos(i * 0.349))))
    }
    h.step()
    for (let j = 0; j < 3; j++) {
      const center = position(h.floats[j])
      assert.ok(Math.abs(center.x - glass[1].x) < 0.58 && Math.abs(center.z - glass[1].z) < 0.241)
      assert.ok(center.y > 0.636 && center.y < 0.81)
      for (let k = 0; k < j; k++) worst = Math.min(worst, center.distanceTo(position(h.floats[k])))
    }
  }
  assert.ok(worst >= 0.268, 'Visible spheres intersect at ' + worst)
  assert.ok(collisions > 0)
  h.physics.release()
  for (let i = 0; i < 360; i++) h.step()
  assert.ok(h.floats.every((b) => position(b).y < 0.66))
})

test('The water, buoyancy, tether and hinges are invariant across refresh rates', () => {
  function run(hz) {
    const h = harborWorld(),
      clock = fixedClock(() => h.step())
    h.nudge('boat')
    h.nudge('buoy')
    h.shutter(0, true)
    h.unlock(true)
    for (let i = 0; i < hz * 4; i++) clock.step(1 / hz)
    const result = [
      ...position(h.boat),
      ...rotation(h.boat),
      ...position(h.buoy),
      angle(h.door, yAxis),
      angle(h.shutters[0][1].body, yAxis),
    ]
    near(h.physics.time, 4, step * 0.1)
    near(result.at(-2), 1.654, 0.003)
    near(result.at(-1), 0, 0.003)
    h.dispose()
    return result
  }
  const reference = run(60)
  for (const hz of [15, 24, 30, 90, 120, 144]) assert.deepEqual(run(hz), reference)
})
test('Local disturbances in the rendered wave field move the physical float', () => {
  const a = harborWorld(new WaveField()),
    b = harborWorld(new WaveField())
  try {
    b.lake.strike(6.35, 4.883)
    let delta = 0
    for (let i = 0; i < 240; i++) {
      a.step()
      b.step()
      delta = Math.max(delta, Math.abs(position(a.buoy).y - position(b.buoy).y))
    }
    assert.ok(delta > 0.00035)
    for (let i = 0; i < 95; i++) b.step()
    near(a.lake.height(6, 4, b.lake.time), b.lake.height(6, 4))
  } finally {
    a.dispose()
    b.dispose()
  }
})

test('Only a contact transfers momentum along the brass cradle', (t) => {
  const h = harborWorld()
  t.after(() => h.dispose())
  const events = []
  h.physics.onImpact = (hit) => {
    if (hit.a.startsWith('bob-') && hit.b.startsWith('bob-')) events.push(hit)
  }
  const arms = h.pendulums
  h.nudge('bob-0')
  let opposite = 0,
    first = 0
  for (let i = 0; i < 240; i++) {
    h.step()
    const displacement = (j) => Math.abs(arms[j].worldCom().x - arms[j].translation().x)
    first = Math.max(first, displacement(0))
    opposite = Math.max(opposite, displacement(4))
    if (i < 90) near(displacement(4), 0)
  }
  assert.ok(first > 0.5 && opposite > first * 0.77 && opposite <= first)
  assert.ok(events.length >= 4)
  assert.ok(events.every((e) => Number.isFinite(e.point.length()) && e.speed > 0.12))
})

test('Simultaneous pushes keep suspension wires, collars and balls clear of neighbours', (t) => {
  const h = harborWorld()
  const { physics: p, pendulums: bobs } = h
  t.after(() => h.dispose())
  let state = 124234
  function rand() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const previous = bobs.map(position)
  const { length, radius } = dimensions.cradle
  for (let i = 0; i < 120 * 24; i++) {
    if (i % 43 === 0) {
      const b = bobs[Math.floor(rand() * 5)]
      p.take(b, vec().copy(b.worldCom()), 12.71, vec(0, 0, 1), 4.185)
      p.move(vec(2 + 12 * (rand() - 0.5), 1.4 + (rand() - 0.5) * 5, 0))
    }
    if (i % 77 === 0) p.release()
    if (i % 23 === 0) h.nudge('bob-' + Math.floor(rand() * 5))
    h.step()
    for (const [j, b] of bobs.entries()) {
      assert.ok(Math.abs(angle(b, vec(0, 0, 1))) < 1.231)
      assert.ok(position(b).distanceTo(previous[j]) < 0.0003)
      const center = pointOn(b, vec(0, -length, 0))
      const collar = pointOn(b, vec(0, -length + 0.136, 0))
      const cord = position(b)
        .add(vec(0, 0, -0.305))
        .sub(collar)
      for (const [k, other] of bobs.entries()) {
        if (k === j) continue
        const q = pointOn(other, vec(0, -length, 0))
        assert.ok(center.distanceTo(q) >= 2 * radius)
        assert.ok(collar.distanceTo(q) >= radius + 0.024)
        // Both wire runs are mirror images about the plane of swing.
        const along = Math.min(1, Math.max(0, cord.dot(q.clone().sub(collar)) / cord.lengthSq()))
        assert.ok(cord.clone().multiplyScalar(along).add(collar).distanceTo(q) >= radius + 0.0057)
      }
    }
  }
})

test('Input bursts cannot spin the mechanism out of its bearings or sink a float', (t) => {
  const h = harborWorld()
  t.after(() => h.dispose())
  const bodies = [h.rotor, h.fish, h.bell, h.boat, h.buoy, h.floats[0], h.pendulums[0]]
  const fixed = bodies.slice(0, 3).map(position)
  for (let i = 0; i < 540; i++) {
    for (const b of bodies) for (let j = 0; j < 3; j++) h.nudge(b.userData)
    h.step()
    assert.ok(Math.abs(h.rotor.angvel().x) < 3.22)
    assert.ok(Math.abs(h.fish.angvel().y) < 5.82)
    assert.ok(Math.abs(angle(h.bell, vec(0, 0, 1))) < 0.472)
    for (let j = 0; j < 3; j++) near(fixed[j].distanceTo(position(bodies[j])), 0, 0.0006)
    assert.ok(h.boat.translation().y > -0.22 && Math.abs(h.boat.rotation().z) < 0.24)
    assert.ok(h.buoy.translation().y > -0.2)
    for (const rope of h.lines)
      assert.ok(rope.pin.distanceTo(pointOn(h.boat, rope.hook)) <= rope.length + 0.00015)
  }
})

test('Drawer stops and the door-mounted ring track their anchors under repeated use', (t) => {
  const h = harborWorld()
  t.after(() => h.dispose())
  const { cabinet, porthole } = dimensions
  let peak = 0
  for (let i = 0; i < 1320; i++) {
    if (i % 91 === 0) {
      const open = i % 2 === 0
      h.unlock(open)
      h.pour(open ? 4 : -7)
      for (const j of [0, 1, 2, 3]) h.slide(j, open ? 5 : -2)
    }
    if (i % 67 === 0) h.nudge('door')
    h.step()
    const axis = pointOn(h.door, vec(...porthole.knocker))
    assert.ok(position(h.knocker).distanceTo(axis) < 0.0003)
    const q = rotation(h.door).invert().multiply(rotation(h.knocker))
    const swung = 2 * Math.atan2(q.x, q.w)
    peak = Math.max(peak, Math.abs(swung))
    assert.ok(swung >= -0.948 && swung <= 0.0011)
    const yaw = angle(h.kettle, yAxis)
    assert.ok(yaw >= dimensions.tea.limits[0] - 0.0002 && yaw <= dimensions.tea.limits[1] + 0.0002)
    for (const [j, d] of h.drawers.entries()) {
      const pt = position(d.body)
      near(pt.x, cabinet.x[Math.floor(j / 2)])
      near(pt.y, cabinet.rows[j % 2])
      assert.ok(pt.z >= cabinet.z - 0.0002 && pt.z <= cabinet.z + d.travel + 0.0002)
    }
  }
  assert.ok(peak > 0.51)
})

test('Inside and outside of the planking remain correctly oriented away from the keel', async () => {
  const { surface } = await meshes()
  const { Ray, FrontSide } = await import('three')
  const tree = surface('Skiff').boundsTree
  for (const x of [-0.224, -0.126, -0.04, 0.04, 0.126, 0.224]) {
    for (const z of [-0.361, -0.271, 0.04, 0.117, 0.298]) {
      const outside = tree.raycastFirst(new Ray(vec(x, -1, z), vec(0, 1, 0)), FrontSide)
      const inside = tree.raycastFirst(new Ray(vec(x, 0.027, z), vec(0, -1, 0)), FrontSide)
      assert.ok(outside && inside)
      assert.ok(outside.face.normal.y < 0 && inside.face.normal.y > 0)
      assert.ok(outside.point.y < inside.point.y - 0.01)
    }
  }
})

test('Dry bilge follows the vessel through rotations and water speed follows the rendered ripples', (t) => {
  const h = harborWorld()
  t.after(() => h.dispose())
  const lake = h.lake
  const mask = new HullOpening(dimensions.boat.stations)
  h.nudge('boat')
  lake.strike(6.19, 2.661, 0.937)
  for (let i = 0; i < 292; i++) {
    h.step()
    mask.pose(position(h.boat), rotation(h.boat))
    assert.ok(mask.contains(pointOn(h.boat, vec(0, -0.06, 0.25))))
    for (const point of [vec(0.12, -0.34, 0), vec(0, 0, 1.61), vec(0.595, 0, 0), vec(0, 0, 2.33)]) {
      assert.ok(!mask.contains(pointOn(h.boat, point)))
    }
    const q = lake.time,
      epsilon = 0.000001
    const diff =
      (lake.height(6.43, 2.69, q + epsilon) - lake.height(6.43, 2.69, q - epsilon)) / (epsilon * 2)
    near(lake.verticalSpeed(6.43, 2.69), diff, 0.0002)
  }
})

test('A grab at the rim has more leverage than one at the hub and release removes the force', () => {
  function pull(height) {
    const h = harborWorld()
    try {
      const hand = position(h.rotor).add(vec(0.397, height, 0))
      h.physics.take(h.rotor, hand, 6.98, vec(1, 0, 0), 3.21)
      h.physics.move(hand.clone().add(vec(0, 0, 4)))
      for (let i = 0; i < 13; i++) h.step()
      const speed = h.rotor.angvel().x
      h.physics.release()
      h.physics.move(vec(0, -2, -9))
      for (let i = 0; i < 120; i++) h.step()
      assert.ok(h.rotor.angvel().x > 0 && h.rotor.angvel().x < speed)
      return speed
    } finally {
      h.dispose()
    }
  }
  assert.ok(pull(1.182) > 8 * pull(0.1))
})

test('Paddle torque follows immersion, the flow direction and the square of relative speed', () => {
  const { paddle, at } = dimensions.wheel
  const torque = (water, omega, current = 0, phase = 0) =>
    paddleTorque({ height: () => water, verticalSpeed: () => 0 }, at, paddle, phase, omega, current)
  near(torque(-0.28, 2), 0)
  near(torque(0, 0), 0)
  assert.ok(torque(0, 0, -0.2) > 0)
  assert.ok(torque(0, 0, 0.2) < 0)
  assert.ok(torque(0.038, 1) < torque(0, 1))
  near(torque(0, 2), 4 * torque(0, 1))
  near(torque(0, -0.86), -torque(0, 0.86))
  for (let k = 0; k < 30; k++) {
    const phase = k * 0.271
    const resting = torque(0, 0, 0, phase)
    assert.ok(torque(0, 0.72, 0, phase) < resting)
    assert.ok(torque(0, -0.72, 0, phase) > resting)
  }
})
