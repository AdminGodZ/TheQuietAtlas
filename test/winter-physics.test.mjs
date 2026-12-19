import assert from 'node:assert/strict'
import test from 'node:test'
import { step, fixedClock, g } from '../src/world/motion.ts'
import {
  Suspension,
  Floe,
  Carillon,
  flakeFall,
  pitch,
  lengths,
  vibration,
  keyThrow,
} from '../src/levels/winter-quarters/mechanics.ts'
import { train, contour, rotationAt, radius } from '../src/levels/winter-quarters/gearing.ts'
import { score, valid, pack, unpack, solved } from '../src/levels/winter-quarters/rules.ts'
import { opening, tour } from '../src/levels/winter-quarters/tour.ts'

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

test('Buoyancy equals displaced water weight, and a disturbed slab returns to its waterline', () => {
  const f = new Floe()
  near(f.force, 0)
  near(f.height / 2 + f.y, f.height * (1 - 917 / 1000))
  f.y = f.height
  near(f.force, -g * f.mass)
  f.y = -f.height
  near(f.force, g * f.width * f.depth * f.height * (1000 - 917))
  f.reset()
  f.push(0.462)
  assert.ok(f.vy < 0)
  let max = 0
  for (let j = 0; j < 1800; j++) {
    f.advance(step)
    max = Math.max(max, Math.abs(f.rest - f.y))
  }
  assert.ok(max > 0.017)
  near(f.y, f.rest, 1e-6)
  near(f.roll.angle, 0, 0.001)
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
test('One stable ending, every other input reversible, including after a refresh', () => {
  let total = 0,
    solutions = 0
  function visit(prefix) {
    const validPrefix = prefix.length < score.length
    if (validPrefix) {
      for (const flag of [true, false]) {
        const save = pack(flag, prefix)
        if (save) assert.ok(valid(save) && !solved(save))
        assert.deepEqual(unpack(save), { open: flag, notes: prefix })
      }
      for (let i = 0; i < lengths.length; i++) visit([...prefix, i])
      return
    }
    ++total
    const c = new Carillon()
    for (const v of prefix) assert.ok(c.push(v, false))
    assert.ok(c.busy)
    assert.ok(!c.push(0, false))
    const normal = pack(false, prefix)
    const pending = pack(false, prefix, true)
    assert.equal(valid(pending), c.won)
    assert.ok(!solved(pending))
    assert.equal(solved(normal), c.won)
    if (c.won) {
      ++solutions
      c.reset(unpack(pending).notes)
      assert.ok(c.won)
    }
    for (let j = 0; j < 181; j++) c.tick(step)
    if (!c.won) assert.ok(!c.busy && c.notes.length === 0)
    const quick = new Carillon()
    for (const v of prefix) quick.push(v, true)
    assert.equal(quick.won, c.won)
    assert.equal(quick.notes.length, c.notes.length)
  }
  visit([])
  assert.equal(total, 4 ** score.length)
  assert.equal(solutions, 1)
  for (const file of ['w', 'w4', 'w0~', 'w023~', 'w13a', 'w1111111', 'b0', 'w0+'])
    assert.ok(!valid(file))
})
test('The winter mechanisms follow the same path over irregular frames', () => {
  function trace(schedule) {
    const bridge = new Suspension(),
      floe = new Floe(),
      organ = new Carillon()
    bridge.reset()
    const history = []
    let max = 0
    const advance = fixedClock((dt) => {
      bridge.advance(dt)
      floe.advance(dt)
      organ.tick(dt)
      max = Math.max(max, ...organ.fingers.map((f) => f.angle))
    })
    for (let j = 0; j < 4; j++) {
      bridge.push(!!(j % 2), 0.74)
      floe.push(j % 2 ? 0.88 : -0.51)
      organ.push(j, false)
      for (const dt of schedule) advance.step(dt)
      history.push([
        bridge.a,
        bridge.b,
        bridge.va,
        bridge.vb,
        floe.roll.angle,
        floe.y,
        max,
        ...organ.fingers.map((p) => p.angle),
      ])
    }
    assert.ok(max > 0.095 && max <= keyThrow)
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
    near(radius(driver.teeth) + radius(wheel.teeth), Math.hypot(driver.x - wheel.x, driver.y - wheel.y))
    near((rotationAt(i, 1) - rotationAt(i, 0)) * wheel.teeth, -driver.teeth)
    for (let j = 0; j <= 72; j++) {
      const a = (j * 2 * Math.PI) / driver.teeth / 72
      assert.ok(!intersects(segments(0, a), segments(i, a)))
    }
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
