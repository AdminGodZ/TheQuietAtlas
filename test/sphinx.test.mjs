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
} from '../src/levels/saffron-sphinx/rules.ts'
import { stride, rest, duration, route } from '../src/levels/saffron-sphinx/gait.ts'
import * as camera from '../src/levels/saffron-sphinx/tour.ts'
const id = 'saffron-sphinx'
function explore() {
  const queue = [{ s: initial(), path: [] }],
    prev = new Map([['', []]]),
    done = new Set(),
    each = new Map()
  let shortest
  for (const { s, path } of queue) {
    if (complete(s)) {
      shortest ??= path
      done.add(pack(s))
      continue
    }
    for (const r of exits[s.terrace]) {
      const i = other(r, s.terrace),
        next = walk(s, i)
      if (next === s) {
        assert.ok(!raised(r, s))
        continue
      }
      const k = pack(next)
      if (!prev.has(k)) {
        queue.push({ s: next, path: path.concat(i) })
        prev.set(k, [])
      }
      prev.get(k).push(pack(s))
      each.set(s.terrace + '-' + i, { s, next, r })
    }
  }
  return { prev, done, each, shortest }
}
const { prev, done, each, shortest } = explore()
test('No state strands the traveller. A shrine visit and each return trip survive serialization', () => {
  assert.equal(each.size, 2 * roads.length)
  assert.ok(prev.size > 3000)
  assert.ok(shortest.length >= 30)
  const finishable = new Set(done)
  for (const key of finishable) {
    assert.equal(pack(unpack(key)), key)
    assert.equal(complete(unpack(key)), done.has(key))
    for (const k of prev.get(key)) finishable.add(k)
  }
  assert.equal(finishable.size, prev.size)
  for (const { s, next, r } of each.values()) {
    assert.ok(raised(r, next) && raised(r, s))
    if (!complete(next)) {
      const back = walk(next, s.terrace)
      assert.equal(back.terrace, s.terrace)
      assert.equal(back.bridges, s.bridges)
      assert.equal(back.offerings, next.offerings)
    }
  }
  for (const s of ['sx0', 'sx000', 'sxzzz!', 'sx-1', 'sx5678', pack(initial())])
    assert.equal(valid(s), false)
  for (const key of done) {
    assert.ok(!solved(key) && solved(pack(unpack(key), true)))
    assert.ok(!valid(key.slice(0, -1)))
  }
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
  for (const [j, i] of shortest.entries()) {
    if (j === 4 || j === 22) await a.resize(850, 390)
    if (j === 9 || j === 25) await a.resize(1220, 753)
    if (j === 16) {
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
  for (const [j, i] of shortest.entries()) {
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
