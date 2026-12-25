import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { withIsland } from '../art/mooncap-hollow/assembly.mjs'
import { clearance } from './solids.mjs'
import { game, screen, chromiumStart, useCamera, checkTrip } from './isles.mjs'
import * as camera from '../src/levels/mooncap-hollow/tour.ts'
import {
  complete,
  controls,
  houses,
  initial,
  lodgers,
  neighbours,
  pack,
  solved,
  strings,
  swap,
  title,
  troubles,
  unpack,
  upgrade,
  valid,
} from '../src/levels/mooncap-hollow/rules.ts'
const id = 'mooncap-hollow'

const every = []
;(function house(at, free) {
  if (!free.length) every.push(at)
  for (const i of free)
    house(
      [...at, i],
      free.filter((k) => k !== i),
    )
})([], [0, 1, 2, 3, 4, 5, 6])
const answers = every.filter(complete)
const awake = (at) => troubles(at).filter((list) => list.length).length
// Take each lodger home in turn. No handwritten route.
function moves(from, order = lodgers.map((_, i) => i)) {
  const list = []
  let at = from
  for (const who of order) {
    const house = answers[0][who]
    if (at[who] === house) continue
    list.push([who, house])
    at = swap(at, who, house)
  }
  assert.ok(complete(at))
  return list
}

test('The seven lodgers have one good night among 5,040, and every habit counts', () => {
  assert.equal(every.length, 5040)
  assert.equal(answers.length, 1)
  const start = initial()
  assert.ok(start.every((house, who) => house !== answers[0][who]))
  assert.equal(moves(start).length, 6)
  // Two already sleep, but in the wrong house.
  assert.equal(awake(start), 5)
  // Without any single habit there would be other answers.
  const habits = new Set(every.flatMap((at) => troubles(at).flatMap((list, who) => list.map((k) => who + k))))
  assert.equal(habits.size, 10)
  for (const habit of habits)
    assert.ok(
      every.some((at) => {
        const left = troubles(at).flatMap((list, who) => list.map((k) => who + k))
        return left.length === 1 && left[0] === habit
      }),
      habit,
    )
  // Simply keeping whatever wakes nobody else rarely gets there.
  let seed = 8
  const random = (n) => ((seed = (seed * 48271) % 2147483647) >> 8) % n
  let lucky = 0
  for (let k = 0; k < 400; k++) {
    let at = start
    for (let j = 0; j < 60 && !complete(at); j++) {
      const next = swap(at, random(7), random(7))
      if (awake(next) <= awake(at)) at = next
    }
    if (complete(at)) lucky++
  }
  assert.ok(lucky < 60, lucky + ' lucky nights')
})

test('Houses, strings and saves agree', () => {
  for (const [i, list] of neighbours.entries())
    for (const j of list) assert.ok(i !== j && neighbours[j].includes(i))
  assert.equal(neighbours.flat().length, strings.length * 2)
  let at = initial()
  assert.equal(pack(at), '')
  for (const [who, house] of moves(at)) {
    const before = at
    at = swap(at, who, house)
    // A swap is its own way back.
    assert.deepEqual(swap(before, who, house), at)
    if (!complete(at)) assert.deepEqual(swap(at, who, before[who]), before)
    const text = pack(at, true)
    assert.ok(valid(text))
    assert.deepEqual(unpack(text), at)
    assert.equal(solved(text), complete(at))
  }
  assert.equal(swap(at, 0, at[1]), at)
  const text = pack(at)
  for (const s of [
    'ml',
    'ml0123',
    'ml0123455',
    'ml01234567',
    text.slice(0, -1),
    text + '!',
    '!',
    'ml' + initial().join(''),
  ])
    assert.ok(!valid(s), s)
  // An unfinished visit to the old nursery starts afresh.
  assert.equal(upgrade('mh' + '0'.repeat(19)), '')
  assert.equal(upgrade('mh' + '0'.repeat(19) + '~'), '')
  assert.equal(upgrade(text), text)
  // What a screen reader hears follows from the windows alone.
  const heard = controls('').filter((c) => c.id.startsWith('lodger-'))
  assert.equal(heard.length, 7)
  assert.equal(heard.filter((c) => c.description.includes('Sound asleep')).length, 2)
})

test('Lodgers, lantern strings, ferry and fixtures are clear, wherever anybody moves', async () => {
  await withIsland(
    (root, scene) => {
      checkTrip(camera, scene.constrainCamera)
      const check = clearance(root, ['Lodger', 'Ferry', 'Bell', 'LeafPage', 'Drawer', 'Globe', 'Raft'], {
        // Thoughts, notes and light float freely. Everything else is solid.
        include: (m) => {
          if (!m.userData.authored) return false
          for (let o = m; o; o = o.parent)
            if (/^(Zed|Thought|Fret|Tune|Sign|Halo|Welcome)/.test(o.name)) return false
          return true
        },
      })
      let time = 0
      const run = (seconds) => {
        for (let i = 0; i < seconds * 15; i++) {
          scene.animate((time += 1 / 15), 1 / 15)
          if (i % 2) check()
        }
      }
      run(0.4)
      let at = initial()
      for (let j = 0; j < 14; j++) {
        // Never solve it, or nobody would move any more.
        const who = j % 7,
          house = (at[who] + 1 + (j % 5)) % 7
        const next = swap(at, who, house)
        if (complete(next)) continue
        scene.hit('lodger-' + who, new Vector3())
        run(0.4)
        scene.hit('house-' + house, new Vector3())
        at = next
        for (const k of ['bell', 'drawer', 'book', 'globe', 'basket']) if (j % 2) scene.hit(k, new Vector3())
        if (j % 4 === 0)
          scene.drag(
            {
              key: 'basket',
              point: root
                .getObjectByName('Ferry')
                .position.clone()
                .add(new Vector3(1, 0.209, 0.392)),
              target: new Vector3(j % 8 ? -49 : 100, 0, j % 3 ? -32 : 72),
            },
            10,
            13,
          )
        run(2.9)
        scene.release()
      }
    },
    false,
    () => {},
  )
})

const seat = (i, up = 0.35) => {
  const { at, yaw, ledge } = houses[i]
  return [at[0] + 0.5 * Math.sin(yaw), ledge + up, at[2] + 0.5 * Math.cos(yaw)]
}
// Six windows look out to the front. The seventh waits around the corner.
const spec = (i) => (houses[i].name === 'Fern' ? camera.views.garden : camera.views.front)

test('A full muted playthrough by touch, including a reload and rotating a phone', async (t) => {
  const a = await game(t, id)
  await a.visit()
  let at = initial(),
    shown = ''
  const show = async (i) => {
    const view = houses[i].name === 'Fern' ? 'garden' : 'front'
    if (shown === view) return
    await a.inspect(view)
    shown = view
  }
  const tap = async (i) => {
    await show(i)
    await a.tap(screen(seat(i), a.page.viewportSize(), camera.opening, spec(i)))
  }
  const list = moves(at)
  for (const [k, [who, house]] of list.entries()) {
    if (k === 1 || k === 3 || k === 5) {
      await a.page.setViewportSize(
        k === 1
          ? { width: 375, height: 812 }
          : k === 3
            ? { width: 844, height: 390 }
            : { width: 1260, height: 812 },
      )
      await a.frame()
    }
    if (k === 2) {
      await a.reload()
      shown = ''
      assert.equal(await a.state(), pack(at))
    }
    await tap(at[who])
    await tap(house)
    at = swap(at, who, house)
    if (k < list.length - 1) assert.equal(await a.state(), pack(at))
  }
  await a.win()
})

test('A lodger can be carried to another window. Letting go over the lake changes nothing', async (t) => {
  const a = await game(t, id)
  await a.visit()
  await a.inspect('front')
  const at = initial()
  const spot = (i) => screen(seat(i), a.page.viewportSize(), camera.opening, camera.views.front)
  const front = houses.map((h, i) => i).filter((i) => spec(i) === camera.views.front)
  const [from, to] = front
  const carry = async (path) => {
    await a.page.mouse.move(...path[0])
    await a.page.mouse.down()
    for (const p of path.slice(1)) await a.page.mouse.move(...p, { steps: 6 })
    await a.page.mouse.up()
    await a.frame()
  }
  await carry([spot(from), [30, 400]])
  assert.equal(await a.state(), '')
  await carry([spot(from), [600, 500], spot(to)])
  assert.equal(await a.state(), pack(swap(at, at.indexOf(from), to)))
})

test('The coda survives a reload, sound, both camera moves and keyboard exploration', async (t) => {
  const a = await useCamera(t, id, camera.views, 'mooncap')
  for (const label of [
    'Acorn boat',
    'Medicine drawer',
    'Leaf press',
    'Glass cloche',
    'Apothecary bottles',
    'Mushroom bell',
  ])
    await a.press(label)
  assert.equal(await a.state(), '')
  for (const [who, house] of moves(initial(), [6, 5, 4, 3, 2, 1, 0])) {
    await a.press(title(lodgers[who]))
    await a.press(houses[house].name + ' house')
    await a.page.waitForTimeout(3300)
  }
  assert.match(await a.state(), /[~!]$|^$/)
  await a.reload()
  await a.win()
})
test('Mooncap shaders and cutaway in Chromium', async (t) =>
  chromiumStart(t, id, ['Owl', 'Round door', 'Medicine drawer']))
