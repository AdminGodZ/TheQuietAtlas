import assert from 'node:assert/strict'
import test from 'node:test'
import { withIsland } from '../art/ivory-fjord/assembly.mjs'
import { expedition, inspectMotion } from './horizon.mjs'
import { useCamera, chromiumStart } from './isles.mjs'
import {
  initial,
  flag,
  listen,
  label,
  echo,
  pack,
  unpack,
  solved,
  valid,
  complete,
  controls,
  floats,
  posts,
  point,
  count,
} from '../src/levels/ivory-fjord/rules.ts'
import * as camera from '../src/levels/ivory-fjord/tour.ts'
const id = 'ivory-fjord'
const ids = Array.from(floats.keys())
// Count complete assignments with two half searches. In each lane the
// entire population fits in four bits, so sums cannot carry into a
// neighbour. The oracle only knows physical positions and echo times.
function find(skip = -1) {
  const contribution = floats.map(([x, z]) =>
    posts.reduce((a, p, i) => {
      const d = Math.hypot(p.x - x, p.z - z)
      const j = p.ranges.findIndex((r) => d <= r)
      return j < 0 || i * 2 + j === skip ? a : a + 16 ** (2 * i + j)
    }, 0),
  )
  const total = posts
    .flatMap((p) => p.counts)
    .reduce((n, c, i) => n + (i === skip ? 0 : c * 16 ** i), 0)
  const half = (start) => {
    const values = [0]
    for (let i = 0; i < 12; i++)
      for (let k = 0; k < point(i); k++) values.push(values[k] + contribution[start + i])
    return values
  }
  const heads = new Map(),
    matches = []
  for (const [i, k] of half(0).entries()) {
    if (!heads.has(k)) heads.set(k, [])
    heads.get(k).push(i)
  }
  for (const [i, k] of half(12).entries())
    for (const m of heads.get(total - k) ?? []) matches.push((i << 12) | m)
  return matches
}
const matches = find()
const flags = ids.filter((i) => matches[0] & point(i))
test('The field is unique, all ten readings are necessary and no mooring lies on a boundary', () => {
  assert.equal(matches.length, 1)
  assert.equal(floats.length, 24)
  for (let j = 0; j < 10; j++) assert.ok(find(j).length > 1)
  for (const p of posts) {
    const limits = [0, 0]
    for (const [x, z] of floats) {
      const d = Math.hypot(p.x - x, p.z - z)
      for (const r of p.ranges) assert.ok(Math.abs(d - r) > 1.15)
      const i = p.ranges.findIndex((r) => d <= r)
      if (i >= 0) limits[i]++
    }
    assert.ok(limits.every((n) => n < 16))
  }
})
test('Crosses and hoisted colours cannot coexist. The last sounding survives a reload', () => {
  let state = initial()
  for (const i of ids) {
    const mark = flag(state, i, true)
    assert.deepEqual(unpack(pack(mark)), mark)
    assert.deepEqual(flag(mark, i), flag(state, i))
    state = flag(state, i)
  }
  assert.equal(count(state.on), 24)
  assert.ok(!complete(state))
  state = initial()
  for (const i of flags) state = flag(state, i)
  for (const i of posts.keys()) {
    assert.equal(complete(state), false)
    state = listen(state, i)
    assert.deepEqual(unpack(pack(state)), state)
  }
  assert.equal(solved(pack(state)), false)
  assert.ok(solved(pack(state, true)))
  assert.equal(valid(pack(state).slice(0, -1)), false)
  for (const key of [
    'if',
    'if000010000100',
    'if000010000005',
    'ifzzzzz0000000',
    'if000000000000',
    'if0000100000z1',
    'if0000000000v6',
  ])
    assert.ok(!valid(key))
  assert.equal(
    controls(pack(state)).filter((c) => c.pressed && c.id.startsWith('float-')).length,
    flags.length,
  )
})
test('The hands, weather mast, moored floats and seals have clearance at both extremes and in motion', async () => {
  await withIsland(
    (root, scene) => {
      const { hit, run, node } = inspectMotion(
        root,
        scene,
        camera,
        'Signal Weather Seal0 Seal1 Door ' + ids.map((i) => 'Float' + i).join(' '),
      )
      for (const i of posts.keys()) {
        for (const k of ['seal', 'shutter', 'weather', 'horn', 'ivory']) hit(k)
        hit('sound-' + i)
        for (const k of ids) hit('float-' + k)
        run(1.38)
        for (const k of ids) {
          const o = node('Float' + k),
            [x, z] = floats[k]
          assert.ok(Math.abs(o.position.y) < 0.277)
          assert.equal(o.position.x, x)
          assert.equal(o.position.z, z)
        }
      }
    },
    false,
    () => {},
  )
})
const buoy = (i) => [floats[i][0], 0.678, floats[i][1]]
const receiver = (i) => [posts[i].x, 3.21, posts[i].z]
test('First scroll out on the large island preserves the wide shot and its outermost touch targets', async (t) => {
  const a = await expedition(t, id, camera)
  await a.page.mouse.move(171, 169)
  await a.page.mouse.wheel(0, 4)
  await a.frame()
  await a.touch(buoy(21))
  assert.equal(await a.state(), pack(flag(initial(), 21)))
})
test('All moorings and receivers respond to touch across device rotations, including notes, reload and replay', async (t) => {
  const a = await expedition(t, id, camera)
  let s = initial()
  const expect = async (step) => assert.equal(await a.state(), pack(s), step)
  await a.resize(390, 844)
  await a.inspect('top')
  for (const i of ids) {
    if (i === 7) await a.resize(850, 390)
    if (i === 13) await a.resize(1148, 750)
    if (i === 19) await a.resize(375, 812)
    await a.touch(buoy(i))
    s = flag(s, i)
    await expect('up ' + i)
    await a.touch(buoy(i))
    s = flag(s, i)
    await expect('down ' + i)
  }
  const [x, y] = a.aim(buoy(21))
  await a.page.mouse.move(x, y)
  await a.page.mouse.down()
  await a.page.mouse.move(x, y + 51, { steps: 8 })
  await a.page.mouse.up()
  await a.frame()
  s = flag(s, 21, true)
  await expect('a crossed marker')
  await a.resume()
  await expect('mark restored')
  await a.inspect('top')
  for (const i of posts.keys()) {
    await a.touch(receiver(i))
    s = listen(s, i)
    await expect('receiver ' + i)
  }
  for (const i of flags) {
    await a.touch(buoy(i))
    s = flag(s, i)
    if (!complete(s)) await expect('flag ' + i)
  }
  await a.win()
})
test('Music, motion, note-taking and keyboard-only survey survive interruption', async (t) => {
  const a = await useCamera(t, id, camera.views, 'fjord')
  for (const name of [
    'Fur seals',
    'Anemometer',
    'North light',
    'Shelter door',
    'Signal pennants',
    'Whalebone chimes',
  ])
    await a.press(name)
  assert.equal(await a.state(), '')
  await a.press('Mark ' + label(0))
  await a.press('Mark ' + label(0))
  for (const i of posts.keys()) await a.press(echo(i))
  for (const [j, i] of flags.entries()) {
    if (j === 5) await a.reload()
    await a.press(label(i))
  }
  await a.win()
})
test('The fjord opens on Chromium', async (t) =>
  chromiumStart(t, id, ['Anemometer', 'Shelter door', 'Fur seals']))
