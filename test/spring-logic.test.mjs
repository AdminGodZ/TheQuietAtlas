import test from 'node:test'
import assert from 'node:assert/strict'
import {
  start,
  code,
  pack,
  unpack,
  valid,
  solved,
  aligned,
  level,
  center,
  rail,
  backToStart,
  turn,
  levers,
} from '../src/levels/porcelain-spring/rules.ts'
import site from '../src/levels/porcelain-spring/layout.json' with { type: 'json' }
import { reachable, finish } from './spring-search.mjs'
import { Apparatus } from '../src/levels/porcelain-spring/mechanism.ts'
import { ready } from '../src/physics/world.ts'
const { mill } = site
const sum = (v) => v.reduce((s, n) => s + n, 0)

test('Every resident state round-trips and has a legal return. Alignment is physical and unique.', () => {
  const all = reachable()
  assert.equal(all.length, 71)
  assert.deepEqual(
    all.filter((s) => aligned(s.v)),
    [finish()],
  )
  assert.ok(finish().path.length >= 10)
  for (const { v } of all) {
    const id = pack(v)
    assert.deepEqual(unpack(id), v)
    assert.equal(valid(id), id !== '')
    assert.equal(solved(id), false)
    assert.equal(solved(pack(v, true)), aligned(v))
    assert.equal(!!v.every((n, i) => Math.abs(level(i, n) - rail(center(i))) < 0.002), aligned(v))
    let pos = v
    assert.equal(sum(pos), sum(start))
    for (const j of levers.keys()) {
      const to = turn(pos, j)
      const { from: a, to: b } = levers[j]
      assert.equal(Math.abs(a - b), 1)
      assert.equal(sum(to), sum(pos))
      assert.ok(to.every((n, i) => n >= 0 && n <= mill.capacity[i]))
      assert.ok(!to[a] || to[b] === mill.capacity[b])
    }
    if (!aligned(v)) {
      for (const j of backToStart(pos)) {
        pos = turn(pos, j)
        assert.ok(!aligned(pos))
      }
      assert.deepEqual(pos, start)
    }
  }
  const keys = new Set(all.map(({ v }) => code(v)))
  for (let a = 0; a <= mill.capacity[0]; a++)
    for (let b = 0; b <= mill.capacity[1]; b++)
      for (let c = 0; c <= mill.capacity[2]; c++)
        for (let d = 0; d <= mill.capacity[3]; d++) {
          const v = [a, b, c, d]
          if (keys.has(code(v))) continue
          for (const suffix of ['', '!', '~']) assert.ok(!valid('p' + code(v) + suffix))
        }
  for (const corrupt of [
    'p',
    'p0000',
    'p' + code(start),
    'p1234\u0000',
    'p0237!',
    'p00-4~',
    pack(finish().v) + '!',
  ])
    assert.ok(!valid(corrupt))
})

test('Stroke interpolation conserves volume and accepts a restart midway through a return', async (t) => {
  await ready()
  const visits = []
  const drive = new Apparatus((s, won) => visits.push({ s, won }))
  t.after(() => drive.dispose())
  for (const { v } of reachable()) {
    if (aligned(v)) continue
    for (let i = 0; i < levers.length; i++) {
      drive.open(pack(v))
      drive.push(i)
      const dest = turn(v, i)
      for (let k = 0; k < 180 && drive.spinning >= 0; k++) {
        drive.tick()
        assert.ok(Math.abs(sum(drive.shown) - sum(start)) < 1e-8)
        assert.ok(drive.shown.every((n, i) => n >= -1e-6 && n <= mill.capacity[i] + 1e-6))
      }
      assert.deepEqual(drive.shown, dest)
    }
    drive.open(pack(v))
    drive.rewind()
    for (let i = 0; i < 1600 && drive.busy; i++) drive.tick()
    assert.deepEqual(drive.shown, start)
    assert.ok(!drive.completed)
    drive.open(pack(v))
    drive.rewind()
    drive.tick()
    drive.settle()
    assert.deepEqual(drive.shown, start)
  }
  assert.ok(visits.every(({ s, won }) => (!s || valid(s)) && !won))
})

test('Only an actual impact completes the moving version, including after an interrupted ending', async (t) => {
  await ready()
  const saves = [],
    sounds = []
  const a = new Apparatus(
    (state, done) => saves.push({ state, done }),
    (s) => sounds.push(s),
  )
  t.after(() => a.dispose())
  for (const move of finish().path) {
    a.push(move)
    for (let j = 0; j < 243 && a.spinning >= 0; j++) a.tick()
  }
  assert.ok(a.latched)
  const saved = saves.at(-1)
  assert.ok(saved.state.endsWith('~') && !saved.done)
  a.rewind()
  for (const fresh of [false, true]) {
    if (fresh) a.open(saved.state)
    const before = sounds.filter((s) => s === 'chime').length
    let x = mill.stopX
    for (let i = 0; i < 1340 && !a.completed; i++) {
      a.tick()
      const p = a.position
      assert.ok(p.y >= rail(p.x) + mill.radius - 0.001)
      assert.ok(Math.abs(p.z - mill.trackZ) < 0.001)
      if (!a.impact) assert.ok(!a.completed && p.x > x - 0.0001)
      x = p.x
    }
    assert.ok(a.chime.contact && a.completed)
    assert.equal(sounds.filter((s) => s === 'chime').length, before + 1)
    assert.ok(solved(saves.at(-1).state) && saves.at(-1).done)
    a.settle()
  }
  a.open(saved.state)
  a.settle()
  a.settle()
  assert.equal(saves.filter((s) => s.done).length, 3)
})
