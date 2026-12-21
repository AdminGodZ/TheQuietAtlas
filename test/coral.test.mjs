import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { withIsland } from '../art/sunken-crown/assembly.mjs'
import {
  initial,
  transfer,
  select,
  pack,
  unpack,
  valid,
  solved,
  complete,
  pressures,
  posts,
  market,
  label,
  stock,
} from '../src/levels/sunken-crown/rules.ts'
import { Cradle, datum, equilibrium } from '../src/levels/sunken-crown/hydrostatics.ts'
import * as camera from '../src/levels/sunken-crown/tour.ts'
import site from '../src/levels/sunken-crown/layout.json' with { type: 'json' }
import { inspectMotion, expedition } from './horizon.mjs'
import { useCamera, chromiumStart } from './isles.mjs'
const id = 'sunken-crown'
const options = market.map(([l, r]) =>
  stock.flatMap((c) => {
    const a = (l - c) / 2,
      b = (r - c) / 2
    return stock.includes(a) && stock.includes(b) && new Set([a, b, c]).size === 3 ? [[a, c, b]] : []
  }),
)
const answers = []
function fit(used) {
  if (used.length === stock.length) {
    answers.push(used)
    return
  }
  for (const next of options[used.length / 3])
    if (!next.some((k) => used.includes(k))) fit(used.concat(next))
}
fit([])
const route = []
let load = stock.slice()
for (const [i, value] of answers[0].entries()) {
  const j = load.indexOf(value)
  if (i !== j) {
    route.push([i, j])
    ;[load[i], load[j]] = [load[j], load[i]]
  }
}
test('A unique arrangement spans individually ambiguous rigs. Transfers conserve ballast and can be undone', () => {
  assert.equal(answers.length, 1)
  assert.ok(options.every((l) => l.length >= 7))
  assert.ok(route.length >= 13)
  let s = initial()
  for (const [i, j] of route) {
    const held = select(s, i)
    assert.deepEqual(unpack(pack(held)), held)
    assert.deepEqual(select(held, i), s)
    const next = select(held, j)
    assert.deepEqual(next, transfer(s, i, j))
    if (!complete(next)) assert.deepEqual(transfer(next, j, i), s)
    assert.deepEqual(s.load.toSorted(), stock.toSorted())
    s = next
  }
  assert.deepEqual(s.load, answers[0])
  assert.equal(solved(pack(s)), false)
  assert.equal(solved(pack(s, true)), true)
  for (const k of [
    'sc00',
    'sc123456789abcdefghi',
    'sc0' + '7'.repeat(18),
    pack({ ...s, held: 5 }),
    pack(s).slice(0, -1),
  ])
    assert.ok(!valid(k))
})
test('All 4896 loadings converge from the opposite trim, within the stroke and above the floor', () => {
  const sim = new Cradle(0)
  let total = 0
  for (const x of stock)
    for (const y of stock)
      for (const z of stock) {
        if (new Set([x, y, z]).size < 3) continue
        total++
        const w = [x, y, z]
        sim.rest(w.map((a) => 19 - a))
        for (let i = 0; i < 1300; i++) {
          sim.advance(1 / 120, w)
          assert.ok(Math.abs(sim.position(-1)) < 2.316 && Math.abs(sim.position(1)) < 2.316)
          assert.ok(Math.abs(sim.tilt) < 0.961)
        }
        assert.ok(sim.settled(w))
        assert.ok(Math.abs(sim.position(-1) - datum(2 * x + y)) < 0.001)
        assert.ok(Math.abs(sim.position(1) - datum(y + 2 * z)) < 0.001)
      }
  assert.equal(total, 4896)
})
const view = ['reef', 'reef', 'vent', 'trench', 'trench', 'ruin']
function center(s, j) {
  const k = Math.floor(j / 3),
    [x, y, z, a] = posts[k]
  const { rise, tilt } = equilibrium(pressures(s.load, k))
  const offset = ((j % 3) - 1) * site.cast.span
  return [
    x + offset * Math.cos(a) * Math.cos(tilt),
    y + rise + offset * Math.sin(tilt),
    z - offset * Math.sin(a) * Math.cos(tilt),
  ]
}
test('The entire reef can be solved by touch with a rotation and a reload in the middle of a selection', async (t) => {
  const a = await expedition(t, id, camera)
  let s = initial(),
    lens = ''
  for (const [i, j] of route.flat().entries()) {
    if (i === 6) await a.resize(844, 390)
    if (i === 11) {
      await a.resume()
      lens = ''
      assert.equal(await a.state(), pack(s))
      await a.resize(390, 844)
    }
    if (i === 24) await a.resize(1090, 818)
    const next = view[Math.floor(j / 3)]
    if (lens !== next) {
      await a.inspect(next)
      lens = next
    }
    await a.touch(center(s, j))
    s = select(s, j)
    if (!complete(s)) assert.equal(await a.state(), pack(s), next + ' cell ' + j)
  }
  await a.win()
})
test('Dragging from one chamber to another transfers exactly once. A cancelled drop leaves its contents alone', async (t) => {
  const a = await expedition(t, id, camera)
  await a.inspect('reef')
  const s = initial(),
    [x, y] = a.aim(center(s, 0)),
    [u, v] = a.aim(center(s, 4)),
    m = a.page.mouse
  await m.move(x, y)
  await m.down()
  await m.move(236, 126, { steps: 5 })
  await m.up()
  await a.frame()
  assert.equal(await a.state(), '')
  await m.move(x, y)
  await m.down()
  await m.move(u, v, { steps: 6 })
  await m.up()
  await a.frame()
  assert.equal(await a.state(), pack(transfer(s, 0, 4)))
})
test('Motion, gauges, keyboard and restoring the final settling period', async (t) => {
  const a = await useCamera(t, id, camera.views, 'coral')
  for (const k of [
    'Octopus king',
    'Harbour gauge',
    'Propeller',
    'Moon jellies',
    'Giant clam',
    'Cabin lamps',
  ])
    await a.press(k)
  assert.equal(await a.state(), '')
  for (const [i, [j, k]] of route.entries()) {
    if (i % 4 === 3) await a.reload()
    await a.press(label(k))
    await a.press(label(j))
  }
  assert.ok((await a.state()).endsWith('~'))
  await a.reload()
  await a.win()
})
test('The crown, regulators, clam and spinning propeller clear the reef during the crossing', async () => {
  let done = false
  await withIsland(
    (root, scene) => {
      const { hit, run } = inspectMotion(
        root,
        scene,
        { ...camera, views: camera.inspection },
        'Regent Lid Prop Beam ReefFish Jellyfish',
      )
      for (const [i, [a, b]] of route.entries()) {
        if (i % 4 === 0) {
          hit('prop')
          hit('clam')
          hit('royal')
        }
        hit('load-' + a)
        hit('load-' + b)
        run(0.816)
      }
      run(12.6, 11)
      assert.ok(done)
    },
    false,
    (key, solved) => {
      done = solved
    },
  )
})
test('Chromium can visit the submerged scene', async (t) =>
  chromiumStart(t, id, ['Octopus king', 'Giant clam', 'Propeller']))

test('The deforming octopus clears the palace, salvage rigs and swimming life at the tips of its arms', async () => {
  const { clearance } = await import('./solids.mjs')
  await withIsland(
    (root, scene) => {
      const check = clearance(root, ['Regent'], { include: (m) => m.userData.authored, deform: true })
      for (let k = 0; k < 20; k++) {
        if (k % 6 === 0) scene.hit('royal', new Vector3())
        scene.animate(k * 0.193, 0.193)
        check()
      }
    },
    false,
    () => {},
  )
})
