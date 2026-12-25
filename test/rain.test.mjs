import test from 'node:test'
import assert from 'node:assert/strict'
import { withIsland } from '../art/rain-bell/assembly.mjs'
import { expedition, inspectMotion } from './horizon.mjs'
import { useCamera, chromiumStart } from './isles.mjs'
import {
  adjust,
  initial,
  release,
  pack,
  unpack,
  complete,
  valid,
  solved,
  linked,
} from '../src/levels/rain-bell/rules.ts'
import {
  position,
  trace,
  outgoing,
  pearl,
  normal,
  leaves,
  rotations,
  bounce,
} from '../src/levels/rain-bell/flight.ts'
import * as camera from '../src/levels/rain-bell/tour.ts'
import site from '../src/levels/rain-bell/layout.json' with { type: 'json' }
import { g } from '../src/world/motion.ts'
const id = 'rain-bell'
function search() {
  const queue = [{ s: initial(), path: [] }],
    seen = new Set(['']),
    goals = []
  for (let j = 0; j < queue.length; j++) {
    const { s, path } = queue[j]
    if (complete(release(s))) goals.push({ s, path })
    for (let i = 0; i < leaves.length; i++) {
      const next = adjust(s, i),
        k = pack(next)
      if (seen.has(k)) continue
      seen.add(k)
      queue.push({ s: next, path: path.concat(i) })
    }
  }
  return { goals, seen }
}
const { goals, seen } = search(),
  { s, path } = goals[0]
test('Every setting is reachable, single direction inputs suffice, and only one produces a full flight', () => {
  assert.equal(seen.size, rotations ** leaves.length)
  assert.equal(goals.length, 1)
  assert.ok(path.length >= 14)
  for (const k of seen) {
    const a = unpack(k)
    assert.equal(pack(a), k)
    assert.deepEqual(adjust(adjust(a, 3), 3, -1), a)
    const open = release(a)
    assert.equal(solved(pack(open, true)), complete(open))
  }
  assert.equal(valid(pack(release(s)).slice(0, -1)), false)
  for (const t of ['rb0', 'rb0000000', 'rb1000000!', 'rb2100000', 'rb1555555', 'rb1_01245'])
    assert.equal(valid(t), false)
})
test('No short run of turns moves a single leaf, and every leaf is held by others', () => {
  const held = new Set(leaves.flatMap((_, i) => linked(i).map(({ to }) => to)))
  assert.equal(held.size, leaves.length)
  // Turns commute, so a run is a number of turns for each leaf, -2 to 2.
  const span = 5 ** leaves.length
  const least = leaves.map(() => Infinity)
  let shortest = Infinity
  for (let n = 1; n < span; n++) {
    const run = leaves.map((_, i) => (Math.floor(n / 5 ** i) % 5) - 2)
    const cost = run.reduce((sum, d) => sum + Math.abs(d), 0)
    if (cost > 11) continue
    const turned = leaves.map(() => 0)
    for (const [i, d] of run.entries()) {
      turned[i] += d
      for (const { to, sense } of linked(i)) turned[to] += d * sense
    }
    const pose = turned.map((d) => ((d % rotations) + rotations) % rotations)
    if (pose.every((d, i) => d === s.steps[i])) shortest = Math.min(shortest, cost)
    const moved = pose.flatMap((d, i) => (d ? [i] : []))
    if (moved.length === 1) least[moved[0]] = Math.min(least[moved[0]], cost)
  }
  assert.ok(Math.min(...least) >= 8, least.join(' '))
  assert.ok(shortest >= 11)
})
test('Flight conserves tangential velocity with normal restitution and gravity between continuous contacts', () => {
  const { arcs } = trace(s.steps),
    dot = (a, b) => a.reduce((k, n, i) => k + n * b[i], 0)
  assert.equal(arcs.length, leaves.length + 1)
  for (const [i, a] of arcs.entries()) {
    assert.ok(a.span > 0)
    const target = position(a, a.span),
      p = leaves[a.surface]?.at ?? site.cup
    assert.ok(Math.hypot(...target.map((v, i) => v - p[i])) < 0.0001)
    if (i === arcs.length - 1) continue
    const next = arcs[i + 1],
      n = normal(a.surface, s.steps[a.surface])
    assert.deepEqual(next.start, target)
    assert.deepEqual(next.velocity, outgoing(a, n))
    let incoming = a.velocity.slice()
    incoming[1] -= a.span * g
    assert.ok(Math.abs(dot(next.velocity, n) + bounce * dot(incoming, n)) < 1e-9)
    for (let j = 0; j < 3; j++)
      assert.ok(
        Math.abs(next.velocity[j] - incoming[j] + (1 + bounce) * dot(incoming, n) * n[j]) < 1e-9,
      )
    assert.ok(Math.abs(next.at - a.at - a.span) < 1e-10)
  }
})
test('Tree frogs, wings, swaying shells, all frond detents and the entire animated pearl flight have clearance', async () => {
  let win = false
  await withIsland(
    (root, scene) => {
      const { run, hit, node } = inspectMotion(
        root,
        scene,
        camera,
        'Frond0 Frond1 Frond2 Frond3 Frond4 Frond5 Frog Carillon Plumage MoonPearl',
        (m) => m.userData.authored || m.name === 'MoonPearl' || m.parent?.name === 'Buds and stems',
      )
      for (const i of leaves.keys())
        for (let j = 0; j < rotations; j++) {
          hit('pad-' + i)
          run(0.387, 13)
        }
      hit('chimes')
      hit('frog')
      hit('wings')
      for (const i of path) {
        hit('pad-' + i)
        run(0.414)
      }
      hit('bud')
      run(1.781)
      assert.ok(node('MoonPearl').position.distanceTo(node('Frond0').position) > pearl)
      run(12.671, 27)
      assert.deepEqual(node('MoonPearl').position.toArray(), site.cup)
      assert.ok(!win)
      run(4.861)
      assert.ok(win)
    },
    false,
    (v, done) => {
      win = done && solved(v)
    },
  )
})
test('Touch-only garden traversal, phone and landscape, save during a trial, finish and replay', async (t) => {
  const a = await expedition(t, id, camera)
  let state = release(initial())
  await a.inspect('canopy')
  await a.touch(site.source)
  assert.equal(await a.state(), pack(state))
  await a.inspect('grove')
  for (const [j, i] of path.entries()) {
    if (j === 4) await a.resize(844, 390)
    if (j === 8) {
      await a.resume()
      assert.equal(await a.state(), pack(state))
      await a.resize(375, 812)
      await a.inspect('roots')
    }
    if (j === 13) {
      await a.resize(1240, 798)
      await a.inspect('grove')
    }
    await a.touch(leaves[i].at)
    state = adjust(state, i)
    if (!complete(state)) assert.equal(await a.state(), pack(state), 'touch ' + i + ' after ' + j)
  }
  await a.win()
})
test('Tours leave the puzzle untouched. Keyboard input and a reload during a flight finish the garden', async (t) => {
  const a = await useCamera(t, id, camera.views, 'rain')
  for (const k of [
    'Tree frogs',
    'Sunbird',
    'Shell chimes',
    'Glow lilies',
    'Rain curtain',
    'Leaf 2',
    'Leaf 2 reverse',
  ])
    await a.press(k)
  assert.equal(await a.state(), '')
  for (const [j, i] of path.entries()) {
    if (j % 5 === 4) await a.reload()
    await a.press('Leaf ' + (i + 1))
  }
  assert.equal(await a.state(), pack(s))
  await a.press('Rain bell')
  assert.equal(await a.state(), pack(release(s)))
  await a.reload()
  await a.win()
})
test('Rain Bell opens in Chromium', async (t) =>
  chromiumStart(t, id, ['Tree frogs', 'Shell chimes', 'Frog hollow']))
