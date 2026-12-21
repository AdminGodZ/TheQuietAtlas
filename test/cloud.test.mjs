import assert from 'node:assert/strict'
import test from 'node:test'
import { withIsland } from '../art/cloudbreak-quay/assembly.mjs'
import { expedition, inspectMotion } from './horizon.mjs'
import { useCamera, chromiumStart } from './isles.mjs'
import {
  portOf,
  pack,
  unpack,
  valid,
  solved,
  initial,
  board,
  depart,
  rewind,
  crew,
  airX,
  pierX,
  complete,
  controls,
} from '../src/levels/cloudbreak-quay/rules.ts'
import { duration, crossing } from '../src/levels/cloudbreak-quay/passage.ts'
import * as camera from '../src/levels/cloudbreak-quay/tour.ts'
import site from '../src/levels/cloudbreak-quay/layout.json' with { type: 'json' }
const id = 'cloudbreak-quay'
const { ship, stations } = site
const find = () => {
  const queue = [{ east: 0, path: [], spent: 0 }],
    done = [],
    best = new Map()
  for (let j = 0; j < queue.length; j++) {
    const { east, path, spent } = queue[j],
      side = path.length % 2
    if (east === 31) {
      done.push({ path, spent })
      continue
    }
    if ((best.get(2 * east + side) ?? Infinity) < spent) continue
    best.set(2 * east + side, spent)
    for (let mask = 1; mask < 32; mask++) {
      const picked = stations.times[side].filter((_, i) => (mask >> i) & 1)
      if (picked.length > 2 || (mask & east) !== (side ? mask : 0)) continue
      const cost = Math.max(...picked)
      if (spent + cost <= stations.budget)
        queue.push({ east: east ^ mask, path: path.concat(mask), spent: spent + cost })
    }
  }
  return done
}
const routes = find(),
  path = routes[0].path
test('The passage budget is tight. Unfinished travel is reversible and only legal histories reload', () => {
  assert.ok(
    routes.length > 1 && routes.every((r) => r.spent === stations.budget && r.path.length >= 7),
  )
  for (const { path } of routes) {
    let state = initial()
    for (const [j, n] of path.entries()) {
      const previous = state
      for (const i of crew(n)) {
        state = board(state, i)
        assert.deepEqual(unpack(pack(state)), state)
      }
      state = depart(state)
      if (!complete(state)) assert.deepEqual(rewind(state), previous)
      assert.equal(complete(state), j + 1 === path.length)
      assert.ok(valid(pack(state)))
      assert.deepEqual(unpack(pack(state)), state)
    }
    assert.ok(solved(pack(state, true)))
    assert.ok(!solved(pack(state)))
    assert.ok(!valid(pack(state).slice(0, -1)))
  }
  for (const text of [
    'cq00',
    'cq11',
    'cq00v',
    'cq00h6',
    'cq00222222222222222222222222222222222',
    'cq011!',
  ])
    assert.equal(valid(text), false)
})
test('Boarding and disembarking keep the entire crossing party in motion without discontinuities', () => {
  let state = initial()
  for (const n of path) {
    for (const i of crew(n)) state = board(state, i)
    const next = depart(state)
    for (const [a, b] of [
      [state, next],
      [next, rewind(next)],
    ]) {
      const first = crossing(a, b, 0),
        end = crossing(a, b, 1)
      for (let i = 0; i < 5; i++) {
        assert.ok(first.hare(i).destination.distanceTo(crossing(a, a, 1).hare(i).destination) < 1e-6)
        assert.ok(end.hare(i).destination.distanceTo(crossing(b, b, 1).hare(i).destination) < 1e-6)
      }
    }
    state = next
  }
})
test('The courier wings, propeller, vanes, car and lodge clear the cliffs, piers and each other', async () => {
  await withIsland(
    (root, scene) => {
      const { hit, run } = inspectMotion(
        root,
        scene,
        camera,
        'Screw Hare0 Hare1 Hare2 Hare3 Hare4 Packet Rotor Return Needle Drawer Page Vane',
        (m) =>
          m.userData.authored ||
          ['Hill farms', 'Buds and stems', 'Windblown bunting'].includes(m.parent?.name),
      )
      let state = initial()
      for (const i of [0, 4]) {
        hit('hare-' + i)
        run(0.934)
      }
      hit('gong')
      run(5.61)
      hit('rewind')
      run(4.621)
      for (const n of path) {
        for (const k of ['drawer', 'compass', 'log', 'rotor', 'vane']) hit(k)
        for (const i of crew(n)) {
          hit('hare-' + i)
          run(0.934)
          state = board(state, i)
        }
        hit('gong')
        const next = depart(state)
        run(duration(state, next) + 0.169, 17)
        state = next
      }
      run(3.7)
    },
    false,
    () => {},
  )
})
test('The crossing works by direct touch, including undo, phone rotation and a reload', async (t) => {
  const a = await expedition(t, id, camera)
  const seat = (side, i) => [
    pierX(i, side),
    stations.y + stations.rise[i] + 0.673,
    stations.z + 0.217,
  ]
  const go = (side) => a.touch([airX(side), ship.deck + 0.477, ship.z + 3.636])
  await a.inspect('aerie')
  await a.touch(seat(0, 0))
  await go(0)
  assert.ok(await a.state())
  await a.touch(stations.rewind)
  assert.equal(await a.state(), '')
  let state = initial()
  for (const [j, n] of path.entries()) {
    if (j === 1) await a.resize(844, 390)
    if (j === 3) {
      await a.resume()
      assert.equal(await a.state(), pack(state))
      await a.resize(375, 812)
      await a.inspect('aerie')
    }
    if (j === 5) await a.resize(1216, 772)
    const { side } = portOf(state)
    for (const i of crew(n)) {
      await a.touch(seat(side, i))
      state = board(state, i)
      assert.equal(await a.state(), pack(state))
    }
    await go(side)
    state = depart(state)
    if (j + 1 < path.length) assert.equal(await a.state(), pack(state))
  }
  await a.win()
})
test('All views, sound, scenery, queued keyboard travel and resuming the departure', async (t) => {
  const a = await useCamera(t, id, camera.views, 'cloud')
  for (const label of [
    'Pilot log',
    'Compass',
    'Map drawer',
    'Station lamps',
    'Weathercock',
    'Windmill',
    'Airscrew',
  ])
    await a.press(label)
  assert.equal(await a.state(), '')
  for (const [j, n] of path.entries()) {
    if (j === 3 || j === 6) await a.reload()
    for (const i of crew(n)) await a.press(controls('').find((c) => c.id === 'hare-' + i).label)
    await a.press('Ship bell')
  }
  assert.ok((await a.state()).endsWith('~'))
  await a.reload()
  await a.win()
})
test('Cloudbreak opens in Chromium', async (t) =>
  chromiumStart(t, id, ['Pilot house', 'Map drawer', 'Windmill']))
