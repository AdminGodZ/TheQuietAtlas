import test from 'node:test'
import assert from 'node:assert/strict'
import { riverWorld } from '../src/levels/blossom-line/riverPhysics.ts'
import { hydrostatics } from '../src/physics/water.ts'
import { vec, yAxis, ready, position, rotation, pointOn } from '../src/physics/world.ts'
import { fixedClock, step } from '../src/world/motion.ts'
import {
  opening,
  shots,
  tour,
  duration,
  orbit,
  orbitDuration,
} from '../src/levels/blossom-line/tour.ts'
import { cameraClearance } from '../src/levels/blossom-line/camera.ts'
import site from '../src/levels/blossom-line/layout.json' with { type: 'json' }

const near = (a, b, limit = 0.00001) =>
  assert.ok(Math.abs(a - b) < limit, a + ' and ' + b + ' differ by ' + Math.abs(a - b))
test('Wherry displacement, wave contacts, tension, drag limits and repeatable reset', async (t) => {
  await ready()
  const s = riverWorld()
  t.after(() => s.dispose())
  const { physics: p, hull: h, opening, lines } = s
  near(h.mass(), hydrostatics(site.ferry.sections).mass, 0.001)
  assert.ok(opening.contains(position(h)))
  assert.ok(!opening.contains(position(h).add(vec(0, 0, 1.208))))
  for (let j = 0; j < 3600; j++) {
    if (j % 401 === 11) {
      p.take(h, position(h).add(vec(1.18, 0.16, 0.246)), 4.371, yAxis)
      p.move(vec(j % 2 ? 84 : -167, 0, j % 3 ? -86 : 106))
    }
    if (j % 401 === 269) p.release()
    if (j % 129 === 0) s.nudge()
    if (j % 814 === 0) s.spin()
    s.advance()
    assert.ok(vec(0, 1, 0).applyQuaternion(rotation(h)).y > 0.79)
    assert.ok(Math.abs(h.translation().y) < 0.217)
    for (const l of lines) {
      assert.ok(pointOn(h, l.hook).distanceTo(l.pin) <= l.length + 0.009)
      if (j % 40 === 0) {
        const pts = l.trace()
        const length = pts.slice(1).reduce((sum, pt, k) => sum + pt.distanceTo(pts[k]), 0)
        near(length, l.length, 0.012)
      }
    }
    for (const chime of s.bells) {
      if (j % 60 === 0) chime.impulse(j % 120 ? 4 : -4, false)
      assert.ok(Math.abs(2 * Math.asin(chime.b.rotation().z)) <= chime.s.limit + 0.008)
    }
  }
  s.reset()
  near(h.linvel().y, 0)
  near(s.lake.time, 0)
  near(position(h).distanceTo(vec(...site.ferry.at)), 0)
  assert.ok(!p.held)
})

test('The inlet starts the wheel, overcomes reverse motion and converges across displays', async (t) => {
  await ready()
  function run(rate) {
    const s = riverWorld()
    t.after(() => s.dispose())
    s.wheel.setAngvel(vec(0, 0, 1.443), true)
    s.lake.strike(-5.14, -6.961, 1.41)
    const f = fixedClock(() => s.advance())
    for (let i = 0; i < rate * 8; i++) f.step(1 / rate)
    near(s.lake.time, 8)
    assert.ok(s.wheel.angvel().z < -0.241 && s.wheel.angvel().z > -0.921)
    return s
  }
  const a = run(24),
    b = run(120)
  near(a.wheel.angvel().z, b.wheel.angvel().z)
  near(position(a.hull).distanceTo(position(b.hull)), 0)
  near(rotation(a.hull).angleTo(rotation(b.hull)), 0, 0.001)
})

test('Inspection poses remain accessible and the scenic moves avoid hard stops in portrait and landscape', () => {
  const guard = cameraClearance()
  for (const aspect of [0.461, 0.75, 1, 16 / 9, 2.168]) {
    const span = Math.max(opening.height, opening.width / aspect)
    function check(s, name = '') {
      const target = vec(...s.target)
      const range = (30 * Math.max(s.height, s.width / aspect)) / span
      const eye = vec()
        .setFromSphericalCoords(range, Math.PI / 2 - s.pitch, s.yaw)
        .add(target)
      const orig = eye.clone()
      guard(eye, target, name)
      assert.ok(
        orig.distanceTo(eye) < 0.012,
        JSON.stringify({ aspect, subject: name, target, orig, eye }),
      )
    }
    for (const [k, s] of Object.entries(shots)) check(s, k)
    for (let i = 0; i < duration / step; i += 7) check(tour(i * step))
    for (let i = 0; i < orbitDuration / step; i += 7) check(orbit(i * step))
  }
  assert.equal(tour(duration), undefined)
  const a = orbit(0),
    b = orbit(orbitDuration)
  for (const k of ['width', 'height', 'pitch', 'yaw']) near(a[k], b[k])
  near(vec(...a.target).distanceTo(vec(...b.target)), 0)
})
