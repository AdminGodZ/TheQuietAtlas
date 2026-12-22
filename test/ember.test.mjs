import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { game, screen, chromiumStart, useCamera, checkTrip } from './isles.mjs'
import { withIsland } from '../art/ember-archive/assembly.mjs'
import { clearance } from './solids.mjs'
import {
  initial,
  change,
  names,
  pack,
  unpack,
  valid,
  solved,
} from '../src/levels/ember-archive/rules.ts'
import {
  s,
  basis,
  cutting,
  expose,
  onWall,
  complete,
  aligned,
  sources,
} from '../src/levels/ember-archive/optics.ts'
import { ready, Physics, position } from '../src/physics/world.ts'
import { point, tram } from '../src/levels/ember-archive/rail.ts'
import { flight, pouring } from '../src/levels/ember-archive/flow.ts'
import layout from '../src/levels/ember-archive/layout.json' with { type: 'json' }
import * as camera from '../src/levels/ember-archive/tour.ts'
const id = 'ember-archive'
const candidates = sources.map((_, i) => {
  const ok = []
  for (let x = -s.span[0]; x <= s.span[0]; x++)
    for (let y = -s.span[1]; y <= s.span[1]; y++)
      for (let roll = 0; roll < s.stops; roll++)
        for (let filter = -1; filter < s.colors.length; filter++) {
          if (aligned({ x, y, roll, filter }, i)) ok.push({ x, y, roll, filter })
        }
  return ok
})
const goals = candidates.map((a) => a[0])

test('All four slides register uniquely, the inverse projection agrees and malformed saves are rejected', () => {
  assert.ok(candidates.every((c) => c.length === 1))
  assert.ok(complete(goals))
  assert.equal(pack(initial()), '')
  assert.ok(!solved(pack(goals)))
  assert.ok(solved(pack(goals, true)))
  for (let i = 0; i < goals.length; i++) {
    const f = basis(i, goals[i])
    assert.ok(Math.abs(f.across.dot(f.vertical)) < 1e-10)
    assert.ok(Math.abs(f.forward.dot(f.across)) < 1e-10)
    for (const [x, y] of [
      [-2, 1.5],
      [1, 0],
      [0, -2.16],
      [2.291, 1.111],
    ]) {
      const p = new Vector3(x, y, 0)
      const slope = expose(cutting[i], p)
      assert.ok(onWall(f, ...slope).distanceTo(p) < 1e-9)
    }
    for (const args of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
      [0, 0, 1],
      [0, 0, -1],
      [0, 0, 0, 1],
    ]) {
      const state = change(goals, i, ...args)
      assert.ok(!complete(state))
      assert.deepEqual(unpack(pack(state)), state)
      assert.ok(valid(pack(state)))
      assert.ok(!valid(pack(state) + '!'))
      assert.deepEqual(change(state, i, ...args.map((v) => -v)), goals)
    }
  }
  for (const value of [
    '',
    'ea',
    'ea!!!',
    'ea' + 'FFFF'.repeat(4),
    'ea' + '0005'.repeat(4),
    'ea' + '0084'.repeat(4),
    pack(goals).slice(0, -1),
    pack(goals) + '~',
  ])
    assert.ok(!valid(value))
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
        'Jaw TailFan Cage Vent SunVane Cart Wheel Winch Pup0 Pup1 Prism Rod Tool0 Tool1 WingLeft WingRight Vase Yoke Lantern Plate Shutter Ringer Tongue'.split(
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
        for (let k = 0; k < 4; k++) {
          hit('switch-' + k)
          hit('spin-' + k)
          for (let i = 0; i < 11; i++) {
            hit((j !== 1 ? 'left-' : 'right-') + k)
            hit((j % 2 ? 'down-' : 'up-') + k)
          }
        }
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
          scene.animate((i + 107 * j) / 21, 1 / 21)
          check()
        }
      }
    },
    false,
    () => {},
  )
})

const locate = (a, x, y, z) =>
  screen(
    [s.at[0] - x, s.at[1] + s.h + y, s.at[2] - z],
    a.page.viewportSize(),
    camera.opening,
    camera.views.archive,
  )
test('Physical image drags and touch controls through portrait and landscape layouts', async (t) => {
  const a = await game(t, id)
  await a.visit()
  await a.inspect('workshop')
  await a.press('Pattern book')
  await a.inspect('archive')
  let state = initial()
  const mouse = a.page.mouse
  // Start on the projected eye, not its moving bounding box.
  const eye = new Vector3(-1.943, 1.288, 0)
  const p = onWall(basis(0, state[0]), ...expose(cutting[0], eye))
  await mouse.move(...locate(a, p.x, p.y, 0.042))
  await mouse.down()
  await mouse.move(...locate(a, p.x + s.step, p.y, 0.042), { steps: 5 })
  await mouse.up()
  await a.frame()
  state = change(state, 0, 1)
  assert.equal(await a.state(), pack(state))
  for (let i = 0; i < goals.length; i++) {
    if (i === 1) await a.reload()
    const [width, height] = [
      [1240, 770],
      [375, 812],
      [844, 390],
      [568, 320],
    ][i]
    await a.page.setViewportSize({ width, height })
    await a.frame()
    if (i === 1) await a.inspect('archive')
    const o = sources[i]
    const goal = goals[i]
    const delta = (goal.filter - state[i].filter + s.colors.length + 1) % (s.colors.length + 1)
    for (let n = 0; n < delta; n++) {
      await a.tap(locate(a, o.x + (state[i].filter - 1) * 0.146, o.y - 1.134, o.z + 0.821))
      state = change(state, i, 0, 0, 0, 1)
      assert.equal(await a.state(), pack(state))
    }
    const rotations = (goal.roll - state[i].roll + s.stops) % s.stops
    for (let n = 0; n < rotations; n++) {
      await a.tap(locate(a, o.x, o.y, o.z))
      state = change(state, i, 0, 0, 1)
      assert.equal(await a.state(), pack(state))
    }
    const dx = goal.x - state[i].x,
      dy = goal.y - state[i].y
    const start = locate(a, o.x, o.y, o.z)
    await mouse.move(...start)
    await mouse.down()
    const centre = locate(a, o.x, o.y, o.z + 0.592),
      end = locate(a, o.x + (dx * s.step) / 1.316, o.y + (dy * s.step) / 1.316, o.z + 0.592)
    await mouse.move(start[0] + end[0] - centre[0], start[1] + end[1] - centre[1], { steps: 6 })
    // Let the last drag render before releasing, as on a touch screen.
    await a.frame()
    await mouse.up()
    await a.frame()
    state = change(state, i, dx, dy)
    if (i !== goals.length - 1) assert.equal(await a.state(), pack(state))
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
    'Fire bowl',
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
  for (const [i, goal] of goals.entries()) {
    const label = names[i] + ' lantern'
    const old = state[i],
      dx = goal.x - old.x,
      dy = goal.y - old.y
    const actions = [
      [label, (goal.filter - old.filter + 5) % 5],
      [label + (dx > 0 ? ' right' : ' left'), Math.abs(dx)],
      [label + (dy > 0 ? ' up' : ' down'), Math.abs(dy)],
      [label + ' spin', (goal.roll - old.roll + s.stops) % s.stops],
    ]
    for (const [key, n] of actions) for (let j = 0; j < n; j++) await a.press(key)
    state = state.with(i, goal)
    assert.equal(await a.state(), pack(state))
    if (i === 1) {
      await a.reload()
      assert.equal(await a.state(), pack(state))
    }
  }
  await a.reload()
  await a.win()
})
test('The foundry shaders and gallery run on Chromium, including repeated control taps', async (t) => {
  const a = await chromiumStart(t, id, [
    'Bronze dragon',
    'Cliff path',
    'Glass studio',
    'Pattern book',
    'Vault',
  ])
  const o = sources[0]
  const position = locate(a, o.x, o.y, o.z)
  await a.page.mouse.dblclick(...position)
  await a.frame()
  assert.equal(await a.state(), pack(change(initial(), 0, 0, 0, 2)))
  await a.tap(position)
  assert.equal(await a.state(), pack(change(initial(), 0, 0, 0, 3)))
})
