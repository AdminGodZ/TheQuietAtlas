import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { game, screen, chromiumStart, useCamera, checkTrip } from './isles.mjs'
import { withIsland } from '../art/ember-archive/assembly.mjs'
import { clearance } from './solids.mjs'
import {
  complete,
  controls,
  initial,
  names,
  open,
  pack,
  recall,
  solved,
  unpack,
  upgrade,
  valid,
} from '../src/levels/ember-archive/rules.ts'
import {
  around,
  cells,
  course,
  highest,
  pour,
  s,
  top,
  untouched,
} from '../src/levels/ember-archive/shore.ts'
import { ready, Physics, position } from '../src/physics/world.ts'
import { point, tram } from '../src/levels/ember-archive/rail.ts'
import { flight, gateX, pouring, route } from '../src/levels/ember-archive/flow.ts'
import layout from '../src/levels/ember-archive/layout.json' with { type: 'json' }
import * as camera from '../src/levels/ember-archive/tour.ts'
const id = 'ember-archive'
const sluices = s.sluices.map((_, i) => i)
const mark = (l) => l.heights.join('') + l.lit.map(Number).join('')
// Every way to light all bowls with the fewest pours.
const { plans, positions } = (() => {
  let front = [{ at: untouched(), plan: [] }]
  const seen = new Set([mark(untouched())]),
    plans = []
  while (!plans.length) {
    const next = []
    for (const { at, plan } of front)
      for (const i of sluices) {
        const after = pour(at, i)
        if (!after) continue
        if (after.lit.every(Boolean)) plans.push([...plan, i])
        else if (!seen.has(mark(after))) {
          seen.add(mark(after))
          next.push({ at: after, plan: [...plan, i] })
        }
      }
    front = next
    assert.ok(front.length || plans.length, 'The bowls can be lit')
  }
  return { plans, positions: seen.size }
})()
const plan = plans[0]

test('Lava always takes the lowest neighbour, every pour raises the land and the true heights agree', () => {
  assert.equal(cells.length, s.heights.length)
  for (const [i, near] of around.entries()) {
    assert.ok(near.length >= 2 && near.length <= 6)
    for (const k of near) assert.ok(around[k].includes(i))
    // The lean of the shore settles every tie, and never fakes a whole step.
    const y = near.map((k) => top(k, 3)[1])
    assert.deepEqual(
      y,
      y.toSorted((a, b) => a - b),
    )
    assert.equal(new Set(y.map((n) => n.toFixed(4))).size, y.length)
    assert.ok(y.at(-1) - y[0] < s.step - 0.05)
  }
  let at = untouched()
  for (const i of plan) {
    const path = course(at.heights, i)
    assert.equal(path[0], s.sluices[i])
    for (const [n, cell] of path.entries()) {
      const drops = around[cell].filter((k) => at.heights[k] < at.heights[cell])
      if (n === path.length - 1) assert.equal(drops.length, 0)
      else assert.equal(at.heights[path[n + 1]], Math.min(...drops.map((k) => at.heights[k])))
    }
    const next = pour(at, i)
    next.heights.forEach((h, k) => {
      assert.equal(h - at.heights[k], Number(path.slice(1).includes(k)))
      assert.ok(h <= highest)
    })
    at = next
  }
  assert.ok(at.lit.every(Boolean))
})

test('The puzzle needs ten pours, going from bowl to bowl fails and careless pouring almost never works', () => {
  assert.equal(plan.length, 10)
  assert.ok(positions > 3000)
  // A player who always takes the shortest way to one more bowl gets stuck.
  const nearest = (from) => {
    let front = [from]
    const seen = new Set()
    while (front.length) {
      const next = [],
        found = []
      for (const at of front)
        for (const i of sluices) {
          const after = pour(at, i)
          if (!after || seen.has(mark(after))) continue
          seen.add(mark(after))
          ;(mark(after).slice(-3) === mark(from).slice(-3) ? next : found).push(after)
        }
      if (found.length) return found
      front = next
    }
    return []
  }
  let ends = [untouched()]
  for (let n = 0; n < s.bowls.length; n++) ends = ends.flatMap(nearest)
  assert.equal(ends.length, 0)
  let seed = 7,
    wins = 0
  const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647)
  for (let k = 0; k < 20000; k++) {
    let at = untouched()
    for (;;) {
      const ways = sluices.map((i) => pour(at, i)).filter(Boolean)
      if (!ways.length) break
      at = ways[Math.floor(random() * ways.length)]
      if (at.lit.every(Boolean)) {
        wins++
        break
      }
    }
  }
  assert.ok(wins < 20000 / 400, wins + ' of 20000 careless games')
})

test('Pours can be taken back one by one and every save is checked', () => {
  assert.equal(pack(initial()), '')
  let state = initial()
  for (const i of plan) {
    const next = open(state, i)
    assert.deepEqual(recall(next), next.length === plan.length ? next : state)
    state = next
    assert.ok(valid(pack(state)))
    assert.deepEqual(unpack(pack(state)), state)
    assert.equal(solved(pack(state)), false)
  }
  assert.ok(complete(state))
  assert.ok(solved(pack(state, true)))
  assert.equal(open(state, 0), state)
  for (const value of ['', 'el', 'el!', 'el4', 'elx', pack(state).slice(0, -1), pack(state) + '0', 'el0!'])
    assert.ok(!valid(value), value)
  // A walled-in sluice refuses to open.
  let full = initial()
  for (;;) {
    const next = sluices.map((i) => open(full, i)).find((n) => n !== full)
    if (!next || complete(next)) break
    full = next
  }
  assert.ok(pack(full).length < 40)
  for (const old of ['ea' + '0184'.repeat(4), 'ea' + '0184'.repeat(4) + '~'])
    assert.equal(upgrade(old), '')
  assert.equal(upgrade(pack(plan)), pack(plan))
  assert.match(controls('').find((c) => c.id === 'steps').description, /3 with a cold bowl/)
  assert.match(controls('el0').find((c) => c.id === 'horn').description, /1 pour\./)
})

test('The stream stays above the land along every route of the solution', () => {
  let at = untouched()
  for (const i of plan) {
    const path = course(at.heights, i)
    const { beads, reached } = route(i, path, at.heights)
    assert.equal(reached.length, path.length)
    assert.ok(Math.abs(beads[0].p.x - gateX[i]) < 1e-9)
    for (const { p } of beads) {
      const under = cells.findIndex((_, k) => {
        const [x, , z] = top(k, 0)
        return Math.hypot(x - p.x, z - p.z) < s.pitch * 0.47
      })
      if (under >= 0) assert.ok(p.y > top(under, at.heights[under])[1], 'column ' + under)
    }
    path.forEach((cell, n) => {
      const [x, , z] = top(cell, 0)
      assert.ok(Math.hypot(beads[reached[n]].p.x - x, beads[reached[n]].p.z - z) < 1e-9)
    })
    at = pour(at, i)
  }
})

test('The molten sheet conserves discharge, follows its ballistic arc and meets the sea', () => {
  const { speed, width, depth, shore } = layout.magma
  for (let i = 0; i <= 120; i++) {
    const p = pouring((flight * i) / 120)
    assert.ok(Math.abs(p.width * p.depth * p.speed - width * depth * speed) < 1e-8)
    assert.ok(Math.abs(p.ny * p.ny + p.nz * p.nz - 1) < 1e-9)
  }
  assert.ok(Math.abs(pouring(flight).y - shore[1]) < 1e-6)
  assert.ok(Math.abs(pouring(flight).z - shore[2]) < 1e-6)
})
test('The loaded wagon follows the inclined rail, settles and brakes at either end', async () => {
  await ready()
  const p = new Physics()
  try {
    const a = tram(p)
    for (const target of [layout.lift.span, 0]) {
      a.toggle()
      for (let j = 0; j < 660; j++) {
        a.tick()
        p.advance()
        assert.ok(point(a.distance()).distanceTo(position(a.body)) < 0.003)
        assert.ok(new Vector3().copy(a.body.linvel()).length() < 1.69)
      }
      assert.ok(Math.abs(target - a.distance()) < 0.004)
    }
  } finally {
    p.dispose()
  }
})
test('The visible mechanism, the studio and the animals remain clear during simultaneous operation', async () => {
  await withIsland(
    (root, scene) => {
      checkTrip(camera, scene.constrainCamera)
      const check = clearance(
        root,
        'Jaw TailFan Cage Vent SunVane Cart Wheel Winch Pup0 Pup1 Prism Rod Tool0 Tool1 WingLeft WingRight Vase Sluice Valve Ringer Tongue'.split(
          ' ',
        ),
        {
          include: (m) =>
            m.userData.authored || ['Mountain grove', 'Buds and stems'].includes(m.parent?.name),
        },
      )
      const hit = (k) => scene.hit(k, new Vector3())
      for (let j = 0; j < 3; j++) {
        for (const k of [
          'book',
          'bell',
          'cart',
          'cabinet',
          'tool',
          'tongs',
          'dragon',
          'newt',
          'geode',
          'tail',
          'wheel',
          'wind',
        ])
          hit(k)
        hit('sluice-' + j)
        for (let i = 0; i < 107; i++) {
          if (j === 2 && i === 46)
            scene.drag(
              {
                key: 'cart',
                point: root.getObjectByName('Cart').getWorldPosition(new Vector3()),
                target: new Vector3(249, 73, 5),
              },
              91,
              1,
            )
          if (i === 78) scene.release()
          if (i === 60) hit('sluice-3')
          if (i === 93) hit('horn')
          scene.animate((i + 107 * j) / 21, 1 / 21)
          check()
        }
      }
    },
    false,
    () => {},
  )
})

const { trough, horn } = s
const locate = (a, ...point) => screen(point, a.page.viewportSize(), camera.opening, camera.views.steps)
const wheel = (a, i) => locate(a, gateX[i], trough.y + 0.7, trough.z + 0.69)
test('Sluices and horn answer clicks and touch through portrait and landscape layouts', async (t) => {
  const a = await game(t, id)
  await a.visit()
  await a.inspect('workshop')
  await a.press('Pattern book')
  await a.inspect('steps')
  let state = open(initial(), 0)
  await a.page.mouse.click(...wheel(a, 0))
  await a.frame()
  assert.equal(await a.state(), pack(state))
  await a.tap(locate(a, horn[0] - 0.29, horn[1] + 0.33, horn[2] - 0.19))
  state = recall(state)
  assert.equal(await a.state(), '')
  const sizes = [
    [1240, 770],
    [375, 812],
    [844, 390],
    [568, 320],
  ]
  for (const [n, i] of plan.entries()) {
    if (n % 3 === 0) {
      const [width, height] = sizes[n / 3]
      await a.page.setViewportSize({ width, height })
      await a.frame()
      if (n === 3) await a.reload()
      if (n === 3) await a.inspect('steps')
    }
    // The chute below the wheel opens the same sluice.
    await a.tap(n % 2 ? wheel(a, i) : locate(a, gateX[i], trough.y + 0.06, trough.z + 0.9))
    state = open(state, i)
    if (n < plan.length - 1) assert.equal(await a.state(), pack(state))
  }
  await a.win()
})

test('The first workshop cutaway reuses the island shaders', async (t) => {
  const a = await game(t, id, { motion: true })
  await a.visit()
  // The hillside hides two lamps. Count the actual GPU work triggered by
  // opening the workshop, independent of driver caching and machine speed.
  await a.page.evaluate(() => {
    const gl = document.querySelector('#world-canvas').getContext('webgl2')
    const link = gl.linkProgram.bind(gl)
    window.newPrograms = 0
    gl.linkProgram = (...args) => {
      window.newPrograms++
      link(...args)
    }
  })
  await a.inspect('workshop')
  const work = await a.page.evaluate(() => ({
    programs: window.newPrograms,
    error: document.querySelector('#world-canvas').getContext('webgl2').getError(),
  }))
  assert.equal(work.programs, 0)
  assert.equal(work.error, 0)
})

test('An animated keyboard visit and a reload while the ending is in progress', async (t) => {
  const a = await useCamera(t, id, camera.views, 'ember')
  for (const k of [
    'Bronze dragon',
    'Vent wheel',
    'Crucible',
    'Ore cart',
    'Salamanders',
    'Geodes',
    'Blowpipe',
    'Display case',
    'Chimney vane',
    'Forge bell',
    'Pattern book',
    'Tongs',
  ])
    await a.press(k)
  assert.equal(await a.state(), '')
  let state = initial()
  for (const [n, i] of plan.entries()) {
    await a.press(names[i])
    state = open(state, i)
    assert.equal(await a.state(), pack(state))
    // A quick player opens the next sluice while the lava still runs.
    if (n % 3 === 2) await a.page.waitForTimeout(700)
    if (n === 4) {
      await a.press('Dragon horn')
      assert.equal(await a.state(), pack(recall(state)))
      await a.press(names[i])
      await a.reload()
      assert.equal(await a.state(), pack(state))
    }
  }
  assert.ok((await a.state()).endsWith('~'))
  await a.reload()
  await a.win()
})
test('The foundry and lava shaders run on Chromium, including repeated control taps', async (t) => {
  const a = await chromiumStart(t, id, [
    'Bronze dragon',
    'Ore railway',
    'Glass studio',
    'Pattern book',
    'Basalt steps',
  ])
  await a.page.mouse.dblclick(...wheel(a, 3))
  await a.frame()
  const twice = open(open(initial(), 3), 3)
  assert.equal(await a.state(), pack(twice))
  await a.tap(wheel(a, 3))
  assert.equal(await a.state(), pack(open(twice, 3)))
})
