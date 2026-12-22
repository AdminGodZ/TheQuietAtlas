import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { withIsland } from '../art/diamond-phoenix/assembly.mjs'
import * as camera from '../src/levels/diamond-phoenix/tour.ts'
import map from '../src/levels/diamond-phoenix/layout.json' with { type: 'json' }
import {
  initial,
  flights,
  fly,
  choose,
  recall,
  read,
  complete,
  pack,
  unpack,
  valid,
  solved,
  label,
  canFly,
} from '../src/levels/diamond-phoenix/rules.ts'
import { expedition } from './horizon.mjs'
import { useCamera, chromiumStart, checkTrip, screen } from './isles.mjs'
import { clearance } from './solids.mjs'
const id = 'diamond-phoenix'
// Reconstruct the flyways independently from the spacing of the roosts.
// A legal history is rediscovered from the initial flock on each run.
const sites = map.rows.flatMap((n, j) => Array.from({ length: n }, (_, i) => [i - (n - 1) / 2, j]))
const hops = []
for (const [from, [x, y]] of sites.entries())
  for (const [to, [u, v]] of sites.entries()) {
    const dx = Math.abs(u - x),
      dy = Math.abs(v - y)
    if (!((dy === 0 && dx === 2) || (dy === 2 && dx === 1))) continue
    const over = sites.findIndex(([a, b]) => 2 * a === x + u && 2 * b === y + v)
    if (over >= 0) hops.push({ from, over, to })
  }
const book = new Map(),
  branch = map.birth.slice()
const signature = () => branch.reduce((n, k) => n * 4 + k, 0)
const path = []
let answer
function count() {
  const code = signature()
  if (book.has(code)) return book.get(code)
  let ways = 0
  if (branch.every((n, i) => n === (i === map.cradle ? 1 : 0))) {
    answer ??= path.slice()
    ways = 1
  } else
    for (const hop of hops) {
      const { from, over, to } = hop,
        n = branch[from]
      if (!n || n !== branch[over] || branch[to]) continue
      branch[from] = branch[over] = 0
      branch[to] = 1 + (n % 3)
      path.push(hop)
      ways += count()
      path.pop()
      branch[from] = branch[over] = n
      branch[to] = 0
    }
  book.set(code, ways)
  return ways
}
const ways = count()

test('The eyrie has a narrow but nonempty route to the last badge, without a stored walkthrough', () => {
  assert.deepEqual(
    flights.toSorted((a, b) => a.from - b.from || a.to - b.to),
    hops,
  )
  assert.equal(book.size, 52160)
  assert.equal(ways, 636)
  assert.equal(answer.length, map.birth.filter(Boolean).length - 1)
  assert.ok([...book.values()].filter(Boolean).length < book.size * 0.002)
  let s = initial()
  for (const h of answer) {
    const prev = s
    s = fly(s, h.from, h.to)
    const waiting = choose(prev, h.from)
    assert.deepEqual(unpack(pack(waiting)), waiting)
    assert.deepEqual(choose(waiting, h.to), s)
    assert.deepEqual(unpack(pack(s)), s)
    assert.equal(read(prev).filter(Boolean).length, read(s).filter(Boolean).length + 1)
    if (!complete(s)) {
      const before = recall(s, -1)
      assert.deepEqual(read(before), read(prev))
      assert.deepEqual(unpack(pack(before)), before)
      assert.deepEqual(recall(before, 1), s)
    }
  }
  assert.ok(complete(s) && valid(pack(s)) && !solved(pack(s)) && solved(pack(s, true)))
  const illegal = { ...s, line: [s.line[0], s.line[0]], cursor: 1 }
  for (const text of [
    pack(s).slice(0, -1),
    pack(illegal),
    pack({ ...s, cursor: s.cursor - 1 }),
    pack({ ...s, held: map.cradle }),
    pack({ ...s, line: [999], cursor: 0 }),
    'dp00',
    'dp0z',
    'dp0222z!',
  ])
    assert.ok(!valid(text))
})
test('A different flight after a rewind replaces only the abandoned future', () => {
  const [one, two] = flights.filter((h) => canFly(map.birth, h))
  const s = recall(fly(initial(), one.from, one.to), -1)
  const branch = fly(s, two.from, two.to)
  assert.equal(recall(branch, 1), branch)
  assert.deepEqual(branch, fly(initial(), two.from, two.to))
})
const pos = (i, active = false) => {
  const [x, y, z] = map.nests[i]
  return [x, y + (active ? 0.914 : 0.087), z]
}
test('Zooming in keeps the royal nest centered and the first move at the chosen zoom', async (t) => {
  const a = await expedition(t, id, camera)
  const canvas = a.page.locator('#world-canvas')
  const { opening } = camera
  const board = opening.playView
  const zoom = Math.exp(-145 * 4 * 0.00165)
  const close = { ...board, width: board.width * zoom, height: board.height * zoom }
  const aim = (point) => screen(point, a.page.viewportSize(), opening, close)
  const wheel = async (deltaY, steps) => {
    for (let i = 0; i < steps; i++) await canvas.dispatchEvent('wheel', { deltaY })
    await a.frame()
  }
  // The royal nest moves to the bottom of the wide shot, then back to the center.
  const step = Math.log(opening.height / board.height) / (5 * 0.00165)
  await wheel(step, 5)
  await a.tap(screen(pos(map.cradle, true), a.page.viewportSize(), opening, opening))
  assert.equal(await a.state(), pack(choose(initial(), map.cradle)))
  await wheel(-step, 5)
  await wheel(-145, 4)
  const { width, height } = a.page.viewportSize()
  await a.tap([width / 2, height / 2])
  assert.equal(await a.state(), '')
  await a.tap(aim(pos(18, true)))
  assert.equal(await a.state(), pack(choose(initial(), 18)))
  await a.tap(aim(pos(6)))
  const moved = fly(initial(), 18, 6)
  assert.equal(await a.state(), pack(moved))
  await a.resize(390, 844)
  await a.tap(aim(pos(6, true)))
  assert.equal(await a.state(), pack(choose(moved, 6)))
  await a.inspect('peak')
  await a.inspect('')
  await a.touch(map.undo)
  assert.equal(await a.state(), pack(recall(moved, -1)))
})
test('The entire flight from the default view, including undo, redo, rotation and a checkpoint', async (t) => {
  const a = await expedition(t, id, camera)
  let s = initial()
  for (const [i, h] of answer.entries()) {
    if (i === 1) await a.resize(390, 844)
    if (i === 8) await a.resize(844, 390)
    if (i === 16) await a.resize(1050, 777)
    await a.touch(pos(h.from, true))
    s = choose(s, h.from)
    assert.equal(await a.state(), pack(s), 'selection ' + i)
    if (i === 5) {
      await a.resume()
      assert.equal(await a.state(), pack(s))
    }
    await a.touch(pos(h.to))
    s = choose(s, h.to)
    if (!complete(s)) assert.equal(await a.state(), pack(s), 'landing ' + i)
    if (i === 6 || i === 11) {
      await a.touch(map.undo)
      assert.equal(await a.state(), pack(recall(s, -1)))
      await a.resume()
      await a.touch(map.redo)
      assert.equal(await a.state(), pack(s))
    }
  }
  await a.win()
})
test('Dragging between perches commits on release. A cancelled gesture and a wrong landing do nothing', async (t) => {
  const a = await expedition(t, id, camera)
  const { from, to, over } = answer[0]
  await a.inspect('peak')
  await a.inspect('aerie')
  const mouse = a.page.mouse
  for (const end of [null, over, to]) {
    await mouse.move(...a.aim(pos(from, true)))
    await mouse.down()
    await mouse.move(...a.aim(pos(end ?? to)), { steps: 8 })
    if (end === null) await a.page.locator('canvas').dispatchEvent('blur')
    await mouse.up()
    await a.frame()
    assert.equal(await a.state(), end === to ? pack(fly(initial(), from, to)) : '')
  }
})
test('The last flight can be completed by keyboard and awards once even across a reload', async (t) => {
  const a = await useCamera(t, id, camera.views, 'phoenix')
  for (const item of [
    'Wind chime',
    'Waterfall',
    'Diamond phoenix',
    'Crystal plumage',
    'Sun wheel',
    'Snow petals',
  ])
    await a.press(item)
  assert.equal(await a.state(), '')
  let s = initial()
  for (const [j, { from, to }] of answer.entries()) {
    if (j % 4 === 0) await a.reload()
    await a.press(label(from))
    await a.press(label(to))
    s = fly(s, from, to)
    assert.equal(await a.state(), pack(s))
  }
  assert.ok((await a.state()).endsWith('~'))
  await a.reload()
  await a.win()
})
test('The plume count and coat of every nest match its age through a flight, undo and redo', async () => {
  await withIsland(
    (root, scene) => {
      const flock = root.getObjectsByProperty('name', 'Fledgling')
      assert.equal(flock.length, map.nests.length)
      const check = (s) => {
        scene.animate(0, 0)
        for (const [i, age] of read(s).entries()) {
          const chick = flock[i]
          assert.equal(chick.visible, age !== 0)
          if (!age) continue
          const crests = [1, 2, 3].filter((n) => chick.getObjectByName('Tuft' + n).visible)
          assert.deepEqual(crests, [age])
          const layers = chick.getObjectsByProperty('name', 'ChickDown')
          assert.ok(layers.length > 0)
          for (const layer of layers)
            assert.equal(layer.material.color.getHex(), [0, 0xff792b, 0x12befa, 0xef3eb1][age])
        }
      }
      const { from, to } = answer[0]
      const move = fly(initial(), from, to)
      check(initial())
      scene.hit('nest-' + from, new Vector3())
      scene.hit('nest-' + to, new Vector3())
      check(move)
      scene.hit('undo', new Vector3())
      check(initial())
      scene.hit('redo', new Vector3())
      check(move)
    },
    true,
    () => {},
  )
})
test('The moving flock clears branches, cups and architecture through every landing and the return flight', async () => {
  let won = 0
  await withIsland(
    (root, scene) => {
      checkTrip(camera, scene.constrainCamera)
      const check = clearance(root, 'Fledgling Firebird Clock Chime'.split(' '), {
        include: (m) => m.userData.authored,
        dynamic: true,
      })
      let i = 0
      const hit = (k) => scene.hit(k, new Vector3())
      function run(n) {
        for (let j = 0; j < n; j++) {
          scene.animate(++i / 12, 1 / 12)
          check()
        }
      }
      for (const [j, h] of answer.entries()) {
        if (j % 3 === 0) {
          hit('wheel')
          hit('call')
          hit('bells')
          hit('quill')
        }
        hit('nest-' + h.from)
        run(1)
        hit('nest-' + h.to)
        run(16)
        if (j === 3 || j === 12) {
          hit('undo')
          run(17)
          hit('redo')
          run(17)
        }
      }
      run(76)
      assert.equal(won, 1)
    },
    false,
    (_, finished) => {
      if (finished) won++
    },
  )
})
test('All four streams and both articulated wings clear the stonework, even at the end of the train', async () => {
  await withIsland(
    (root, scene) => {
      const clear = clearance(root, ['Firebird', 'Falling water'], {
        include: (m) =>
          m.userData.studioWater || (m.userData.authored && m.material?.name !== 'Icefall'),
        deform: true,
      })
      for (let k = 0; k < 27; k++) {
        if (k % 9 === 1) scene.hit('quill', new Vector3())
        scene.animate(k * 0.217, 0.217)
        clear()
      }
    },
    false,
    () => {},
  )
})
test('Chromium renders a full-body view, the crest and the eyrie', async (t) =>
  chromiumStart(t, id, ['Phoenix in flight', 'The crest', 'The eyrie', 'Crystal plumage']))
