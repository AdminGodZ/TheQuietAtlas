import assert from 'node:assert/strict'
import test from 'node:test'
import { withIsland } from '../art/last-meridian/assembly.mjs'
import { expedition, inspectMotion } from './horizon.mjs'
import { useCamera, chromiumStart } from './isles.mjs'
import {
  initial,
  stations,
  turns,
  aspects,
  connections,
  complete,
  pack,
  unpack,
  valid,
  solved,
  toll,
  wind,
  bell,
  eclipse,
  echo,
  upgrade,
} from '../src/levels/last-meridian/rules.ts'
import * as camera from '../src/levels/last-meridian/tour.ts'
import city from '../src/levels/last-meridian/layout.json' with { type: 'json' }

const id = 'last-meridian'
// Ring every order of hours that wastes no more than the sky has to spare. Count
// how far one gets with both skies in mind before an hour proves wrong.
const spare = aspects.map(({ links, lag }) => turns - lag - links.length)
function search(skies) {
  const records = []
  let seen = 0
  function extend(score, open, left) {
    seen++
    if (score.length === turns) return void records.push(score)
    for (let i = 0; i < stations.length; i++) {
      const rest = open.slice(),
        waste = left.slice()
      for (const k of skies) {
        const from = score.at(-aspects[k].lag)
        if (score.length < aspects[k].lag) continue
        const j = rest[k].findIndex(([a, b]) => (a === from && b === i) || (b === from && a === i))
        if (j < 0) waste[k]--
        else rest[k] = rest[k].toSpliced(j, 1)
      }
      if (waste.every((n) => n >= 0)) extend(score.concat(i), rest, waste)
    }
  }
  extend(
    [],
    aspects.map(({ links }) => links),
    spare,
  )
  return { records, seen }
}
const { records, seen } = search([0, 1]),
  path = records[0]
const side = ([x, , z], [u, , v], [p, , q]) => Math.sign((u - x) * (q - z) - (p - x) * (v - z))
test('Two readings of a single solution, and every full sequence can be unwound unless it has earned a seal', () => {
  assert.equal(records.length, 2)
  assert.deepEqual(records[1], records[0].toReversed())
  assert.ok(seen > 6000)
  // Lighting the sun sky alone leaves hundreds of candidates for the night.
  assert.ok(search([0]).records.length > 800)
  for (const sequence of records) {
    let s = initial()
    for (const [i, k] of sequence.entries()) {
      const prev = s
      s = toll(s, k)
      if (i + 1 !== turns) assert.deepEqual(wind(s), prev)
      assert.equal(complete(s), i + 1 === turns)
      assert.deepEqual(unpack(pack(s)), s)
      for (const [j, { lag }] of aspects.entries())
        assert.equal(echo(s, j), sequence[i + 1 - lag] ?? -1)
      if (!complete(s)) assert.deepEqual(eclipse(eclipse(s)), s)
    }
    assert.ok(solved(pack(s, true)) && !solved(pack(s)))
    assert.equal(wind(s), s)
  }
  for (const k of [
    'ls0',
    'ls1018',
    'ls0-1',
    'ls100!',
    'lm012',
    pack({ night: true, score: path }).slice(0, -1),
  ])
    assert.ok(!valid(k))
  assert.equal(upgrade('lm1012345'), '')
  assert.equal(upgrade('lm0123456701234!'), '')
  assert.equal(upgrade('ls1012345'), 'ls1012345')
  const failure = { night: true, score: new Array(turns).fill(0) }
  assert.equal(toll(failure, 1), failure)
  assert.equal(complete(failure), false)
  assert.deepEqual(wind(failure, 0), eclipse(initial()))
  assert.deepEqual(wind(failure, 7), { night: true, score: new Array(7).fill(0) })
})
test('No crossed paths in either sky. Changing time of day preserves all discoveries', () => {
  for (const [k, { links }] of aspects.entries()) {
    assert.equal(spare[k], k ? 0 : 1)
    assert.equal(new Set(links.map(String)).size, links.length)
    assert.equal(new Set(links.flat()).size, stations.length)
    const numbered = links.map(([a, b]) => [stations[a], stations[b]])
    for (const [a, b] of numbered)
      for (const [p, q] of numbered) {
        assert.ok(!(side(a, b, p) * side(a, b, q) < 0 && side(p, q, a) * side(p, q, b) < 0))
      }
    const partial = { score: path.slice(0, turns - 1), night: false }
    assert.deepEqual(connections(partial, k), connections(eclipse(partial), k))
  }
})
test('Sun, seals and manual winding work in a portrait, landscape and desktop playthrough', async (t) => {
  const a = await expedition(t, id, camera)
  let state = initial()
  const verify = async (name) => assert.equal(await a.state(), pack(state), name)
  const note = async (i) => {
    state = toll(state, i)
    await a.touch(stations[i])
    if (!complete(state)) await verify(bell(i))
  }
  const change = async () => {
    await a.touch(city.dial)
    state = eclipse(state)
    await verify('day to night')
  }
  await a.resize(375, 812)
  await change()
  await note(3)
  await note(1)
  await a.touch(city.glass)
  state = wind(state)
  await verify('return')
  await a.inspect('rings')
  await a.touch([city.dial[0], city.dial[1] + city.radius, city.dial[2] + 1])
  state = wind(state, 0)
  await verify('seal')
  await a.inspect('')
  for (const [i, k] of path.entries()) {
    if (i === 4) {
      await a.resume()
      await verify('resume')
      await a.resize(844, 390)
      await change()
    }
    if (i === 7) {
      await a.resize(1244, 799)
      await a.inspect('sun')
    }
    if (i === 10) {
      await a.inspect('')
      await change()
    }
    await note(k)
  }
  await a.win()
})
test('The alternate trail works with a keyboard after a detour and full three-dimensional tour', async (t) => {
  const a = await useCamera(t, id, camera.views, 'meridian')
  for (const name of ['Clock owls', 'Hammer', 'Workshop lamps', 'Celestial orchard', 'Telescope'])
    await a.press(name)
  assert.equal(await a.state(), '')
  await a.press(bell(0))
  await a.press('Hourglass')
  assert.equal(await a.state(), '')
  for (const [j, k] of records[1].entries()) {
    if (j === 4 || j === 8) {
      await a.press('Sun and moon')
      await a.reload()
    }
    await a.press(bell(k))
  }
  assert.ok((await a.state()).endsWith('~'))
  await a.reload()
  await a.win()
})
test('All three orbits, watches, hammers and counterweights clear the architecture through totality', async () => {
  let earned = false
  await withIsland(
    (root, scene) => {
      const { hit, run } = inspectMotion(
        root,
        scene,
        camera,
        'Orbit0 Orbit1 Orbit2 Hammer Scope Glass Owl0 Owl1',
      )
      hit('note-0')
      run(0.9)
      hit('undo')
      run(0.9)
      for (const [j, i] of path.entries()) {
        if (j % 4 === 1) {
          hit('eclipse')
          run(1.32)
        }
        hit('owl')
        hit('brass')
        hit('telescope')
        hit('note-' + i)
        run(0.816, 19)
      }
      assert.ok(!earned)
      run(7.13, 19)
      assert.ok(earned)
    },
    false,
    (key, end) => (earned = end && solved(key)),
  )
})
test('The meridian loads under Chromium', async (t) =>
  chromiumStart(t, id, ['Telescope', 'Clock owls', 'Hammer']))

test('Seals, clock hands and rotating planets occupy disjoint physical layers from every inspection angle', async () => {
  await withIsland(
    (root, scene) => {
      const score = Array.from({ length: turns }, (_, j) => j % stations.length)
      scene.open(pack({ score, night: true }))
      scene.animate(0, 0)
      const face = score.map((_, j) => 'Hour' + j),
        towers = stations.map((_, j) => 'Guild' + j)
      const { node, check } = inspectMotion(
        root,
        scene,
        camera,
        ['Hand0', 'Hand1', 'Orbit0', 'Orbit1', 'Orbit2', ...face, ...towers].join(' '),
      )
      for (let i = 0; i < 96; i++) {
        scene.animate(i / 8, 1 / 8)
        node('Hand0').rotation.z = i * 0.177
        node('Hand1').rotation.z = -i * 0.161
        for (const k of towers)
          node(k).rotation.set(-0.727 + 0.711 * Math.cos(i * 0.193), i * 0.173, 0, 'YXZ')
        check()
      }
    },
    false,
    () => {},
  )
})
