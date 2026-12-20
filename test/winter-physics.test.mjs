import assert from 'node:assert/strict'
import test from 'node:test'
import { ready, position, rotation, yAxis, vec } from '../src/physics/world.ts'
import { winterWorld } from '../src/levels/winter-quarters/workings.ts'
import {
  pieces,
  freeboard,
  iceThickness,
  rim,
  waterplaneArea,
  lead,
  river,
} from '../src/levels/winter-quarters/river.ts'
import { WaveField } from '../src/physics/waves.ts'
import { step, fixedClock, g } from '../src/world/motion.ts'
import {
  Suspension,
  Carillon,
  flakeFall,
  pitch,
  lengths,
  vibration,
  keyThrow,
} from '../src/levels/winter-quarters/mechanics.ts'
import { train, contour, rotationAt, radius } from '../src/levels/winter-quarters/gearing.ts'
import { reachable } from './navigation.mjs'
import {
  start,
  aligned,
  stroke,
  detents,
  valid,
  pack,
  unpack,
  solved,
  upgrade,
  observations,
  wrap,
} from '../src/levels/winter-quarters/rules.ts'
import layout from '../src/levels/winter-quarters/layout.json' with { type: 'json' }
import { cameraClearance } from '../src/levels/winter-quarters/camera.ts'
import { opening, tour, orbit, orbitDuration } from '../src/levels/winter-quarters/tour.ts'

const near = (a, b, accuracy = 1e-8) => assert.ok(Math.abs(a - b) < accuracy, 'Tolerance exceeded')

test('The bridge exchanges energy between its two pendulums and damps at rest', () => {
  for (const outer of [true, false]) {
    const b = new Suspension()
    b.reset()
    b.push(outer, outer ? 1.02 : 0.815)
    const e = b.energy
    let swing = 0
    for (let i = 0; i < 3600; i++) {
      const energy = b.energy
      b.advance(step)
      swing = Math.max(swing, Math.abs(outer ? b.a : b.b))
      assert.ok(Math.abs(b.a) <= 0.316 && Math.abs(b.b) <= 0.703)
      assert.ok(b.energy <= energy + 1e-7)
    }
    assert.ok(swing > 0.01)
    assert.ok(b.energy / e < 1e-6)
  }
})

test('Each floating hull displaces its weight in still water and recovers after a dunk', async (t) => {
  await ready()
  const water = new WaveField()
  water.height = () => 0
  const sim = winterWorld(water)
  t.after(() => sim.dispose())
  const base = freeboard - iceThickness / 2
  const b = sim.ice.bodies[0]
  for (const [i, part] of sim.ice.bodies.entries()) {
    const s = pieces[i].size
    near(part.mass(), 917 * waterplaneArea * iceThickness * s ** 3, 0.00027)
    near(position(part).y + (s * iceThickness) / 2, 0.083 * s * iceThickness, 1e-7)
  }
  sim.advance()
  near(b.linvel().y, 0, 1e-5)
  for (const [y, f] of [
    [iceThickness, -g],
    [-iceThickness, g * (1000 / 917 - 1)],
  ]) {
    b.setTranslation(vec(river(3.26), y, 3.26), true)
    b.setLinvel(vec(), true)
    sim.advance()
    near(b.linvel().y / step, f, 0.012)
  }
  b.setTranslation(vec(river(3.26), base, 3.26), true)
  b.setLinvel(vec(), true)
  sim.ice.tap(0)
  assert.ok(b.linvel().y < 0)
  let max = 0
  for (let j = 0; j < 840; j++) {
    sim.advance()
    max = Math.max(max, Math.abs(base - position(b).y))
  }
  assert.ok(max > 0.017)
  near(position(b).y, base, 0.001)
  near(yAxis.clone().applyQuaternion(rotation(b)).y, 1, 0.001)
})

test('Dragged floes hit the banks and each other and stay right side up', async (t) => {
  await ready()
  const sim = winterWorld(),
    p = sim.physics
  t.after(() => sim.dispose())
  let seed = 54321,
    impacts = 0,
    shore = 0
  const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
  p.onImpact = ({ a, b }) => {
    if ([a, b].every((n) => n.startsWith('ice-'))) impacts++
    else if ([a, b].includes('frozen shelf')) shore++
  }
  for (let j = 0; j < 5400; j++) {
    const k = Math.floor(random() * pieces.length)
    const part = sim.ice.bodies[k]
    if (j % 91 === 0) {
      p.release()
      const anchor = position(part).add(vec(0.138, 0, -0.086).multiplyScalar(pieces[k].size))
      p.take(part, anchor, 4.313)
      p.move(vec((random() - 0.5) * 21, 0, (random() - 0.5) * 20))
    }
    if (random() < 0.113) sim.ice.tap(k, position(part).add(vec(random() - 0.5, 0, random() - 0.5)))
    sim.advance()
    sim.ice.bodies.forEach((b, i) => {
      const up = yAxis.clone().applyQuaternion(rotation(b))
      assert.ok(up.y > 0.5)
      const pos = position(b),
        size = pieces[i].size
      assert.ok(pos.y > -0.26 && pos.y < 0.08)
      for (const [x, z] of rim) {
        const c = vec(x * size, 0, z * size)
          .applyQuaternion(rotation(b))
          .add(pos)
        assert.ok(Math.abs(c.x - river(c.z)) <= lead(c.z))
      }
    })
  }
  assert.ok(shore > 0 && impacts > 0)
})
test('Quadratic drag converges to terminal speed from rest and after an upward gust', () => {
  for (const speed of [0.746, 0.91, 1.392, 3.44]) {
    for (const initial of [0, 1.6, -1.72]) {
      let vy = initial
      for (let i = 0; i < 480; i++) vy = flakeFall(vy, speed)
      near(vy, speed, 1e-7)
    }
  }
})
test('The cantilevers follow the inverse-square law and their free motion decays', () => {
  for (const i of lengths.keys()) {
    near(pitch(i) * lengths[i] ** 2, pitch(0) * lengths[0] ** 2)
    near(vibration(i, 1 / pitch(i)), 0)
    assert.ok(vibration(i, 0.25 / pitch(i)) > 0.0036)
    near(vibration(i, 3), 0)
  }
})
test('One stable ending, meaningful coupling and reversible moves, even across refreshes', () => {
  const all = reachable()
  assert.equal(all.length, detents ** start.length)
  const winners = all.filter(({ state }) => aligned(state))
  assert.equal(winners.length, 1)
  const [{ path, state: goal }] = winners
  assert.ok(path.length >= 6 && path.length <= 10)
  assert.ok(reachable([1, -1]).find((s) => aligned(s.state)).path.length >= 5)
  assert.ok(!aligned(start))
  const markers = [...observations.field, ...observations.library]
  assert.equal(new Set(markers.map((m) => m.key)).size, start.length)
  assert.ok(markers.every((m) => m.bearing === goal[m.key]))
  for (const { state, path } of all) {
    for (const open of [true, false]) {
      const saved = pack(open, state)
      if (saved) assert.ok(valid(saved))
      assert.deepEqual(unpack(saved), { open, settings: state })
      assert.equal(solved(saved), aligned(state))
      const pending = pack(open, state, true)
      assert.equal(valid(pending), aligned(state))
      assert.ok(!solved(pending))
    }
    const normal = new Carillon(),
      quick = new Carillon()
    for (const i of path) {
      assert.ok(normal.push(i, false))
      assert.ok(quick.push(i, true))
    }
    const resumed = new Carillon()
    resumed.reset(unpack(pack(true, state, normal.won)).settings)
    for (let i = 0; i < 280; i++) {
      normal.tick(step)
      resumed.tick(step)
    }
    for (const unit of [quick, normal, resumed]) {
      assert.deepEqual(unit.settings, state)
      assert.equal(unit.won, aligned(state))
      for (const [key, wheel] of unit.dials.entries()) near(wrap(wheel.angle), state[key])
      if (unit.won) {
        assert.ok(!unit.push(1, true))
        unit.clear()
        assert.ok(unit.won)
      }
    }
    if (!normal.won) {
      for (let key = 0; key < start.length; key++)
        assert.deepEqual(stroke(stroke(state, key), key, -1), state)
      normal.clear()
      normal.settle()
      assert.deepEqual(normal.settings, start)
      normal.dials.forEach((dial, i) => near(wrap(dial.angle), start[i]))
    }
  }
})
test('Historic accomplishments survive. Partial melodies cannot bypass a new puzzle', () => {
  for (const lid of [0, 1]) {
    for (const suffix of ['', '~']) assert.ok(solved(upgrade('w' + lid + '13023' + suffix)))
    assert.deepEqual(unpack(upgrade('w' + lid + '130')), { open: !!lid, settings: [...start] })
  }
  for (const file of [
    'w',
    'w4',
    'w0~',
    'w023~',
    'w13a',
    'w1111111',
    'b0',
    'w0+',
    'n1',
    'n134256',
    'n10000~',
    'n11111!!',
    'n00000\n',
  ])
    assert.ok(!valid(upgrade(file)))
})
test('The winter mechanisms follow the same path over irregular frames', async () => {
  await ready()
  function trace(schedule) {
    const bridge = new Suspension(),
      field = winterWorld(),
      organ = new Carillon()
    bridge.reset()
    const history = []
    let max = 0
    const advance = fixedClock((dt) => {
      bridge.advance(dt)
      field.advance()
      organ.tick(dt)
      max = Math.max(max, ...organ.fingers.map((f) => f.angle))
    })
    for (let j = 0; j < 4; j++) {
      bridge.push(!!(j % 2), 0.74)
      field.ice.tap(j)
      organ.push(j, false)
      for (const dt of schedule) advance.step(dt)
      history.push([
        bridge.a,
        bridge.b,
        bridge.va,
        bridge.vb,
        ...field.ice.bodies.flatMap((f) => [...position(f).toArray(), ...rotation(f).toArray()]),
        max,
        ...organ.fingers.map((p) => p.angle),
        ...organ.dials.map((p) => p.angle),
      ])
    }
    assert.ok(max > 0.095 && max <= keyThrow)
    field.dispose()
    return history
  }
  const expected = trace([1])
  for (const hz of [15, 24, 30, 60, 90, 120, 144])
    assert.deepEqual(trace(Array(hz).fill(1 / hz)), expected)
  assert.deepEqual(trace([0.011, 0.243, 0.094, 0.041, 0.207, 0.154, 0.25]), expected)
})
function segments(i, t) {
  const p = train[i],
    a = rotationAt(i, t)
  const l = contour(p.teeth).map(([x, y]) => [
    p.x + x * Math.cos(a) - y * Math.sin(a),
    p.y + y * Math.cos(a) + x * Math.sin(a),
  ])
  return l.map((p, j) => [p, l[(j + 1) % l.length]])
}
const area = ([u, v], [a, b], [x, y]) => (a - u) * (y - v) - (b - v) * (x - u)
function intersects(a, b) {
  for (const [p, q] of a)
    for (const [x, y] of b) {
      if (Math.max(x[0], y[0]) < Math.min(p[0], q[0]) || Math.min(x[0], y[0]) > Math.max(p[0], q[0]))
        continue
      if (area(p, q, x) * area(p, q, y) < 0 && area(x, y, p) * area(x, y, q) < 0) return true
    }
  return false
}
test('The actual tooth profiles stay clear across a full meshing cycle', () => {
  const driver = train[0]
  for (let i = 1; i < train.length; i++) {
    const wheel = train[i]
    near(
      radius(driver.teeth) + radius(wheel.teeth),
      Math.hypot(driver.x - wheel.x, driver.y - wheel.y),
    )
    near((rotationAt(i, 1) - rotationAt(i, 0)) * wheel.teeth, -driver.teeth)
    for (let j = 0; j <= 72; j++) {
      const a = (j * 2 * Math.PI) / driver.teeth / 72
      assert.ok(!intersects(segments(0, a), segments(i, a)))
    }
  }
})
test('The exterior resists zooming through the shell and the interior stays accessible', () => {
  const guard = cameraClearance(() => 1.24)
  const target = vec(...layout.head.at)
  for (let j = 0; j < 90; j++) {
    const eye = target.clone().add(vec(Math.cos(j * 0.137), Math.sin(j * 0.448), Math.sin(j * 0.137)))
    guard(eye, target, false)
    assert.ok(eye.y >= 1.414 - 1e-6)
    if (eye.y > 1.415) assert.ok(eye.distanceTo(target) > 3.99)
  }
  const front = target.clone().add(vec(0.18, -0.1, 1.2)),
    before = front.clone()
  guard(front, target, true)
  near(front.distanceTo(before), 0)
})

test('The orbit repeats smoothly with no step in its position or velocity', () => {
  const nearEdge = 0.0001
  for (let i = 0; i <= 144; i++) {
    const a = orbit(i / 12),
      b = orbit(i / 12 + orbitDuration)
    for (const key of ['yaw', 'pitch', 'width', 'height']) near(a[key], b[key])
    a.target.forEach((x, j) => near(x, b.target[j]))
  }
  for (const key of ['yaw', 'pitch', 'width', 'height']) {
    const before = orbit(orbitDuration - nearEdge)[key],
      after = orbit(nearEdge)[key]
    near(orbit(0)[key], opening[key])
    near(orbit(0)[key] - before, after - orbit(0)[key])
  }
})

test('The tour returns continuously to its opening frame in landscape and portrait', () => {
  assert.deepEqual(tour(0), opening)
  const end = tour(38.4 - 0.00001)
  near(end.yaw, opening.yaw)
  near(end.pitch, opening.pitch)
  end.target.forEach((v, i) => near(v, opening.target[i]))
  assert.equal(tour(38.4), undefined)
  for (let i = 0; i < 2304; i++) {
    const s = tour(i / 60)
    assert.ok(s.height > 2 && s.width > 4 && s.pitch > 0)
    for (const aspect of [16 / 9, 390 / 844])
      assert.ok(Number.isFinite(Math.max(s.height, s.width / aspect)))
  }
})
