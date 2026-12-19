import assert from 'node:assert/strict'
import test from 'node:test'
import {
  Carriers,
  Pivot,
  Discharge,
  fixedClock,
  g,
  step,
  railway,
  positionFor,
  massOf,
  fallTime,
  fallDistance,
  exitSpeed,
} from '../src/levels/blossom-line/mechanics.ts'

const near = (a, b, tolerance = 1e-8) =>
  assert.ok(Math.abs(a - b) < tolerance, 'physical tolerance exceeded')
test('Free suspension agrees with the small-angle period, then dissipates energy', () => {
  const length = 0.68,
    body = new Pivot(length, 0)
  body.angle = 0.01
  const peaks = []
  for (let i = 0; i < 2200; i++) {
    const old = body.velocity
    body.advance(step)
    if (old > 0 && body.velocity <= 0) peaks.push(i * step)
  }
  near((peaks.at(-1) - peaks[0]) / (peaks.length - 1), 2 * Math.PI * Math.sqrt(length / g), 0.003)
  const bell = new Pivot(0.31, 1.7)
  bell.push(2)
  const energy = () =>
    0.5 * (bell.length * bell.velocity) ** 2 + g * bell.length * (1 - Math.cos(bell.angle))
  const start = energy()
  for (let i = 0; i < 1200; i++) {
    bell.advance(step)
    assert.ok(energy() <= start)
  }
  assert.ok(energy() < start * 1e-6)
})

test('All reachable transitions respect travel limits, cable length and stationary equilibrium', () => {
  let stops = 0,
    transitions = 0
  for (let i = 0; i < 8; i++) {
    const check = new Carriers()
    check.reset(i)
    for (let j = 0; j < 120; j++) check.advance(step)
    if (check.locked) {
      stops++
      continue
    }
    for (let n = 0; n < 3; n++) {
      const model = new Carriers()
      model.reset(i)
      assert.ok(model.transfer(n))
      assert.ok(!model.transfer(n))
      let contact = 0,
        attached = false,
        free = false
      for (let j = 0; j < 3600 && !model.atRest; j++) {
        model.advance(step)
        const q = model.q
        assert.ok(q >= 0 && q <= railway.track)
        near(model.carHeight + model.trayHeight, railway.lower + railway.counter)
        assert.ok(model.trayHeight - 0.135 > 0.71 && model.carHeight > 0.71)
        assert.ok(railway.axle - Math.max(model.carHeight, model.trayHeight) > 1.55)
        assert.ok(Math.abs(model.velocity) < 1.5)
        if (model.held) {
          if (model.held.attached) attached = true
          else if (attached) free = true
          const bed = model.held.load ? model.trayHeight + 0.035 : railway.shelf
          if (free) assert.ok(model.held.y >= bed)
        }
        if (model.impact > 0) contact++
        if (model.locked) assert.equal(model.velocity, 0)
      }
      assert.ok(attached && free)
      assert.equal(contact, 1)
      assert.ok(model.atRest)
      near(model.q, positionFor(massOf(i ^ (1 << n))), 0.047)
      transitions++
    }
  }
  assert.equal(stops, 1)
  assert.equal(transitions, 21)
})

test('Mechanical history agrees across slow, high refresh and irregular displays', () => {
  function history(schedule) {
    const model = new Carriers(),
      chime = new Pivot(0.438, 0.85)
    const advance = fixedClock((dt) => {
      model.advance(dt)
      chime.advance(dt)
    })
    const states = []
    for (let i = 0; i < 12; i++) {
      if (i % 4 === 0) {
        model.transfer(i / 4)
        chime.push(2.4)
      }
      for (const dt of schedule) advance.step(dt)
      states.push([model.q, model.mask, model.velocity, model.hook.y, model.locked, chime.angle])
    }
    return states
  }
  const reference = history([1])
  for (const fps of [15, 24, 30, 60, 90, 120, 144])
    assert.deepEqual(history(Array(fps).fill(1 / fps)), reference)
  assert.deepEqual(history([0.007, 0.18, 0.014, 0.009, 0.19, 0.24, 0.11, 0.25]), reference)
})

test('Pressure head and ballistic flight match the water drop and retain emission history', () => {
  for (const height of [0.01, 0.315, 0.592, 1.332, 3.48]) {
    const t = fallTime(height)
    near(fallDistance(t), height)
    near(0.5 * (g * t) ** 2, g * height)
    near(exitSpeed(height) ** 2 / 2, g * height)
    near(exitSpeed(height, 0.91), 0.91 * Math.sqrt(2 * g * height))
  }
  const stream = new Discharge(0.91)
  stream.emit(1)
  for (let i = 1; i <= 90; i++) {
    stream.emit(0)
    near(stream.sample(step * i), 1)
    near(stream.sample(step * (i - 0.5)), 0.5)
    near(stream.sample(0), 0)
  }
  for (let i = 0; i < 120; i++) stream.emit(0)
  near(stream.sample(90 * step), 0)
  stream.fill(0.25)
  near(stream.sample(0.63), 0.25)
})

test('A contact transfers momentum and a released carrier dissipates mechanical energy', () => {
  for (const i of railway.masses.keys()) {
    const c = new Carriers()
    c.transfer(i)
    for (let j = 0; j < 1200 && !c.impact; j++) c.advance(step)
    const moving = 24 + (2 * 0.134) / railway.radius ** 2 + railway.masses[i]
    assert.ok(c.impact > 0)
    near(c.impact, c.velocity * moving)
    near(c.impact, railway.masses[i] * Math.sqrt(2 * g * 0.156))
    const load = railway.masses[i]
    const energy = () => 0.5 * moving * c.velocity ** 2 + 0.5 * 56 * c.q ** 2 - load * g * c.q
    for (let n = 0; n < 2100; n++) {
      const start = energy()
      c.advance(step)
      assert.ok(energy() <= start + 1e-6)
    }
    assert.ok(c.atRest)
  }
})

test('Stops withstand repeated impacts and all inputs settle after a reversal', () => {
  const slider = new Pivot(0, 9, 35, 1, 0)
  for (let i = 0; i < 960; i++) {
    if (i % 90 === 0) {
      slider.target = 1 - slider.target
      slider.push(slider.target ? 5 : -5)
    }
    slider.advance(step)
    assert.ok(slider.angle >= 0 && slider.angle <= 1)
  }
  for (let j = 0; j < 480; j++) slider.advance(step)
  near(slider.angle, slider.target)
  const model = new Carriers()
  for (let j = 0; j < 3; j++) {
    assert.ok(model.transfer(j))
    for (let n = 0; n < 1200 && model.held; n++) model.advance(step)
    assert.ok(model.transfer(j))
    for (let n = 0; n < 4800 && !model.atRest; n++) model.advance(step)
    assert.equal(model.mask, 0)
    assert.ok(model.atRest && !model.locked)
    near(model.velocity, 0)
  }
})
