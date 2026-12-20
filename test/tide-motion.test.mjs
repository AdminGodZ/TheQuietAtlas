import assert from 'node:assert/strict'
import test from 'node:test'
import { ready, position, rotation, pointOn, vec, yAxis } from '../src/physics/world.ts'
import { WaveField } from '../src/physics/waves.ts'
import { step, g } from '../src/world/motion.ts'
import { pennant } from '../src/levels/velvet-tide/pennant.ts'
import { cameraClearance } from '../src/levels/velvet-tide/camera.ts'
import { orbit, tour, opening, orbitDuration, duration } from '../src/levels/velvet-tide/tour.ts'
import {
  works,
  anchorDepth,
  trim,
  lanternMass,
  painter,
  toAngle,
} from '../src/levels/velvet-tide/machinery.ts'
import layout from '../src/levels/velvet-tide/layout.json' with { type: 'json' }

const { buoys, float, bell } = layout
const epsilon = (x, y, limit = 0.0001) =>
  assert.ok(Math.abs(x - y) < limit, 'Outside physical tolerance')
await ready()
test('Hydrostatic displacement, heave recovery and clearance of the hanging lines', (t) => {
  const flat = new WaveField()
  flat.height = () => 0
  const sim = works(flat)
  t.after(() => sim.dispose())
  const b = sim.floats[0]
  epsilon(b.mass(), lanternMass)
  sim.advance()
  epsilon(b.translation().y, trim)
  const init = position(b)
  for (const [y, expected] of [
    [0.35, -g],
    [-0.32, g * (1000 / float.density - 1)],
  ]) {
    b.setTranslation(init.clone().setY(y), true)
    b.setLinvel(vec(), true)
    sim.advance()
    epsilon(b.linvel().y / step, expected, 0.039)
  }
  b.setTranslation(init, true)
  b.setLinvel(vec(), true)
  sim.nudge(0)
  assert.ok(b.linvel().y < 0)
  for (let j = 0; j < 1200; j++) sim.advance()
  epsilon(b.translation().y, trim, 0.002)
})
test('Towed lamps drift, collide and stay upright even under abrupt reversals', (t) => {
  const sim = works(),
    p = sim.physics
  t.after(() => sim.dispose())
  let seed = 45123,
    touches = 0
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
  p.onImpact = ({ a, b }) => {
    if (a.startsWith('float-') && b.startsWith('float-')) touches++
  }
  for (let j = 0; j < 7080; j++) {
    if (j % 162 === 0) {
      const k = Math.floor(3 * rand()),
        b = sim.floats[k]
      p.take(b, position(b).add(vec(0.06, 0, 0)), 4.24)
      p.move(vec(-4.637 + rand() * 3 - 1.5, 0, 6.342 + 2 * rand()))
      sim.nudge(k)
    }
    if (j % 82 === 0) sim.nudge(Math.floor(3 * rand()))
    sim.advance()
    for (let i = 0; i < sim.floats.length; i++) {
      const b = sim.floats[i],
        [x, z] = buoys[i],
        base = position(b)
      const tether = pointOn(b, vec(0, -float.height * 0.5, 0)).distanceTo(vec(x, -anchorDepth, z))
      assert.ok(tether < painter + 0.003)
      assert.ok(yAxis.clone().applyQuaternion(rotation(b)).y > 0.904)
      assert.ok(Math.abs(base.y - trim) < 0.145)
      for (const other of sim.floats.slice(0, i))
        assert.ok(position(other).distanceTo(base) > 2 * float.radius - 0.006)
    }
  }
  assert.ok(touches > 0)
  assert.ok(sim.water.events.some((e) => e.gain > 0 && e.at >= 0))
})
test('Only real strikes sound the bell, and the paddle dissipates energy through immersion', (t) => {
  const sim = works()
  t.after(() => sim.dispose())
  let hits = 0,
    drops = 0
  sim.physics.onImpact = ({ a, b }) => {
    if (new Set([a, b]).has('clapper')) hits++
  }
  sim.onSpray(() => drops++)
  for (let j = 0; j < 120; j++) sim.advance()
  assert.equal(hits + drops, 0)
  sim.spin()
  sim.ring()
  let speed = Math.abs(sim.paddle.angvel().z)
  for (let i = 0; i < 2400; i++) {
    sim.advance()
    const v = Math.abs(sim.paddle.angvel().z)
    assert.ok(v <= speed + 0.0001)
    speed = v
    const theta = toAngle(rotation(sim.bell))
    assert.ok(Math.abs(theta) < bell.limit + 0.003)
    assert.ok(Math.abs(theta - toAngle(rotation(sim.clapper))) < 0.38)
    epsilon(position(sim.bell).distanceTo(vec(...bell.at)), 0, 0.001)
  }
  assert.ok(hits > 0 && drops > 0)
  assert.ok(speed < 0.029)
})

test('All three pennants retain their seams under alternating gusts', () => {
  for (let j = 0; j < 3; j++) {
    const { tick, pins, points } = pennant(j)
    let motion = 0
    for (let i = 0; i < 1250; i++) {
      tick(i * step, i % 263 < 53 ? 1.141 : 0.126)
      for (let k = 0; k < points.length; k++) {
        const pt = points[k]
        if (k % 23 === 0) {
          assert.ok(pt.equals(pins[k]))
          continue
        }
        const ratio = pt.distanceTo(points[k - 1]) / pins[k].distanceTo(pins[k - 1])
        assert.ok(ratio > 0.84 && ratio < 1.16)
        assert.ok(pt.x < 0 && pt.y > -1.41)
        motion = Math.max(motion, Math.abs(pt.z))
      }
    }
    assert.ok(motion > 0.167)
  }
})
test('Both dolly paths close at the play camera and avoid the solid hull and roofs', () => {
  const guard = cameraClearance()
  for (let [fn, end] of [
    [orbit, orbitDuration],
    [tour, duration],
  ]) {
    for (let s of [0, end - 0.00001]) {
      const pose = fn(s)
      for (const key of ['yaw', 'pitch', 'width', 'height']) epsilon(pose[key], opening[key])
      opening.target.forEach((v, i) => epsilon(v, pose.target[i]))
    }
    for (let j = 0; j < end * 60; j++) {
      const pose = fn(j / 60)
      for (const aspect of [1, 16 / 9, 390 / 844]) {
        const base = Math.max(opening.height, opening.width / aspect)
        const distance = (Math.max(pose.height, pose.width / aspect) * opening.distance) / base
        const target = vec(...pose.target)
        const eye = vec()
          .setFromSphericalCoords(distance, Math.PI / 2 - pose.pitch, pose.yaw)
          .add(target)
        const before = eye.clone()
        guard(eye, target)
        epsilon(before.distanceTo(eye), 0)
      }
    }
  }
  assert.equal(tour(duration), undefined)
  const eye = vec(0, 2, 0)
  guard(eye, vec(0, 2, -2))
  assert.ok(eye.z > 2.933)
})
