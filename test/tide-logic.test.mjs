import assert from 'node:assert/strict'
import test from 'node:test'
import {
  original,
  tracks,
  commands,
  pack,
  valid,
  solved,
  trace,
  exchange,
} from '../src/levels/velvet-tide/rules.ts'
import {
  Reader,
  ShowClock,
  sceneX,
  sceneY,
  placement,
  flight,
  changeTime,
} from '../src/levels/velvet-tide/movement.ts'
import layout from '../src/levels/velvet-tide/layout.json' with { type: 'json' }
import { fixedClock, step } from '../src/world/motion.ts'
import { arrangements } from './tide-search.mjs'

const all = arrangements()
const final = all.find((entry) => trace(entry.order).complete)

test('The entire state space is connected, with a unique finish and no shortcuts', () => {
  assert.equal(all.length, 4200)
  const successful = all.filter((entry) => trace(entry.order).complete)
  assert.equal(successful.length, 1)
  assert.ok(successful[0].path.length >= 4)
  assert.equal(
    all.some((s) => s.path.length < 4 && trace(s.order).complete),
    false,
  )
  assert.ok(all.filter(({ order }) => trace(order).home).length > 40)
  const lit = (1 << layout.stage.wreaths.length) - 1
  for (const k of layout.stage.wreaths.keys())
    assert.ok(
      all.some(({ order }) => {
        const t = trace(order)
        return t.home && t.lights === (lit ^ (1 << k))
      }),
    )
  for (const { order, path } of all) {
    const undo = path.reduceRight((s, [a, b]) => exchange(s, a, b), order)
    assert.equal(undo, original)
    const state = pack(order)
    assert.ok(!state || valid(state))
    assert.equal(commands(state), order)
    assert.equal(solved(state), false)
    const played = pack(order, true)
    const done = pack(order, true, true)
    assert.equal(valid(played), trace(order).complete)
    assert.equal(solved(played), false)
    assert.equal(solved(done), trace(order).complete)
    const reader = new Reader()
    reader.reset(order)
    reader.rewind(true)
    assert.equal(reader.order, original)
  }
  for (const bad of [
    '',
    'v',
    'v' + original + '~',
    'v' + original + '!',
    'v' + original + '\n',
    'vUUUUUUUUUU',
    'v' + final.order + '!!',
    'a' + final.order,
    'v' + original + '2',
  ])
    assert.ok(!valid(bad))
})

test('A carriage passes above the other tablets in every direction', () => {
  const { size, park, step: spacing } = layout.reader
  for (let from = 0; from < tracks; from++)
    for (let to = 0; to < tracks; to++) {
      if (from === to) continue
      const turn = { from, to, order: original }
      for (let i = 0; i <= 100; i++) {
        const u = i / 100
        const points = Array.from(original, (_, k) => placement(turn, u, k))
        for (const [a, p] of points.entries()) {
          assert.ok(p.z >= park - 0.00001)
          assert.ok(Math.abs(p.x) < 5 * spacing)
          for (const q of points.slice(a + 1))
            assert.ok(Math.abs(p.x - q.x) > size[0] + 0.002 || Math.abs(p.z - q.z) > size[2] + 0.082)
        }
      }
    }
  const r = new Reader()
  for (const [i, j] of final.path) {
    r.select(i)
    r.select(j)
  }
  assert.ok(r.moving)
  assert.equal(r.order, final.order)
  r.advance(changeTime * final.path.length + 0.001)
  assert.equal(r.faces, r.order)
  assert.ok(!r.moving)
})

test('Dragged pieces follow the pointer above the rail and commit only on release', () => {
  const reader = new Reader()
  for (const [a, b] of final.path) {
    const before = reader.order
    const dx = (a - b) * layout.reader.step
    reader.carry(a, 0.5 * dx)
    const moving = reader.at(a)
    epsilon(moving.x, layout.reader.step * ((a + b) / 2 - (tracks - 1) / 2))
    assert.ok(moving.z > layout.reader.park + layout.reader.size[2])
    reader.carry(a, dx)
    assert.equal(reader.order, before)
    assert.equal(reader.destination, b)
    const at = reader.at(a)
    reader.drop(false)
    assert.deepEqual(reader.at(a), at)
    assert.equal(reader.order, exchange(before, a, b))
    reader.advance(changeTime + 0.001)
    assert.equal(reader.destination, -1)
  }
  assert.equal(reader.order, final.order)
  function epsilon(a, b) {
    assert.ok(Math.abs(a - b) < 1e-7)
  }
})

test('The show has identical contacts and events regardless of frame cadence', () => {
  const play = (order, frames) => {
    const show = new ShowClock(),
      feedback = []
    show.begin(order)
    const ticks = fixedClock((dt) => show.tick(dt, (...event) => feedback.push(event)))
    for (let j = 0; j < 12; j++) for (const dt of frames) ticks.step(dt)
    return { feedback, position: show.position, completed: show.completed, playing: show.playing }
  }
  for (const order of [original, final.order, all.find((s) => !trace(s.order).home).order]) {
    const expected = play(order, [1])
    assert.equal(expected.completed, trace(order).complete)
    assert.equal(expected.playing, false)
    for (const rate of [20, 30, 60, 90, 120, 144])
      assert.deepEqual(play(order, Array(rate).fill(1 / rate)), expected)
    assert.deepEqual(play(order, [0.011, 0.087, 0.564, 0.196, 0.142]), expected)
  }
})

test('Every reachable segment has space for the flying figure, including a stopped run', () => {
  const edges = new Set()
  for (const { order } of all) {
    const route = trace(order)
    for (let i = 0; i < route.heights.length - 1; i++) {
      const key = [i, route.heights[i], route.heights[i + 1]].join('/')
      if (edges.has(key)) continue
      edges.add(key)
      for (let u = 0; u <= 1.0001; u += step) {
        const { x, y } = flight(route, i + u)
        assert.ok(y > 0.294 && y < layout.stage.top - 0.276)
        for (let k = 0; k <= tracks; k++) {
          if (Math.abs(x - sceneX(k)) < 0.285) {
            assert.ok(y > sceneY(layout.stage.low[k]) - 0.254)
            assert.ok(y < sceneY(layout.stage.high[k]) + 0.254)
          }
        }
      }
    }
  }
})
