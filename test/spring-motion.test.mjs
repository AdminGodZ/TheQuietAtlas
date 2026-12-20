import test from 'node:test'
import assert from 'node:assert/strict'
import { WaveField } from '../src/physics/waves.ts'
import { position, rotation, ready, vec, yAxis } from '../src/physics/world.ts'
import { g, step, fixedClock } from '../src/world/motion.ts'
import site from '../src/levels/porcelain-spring/layout.json' with { type: 'json' }
import {
  opening,
  views,
  tour,
  duration,
  orbit,
  orbitDuration,
} from '../src/levels/porcelain-spring/tour.ts'
import { cameraClearance } from '../src/levels/porcelain-spring/camera.ts'
import { spa, bathLevel } from '../src/levels/porcelain-spring/floats.ts'
import { falls, flight, drop } from '../src/levels/porcelain-spring/hydraulics.ts'

const near = (x, y, tol = 0.000001) => assert.ok(Math.abs(x - y) < tol, x + ' differs from ' + y)
test('Each stream reaches its receiving pool under gravity at constant volume flux', () => {
  for (const f of falls) {
    const start = drop(f, 0),
      end = drop(f, flight(f))
    near(end.point.y, f.end)
    if (f.target >= 0) {
      const { center, rx, rz } = site.baths[f.target]
      assert.ok(Math.hypot((end.point.x - center[0]) / rx, (end.point.z - center[2]) / rz) < 1)
    }
    for (let i = 0; i <= 64; i++) {
      const age = (i / 64) * flight(f)
      const a = drop(f, age)
      near(a.width * a.depth * a.velocity, start.width * start.depth * start.velocity)
      near(a.velocity ** 2, f.speed ** 2 + 2 * g * (f.lip.y - a.point.y))
      near(a.across.dot(a.vertical), 0)
    }
  }
})
test('The fountain cycles under load, the pail stays afloat and fixed-rate dynamics agree across refresh rates', async (t) => {
  await ready()
  function scene() {
    const fields = site.baths.map(() => new WaveField())
    const a = spa(fields)
    t.after(() => a.physics.dispose())
    let count = 0,
      n = 0,
      minPitch = 1,
      maxPitch = -1
    const clock = fixedClock((dt) => {
      if (n === 129) fields[3].strike(6.96, 2.68, 2.837)
      if (n === 350) a.push(a.pail)
      if (n === 420) a.physics.take(a.pail, position(a.pail))
      if (n > 420 && n <= 510) a.physics.move(vec(68, -7, 24))
      if (n === 511) a.physics.release()
      fields.forEach((f) => (f.time += dt))
      a.advance(() => count++)
      minPitch = Math.min(minPitch, a.trough.pitch())
      maxPitch = Math.max(maxPitch, a.trough.pitch())
      assert.ok(vec().copy(yAxis).applyQuaternion(rotation(a.pail)).y > 0.936)
      assert.ok(Math.abs(position(a.pail).y - bathLevel(3) - 0.164) < 0.131)
      for (const { b, index } of a.fruit) {
        const { center, rx, rz } = site.baths[index]
        const { x, y, z } = position(b)
        assert.ok(Math.hypot((x - center[0]) / rx, (z - center[2]) / rz) < 1)
        assert.ok(Math.abs(y - bathLevel(index)) < 0.159)
      }
      n++
    })
    return { a, clock, metrics: () => ({ count, n, minPitch, maxPitch }) }
  }
  const a = scene(),
    b = scene()
  for (let i = 0; i < 31 * 24; i++) a.clock.step(1 / 24)
  for (let i = 0; i < 31 * 144; i++) b.clock.step(1 / 144)
  const { n, count, minPitch, maxPitch } = a.metrics()
  assert.equal(n, 31 / step)
  assert.ok(count >= 2)
  near(minPitch, site.rocker.low, 0.004)
  near(maxPitch, site.rocker.pitch, 0.004)
  assert.deepEqual(a.metrics(), b.metrics())
  near(position(a.a.pail).distanceTo(position(b.a.pail)), 0)
  a.a.reset()
  near(position(a.a.pail).distanceTo(vec(...site.bucket.at)), 0)
})

test('Story camera, inspection poses and repeatable orbit stay clear of solid volumes', () => {
  const guard = cameraClearance()
  const validate = (s, aspect) => {
    const t = vec(...s.target)
    const span = Math.max(opening.width / aspect, opening.height)
    const distance = (Math.max(s.width / aspect, s.height) * opening.distance) / span
    const eye = vec()
      .setFromSphericalCoords(distance, Math.PI / 2 - s.pitch, s.yaw)
      .add(t)
    const before = eye.clone()
    guard(eye, t)
    assert.ok(eye.y > 0.15)
    near(before.distanceTo(eye), 0, 0.0001)
  }
  for (const aspect of [0.463, 1, 16 / 9]) {
    for (const view of Object.values(views)) validate(view, aspect)
    for (let k = 0; k < duration / step; k += 7) validate(tour(k * step), aspect)
    for (let k = 0; k < orbitDuration / step; k += 5) validate(orbit(k * step), aspect)
  }
  assert.equal(tour(duration), undefined)
  const first = orbit(0),
    last = orbit(orbitDuration)
  near(first.yaw, last.yaw)
  near(first.pitch, last.pitch)
  near(first.width, last.width)
  near(first.height, last.height)
  for (const [i, n] of first.target.entries()) near(n, last.target[i])
})
