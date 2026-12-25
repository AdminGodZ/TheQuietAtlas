import test from 'node:test'
import assert from 'node:assert/strict'
import { withIsland } from '../art/saffron-sphinx/assembly.mjs'
import { expedition, inspectMotion } from './horizon.mjs'
import { useCamera, chromiumStart } from './isles.mjs'
import {
  initial,
  other,
  raised,
  points,
  roads,
  labels,
  exits,
  pack,
  unpack,
  valid,
  solved,
  complete,
  walk,
  all,
  buried,
  upgrade,
} from '../src/levels/saffron-sphinx/rules.ts'
import { stride, rest, duration, route } from '../src/levels/saffron-sphinx/gait.ts'
import * as camera from '../src/levels/saffron-sphinx/tour.ts'
import city from '../src/levels/saffron-sphinx/layout.json' with { type: 'json' }
const id = 'saffron-sphinx'
const forward = (s) =>
  exits[s.terrace].map((r) => walk(s, other(r, s.terrace))).filter((n) => n.trail.length > s.trail.length)
// Follow every journey that never turns back, to its end.
function explore() {
  const queue = [initial()],
    done = [],
    each = new Map(),
    stuck = { early: 0, late: 0 }
  for (const s of queue) {
    if (complete(s)) {
      done.push(s)
      continue
    }
    const ways = forward(s)
    if (!ways.length) stuck[s.offerings === all ? 'late' : 'early']++
    for (const next of ways) {
      queue.push(next)
      each.set(s.terrace + '-' + next.terrace, { s, next })
      each.set(next.terrace + '-' + s.terrace, { s: next, next: s })
    }
  }
  return { queue, done, each, stuck }
}
const { queue, done, each, stuck } = explore()
let at = 0
const journey = done[0].trail.map((k) => (at = other(roads[k], at)))
test('One journey in thousands finds every scarab and still has a road home', () => {
  assert.ok(queue.length > 3500)
  assert.equal(done.length, 1)
  assert.ok(journey.length > 15)
  // Most wrong turns only show later, many with all four scarabs in hand.
  assert.ok(stuck.early > 800 && stuck.late > 300)
  let seed = 5,
    lucky = 0
  for (let i = 0; i < 40000; i++) {
    let s = initial()
    for (let ways = forward(s); ways.length && !complete(s); ways = forward(s))
      s = ways[(seed = (seed * 48271) % 2147483647) % ways.length]
    lucky += Number(complete(s))
  }
  assert.ok(lucky < 10)
})
test('The sand takes every road but the last, and turning back undoes a whole stride', () => {
  assert.equal(each.size, 2 * roads.length)
  for (const [i, r] of roads.entries()) assert.ok(!r.gate || city.sinks.includes(i))
  for (const s of queue) {
    const key = pack(s)
    assert.deepEqual(unpack(key), s)
    assert.ok(key.length <= 80 && !solved(key))
    assert.equal(valid(key), key !== '')
    const last = s.trail.at(-1)
    assert.deepEqual(
      roads.keys().filter((k) => buried(k, s)).toArray(),
      s.trail.slice(0, -1).toSorted((a, b) => a - b),
    )
    for (const [k, r] of roads.entries()) {
      const i = other(r, s.terrace)
      if (i < 0 || k === last || complete(s)) continue
      const next = walk(s, i)
      assert.equal(next !== s, raised(r, s) && !s.trail.includes(k))
      if (next !== s && !complete(next)) assert.deepEqual(walk(next, s.terrace), s)
    }
  }
  assert.ok(solved(pack(done[0], true)))
  assert.equal(walk(done[0], journey.at(-2)), done[0])
  for (const s of ['sr', 'sr9', 'sr0!', 'sr00', 'sr-1', 'sx1', pack(done[0]).slice(0, -1)])
    assert.equal(valid(s), false)
  assert.equal(upgrade('sxk5'), '')
  assert.equal(upgrade('sx1k5!'), '')
  assert.equal(upgrade(pack(queue[9])), pack(queue[9]))
})
test('Stance feet hold their ground. All four paw soles clear both breaks in grade on every ramp', () => {
  for (const { s, next } of each.values()) {
    const { height, run } = route(s.terrace, next.terrace)
    let last
    for (let i = 0; i <= 240; i++) {
      const f = stride(s, next, (duration(s, next) * i) / 240, rest(s.terrace))
      if (last) assert.ok(last.anchor.distanceTo(f.anchor) < 0.065)
      for (const d of [-1, 1])
        for (const j of [-1, 1]) {
          const { foot, tilt, swing } = f.leg(d, j)
          const s0 = run * f.fraction + foot.z
          for (const u of [-0.121, 0, 0.15]) {
            const y = f.anchor.y + foot.y + Math.sin(tilt) * u
            assert.ok(y > height(s0 + u * Math.cos(tilt)) + 0.026)
          }
          if (last && last.leg(d, j).swing < 1e-6 && swing < 1e-6) {
            assert.ok(Math.abs(s0 - last.leg(d, j).foot.z - last.fraction * run) < 0.0001)
          }
        }
      last = f
    }
    assert.equal(last.fraction, 1)
  }
})
test('Direct touch reaches all four neighbourhoods across rotations and a reload', async (t) => {
  const a = await expedition(t, id, camera)
  let current = '',
    state = initial()
  await a.resize(390, 844)
  for (const [j, i] of journey.entries()) {
    if (j === 4) await a.resize(850, 390)
    if (j === 8 || j === 15) await a.resize(1220, 753)
    if (j === 11) {
      await a.resume()
      assert.equal(await a.state(), pack(state))
      current = ''
      await a.resize(375, 812)
    }
    const dest = points[i][2] < -1.64 ? 'pass' : 'city'
    if (dest !== current) {
      await a.inspect(dest)
      current = dest
    }
    await a.touch(points[i])
    state = walk(state, i)
    if (!complete(state))
      assert.equal(await a.state(), pack(state), 'missed ' + i + ' at ' + j + ' from ' + current)
  }
  await a.win()
})
test('Full keyboard crossing, interruption, weather, doors, anchored boat and scenic cameras', async (t) => {
  const a = await useCamera(t, id, camera.views, 'sphinx')
  for (const k of [
    'Fennec',
    'Felucca',
    'Crypt lattice',
    'Date palms',
    'River birds',
    'Incense',
    'Sphinx',
    'Crypt lattice',
  ])
    await a.press(k)
  assert.equal(await a.state(), '')
  let state = initial()
  for (const [j, i] of journey.entries()) {
    if (j % 8 === 7) await a.reload()
    await a.press(labels[i] + ' terrace')
    state = walk(state, i)
    assert.equal(await a.state(), pack(state))
  }
  await a.reload()
  await a.win()
})
test('Fennec, scarab wings, lifting walkways, watercraft and double doors clear the finished city', async () => {
  await withIsland(
    (root, scene) => {
      const groups = roads.flatMap((r, i) => (r.gate ? ['Bridge' + i] : []))
      const { hit, run } = inspectMotion(
        root,
        scene,
        camera,
        'Fox Scarab CryptL CryptR Sunbarge ' + groups.join(' '),
        (m) => m.userData.authored || m.parent?.name === 'Buds and stems',
      )
      hit('jar')
      hit('felucca')
      run(2.1)
      for (const { s, next } of each.values()) {
        scene.open(pack(s))
        scene.animate(0, 0)
        hit('walk-' + next.terrace)
        run(duration(s, next) + 0.061, 9)
      }
    },
    false,
    () => {},
  )
})
test('Chromium loads the citadel and its harbour', async (t) =>
  chromiumStart(t, id, ['Felucca', 'Date palms', 'Crypt lattice']))
