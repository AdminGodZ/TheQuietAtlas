import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { withIsland } from '../art/sounding-deep/assembly.mjs'
import { clearance } from './solids.mjs'
import { game, screen, chromiumStart, useCamera, checkTrip } from './isles.mjs'
import * as camera from '../src/levels/sounding-deep/tour.ts'
import { ready, vec, pointOn, position } from '../src/physics/world.ts'
import { WaveField } from '../src/physics/waves.ts'
import { harbour, waterline } from '../src/levels/sounding-deep/rig.ts'
import {
  distance,
  xAt,
  shift,
  hz,
  complete,
  initial,
  pack,
  unpack,
  solved,
  valid,
} from '../src/levels/sounding-deep/rules.ts'
import site from '../src/levels/sounding-deep/layout.json' with { type: 'json' }
const id = 'sounding-deep',
  s = site.score

// Explore all legal placements by moving the bridges, without storing an answer.
function search() {
  const seen = new Set(['']),
    queue = [{ state: initial(), moves: [] }],
    results = []
  for (const { state, moves } of queue) {
    if (complete(state)) results.push({ state, moves })
    for (let i = 0; i < state.length - 1; i++)
      for (const d of [-1, 1]) {
        const next = shift(state, i, d)
        const key = pack(next)
        if (seen.has(key)) continue
        seen.add(key)
        queue.push({ state: next, moves: [...moves, { i, d }] })
      }
  }
  return { queue, results }
}
const { queue, results } = search(),
  { moves } = results[0]
test('The coupled strings have one reachable accord and reversible stops', () => {
  assert.equal(results.length, 1)
  assert.equal(queue.length, 8500)
  assert.ok(moves.length >= 14)
  for (const { state } of queue) {
    const key = pack(state)
    assert.deepEqual(unpack(key), state)
    assert.equal(valid(key), !!key)
    assert.equal(solved(key), false)
    assert.equal(solved(pack(state, true)), complete(state))
    assert.equal(distance(state, 4), s.length)
    const f = s.arches.map(([i, h, j, k]) => Math.abs(hz(state[i], h) - hz(state[j], k)))
    assert.equal(
      f.every((a) => a < 1e-7),
      complete(state),
    )
    for (let i = 0; i < 4; i++)
      for (const d of [-1, 1]) {
        const next = shift(state, i, d)
        if (next !== state) assert.deepEqual(shift(next, i, -d), state)
      }
  }
  for (const t of [
    'sd',
    'sd00000',
    'sd44444!',
    'sd!',
    'sdzzzzz',
    pack(results[0].state).slice(0, -1),
    pack(initial()) + '!',
    pack(queue[1].state) + '~',
  ])
    assert.ok(!valid(t))
})
test('The buoy rides the waterline and stays tethered during large pulls', async () => {
  await ready()
  const water = new WaveField()
  const { hull, p, cable, rock, tick } = harbour(water)
  try {
    const { mass, probes } = waterline()
    assert.ok(mass > 40 && mass < 290)
    assert.ok(Math.abs(hull.mass() - mass) < 1e-4)
    assert.ok(probes.every((q) => q.depth > 0 && q.area > 0))
    let highest = -10,
      lowest = 10
    for (let i = 0; i < 2000; i++) {
      if (i === 308) {
        rock()
        water.strike(site.buoy.at[0], site.buoy.at[2])
      }
      if (i === 477) p.take(hull, position(hull), 3.47)
      if (i === 1056) p.release()
      if (p.held) p.move(vec(-20, 0, i > 800 ? 77 : -61))
      water.time += 1 / 120
      tick()
      assert.ok(pointOn(hull, cable.hook).distanceTo(cable.pin) <= cable.length + 0.004)
      const y = position(hull).y
      if (i < 300) {
        highest = Math.max(highest, y)
        lowest = Math.min(lowest, y)
      }
      assert.ok(y > -0.41 && y < 0.55)
    }
    assert.ok(highest - lowest > 0.019)
    assert.ok(Math.abs(position(hull).y - site.buoy.at[1]) < 0.061)
  } finally {
    p.dispose()
  }
})
test('Keys, shades, rotating glass, stop blocks, study fittings, birds and buoy are clear', async () => {
  await withIsland(
    (root, scene) => {
      checkTrip(camera, scene.constrainCamera)
      const check = clearance(
        root,
        'Iris PipeKey Sharp Swell Bell Buoy Puffin Book DeskDrawer Vane Globe Bridge Glyph0 Glyph1 Glyph2 Glyph3 Glyph4'.split(
          ' ',
        ),
        {
          include: (m) =>
            m.userData.authored ||
            ['Braided signal lights', 'Buds and stems', 'Rock garden'].includes(m.parent?.name),
        },
      )
      const hit = (k) => scene.hit(k, new Vector3())
      for (let j = 0; j < 4; j++) {
        for (const k of [
          'book',
          'drawer',
          'wind',
          'globe',
          'puffin',
          'swell',
          'iris',
          'buoy',
          'bell',
        ])
          hit(k)
        for (let n = 0; n < 15; n++) for (const id of ['ivory-', 'sharp-']) hit(id + n)
        for (let k = 0; k < 48; k++) {
          if (k % 2 === 0) hit((j % 2 ? 'left-' : 'right-') + j)
          if (k === 4)
            scene.drag(
              {
                key: 'buoy',
                point: root
                  .getObjectByName('Buoy')
                  .position.clone()
                  .add(new Vector3(0, 0.342, 0)),
                target: new Vector3(j % 2 ? 77 : -88, 0, j > 1 ? 193 : -74),
              },
              30,
              40,
            )
          if (k === 34) scene.release()
          scene.animate((j * 48 + k) / 30, 1 / 30)
          check()
        }
      }
    },
    false,
    () => {},
  )
})
test('Silent touch play, desktop drag, phone rotation, reload, seal and replay', async (t) => {
  const a = await game(t, id)
  await a.visit()
  await a.inspect('instruments')
  const project = (x, y = s.bridgeY, z = s.face + 0.09) =>
    screen(
      [s.at[0] - x, s.at[1] + y, s.at[2] - z],
      a.page.viewportSize(),
      camera.opening,
      camera.views.instruments,
    )
  const mouse = a.page.mouse
  let lengths = initial()
  await a.tap(project(1.5 * s.pitch, s.upper, 0.41))
  assert.equal(await a.state(), '')
  const drag = async (i, delta) => {
    const x = xAt(distance(lengths, i))
    await mouse.move(...project(x))
    await mouse.down()
    await mouse.move(...project(x + delta * s.fret), { steps: 8 })
    await mouse.up()
    await a.frame()
    lengths = shift(lengths, i, delta)
    assert.equal(await a.state(), pack(lengths))
  }
  await drag(0, 3)
  await drag(0, -3)
  for (const [j, { i, d }] of moves.entries()) {
    if (j === 2 || j === 7 || j === 11) {
      await a.page.setViewportSize(
        j === 2
          ? { width: 375, height: 812 }
          : j === 7
            ? { width: 844, height: 390 }
            : { width: 1190, height: 761 },
      )
      await a.frame()
    }
    if (j === 5) {
      await a.reload()
      await a.inspect('instruments')
      assert.equal(await a.state(), pack(lengths))
    }
    await a.tap(project(xAt(distance(lengths, i)) + 0.212 * d))
    lengths = shift(lengths, i, d)
    if (j !== moves.length - 1) assert.equal(await a.state(), pack(lengths))
  }
  await a.win()
})
test('Music, sightlines and physical features work by keyboard, reloading mid-coda', async (t) => {
  const a = await useCamera(t, id, camera.views, 'shell')
  for (const label of [
    'Puffins',
    'Harbour bell',
    'Celestial globe',
    'Captain’s folio',
    'Chart drawer',
    'Bell buoy',
    'Sea stars',
    'Fulmars',
    'Weather vane',
    'Organ key 1',
    'Upper key 1',
    'Swell shutters',
    'Star string',
    'Window 2',
  ])
    await a.press(label)
  assert.equal(await a.state(), '')
  for (const { i, d } of moves) await a.press('Bridge ' + (i + 1) + (d === 1 ? ' right' : ' left'))
  assert.ok((await a.state()).endsWith('~'))
  await a.reload()
  await a.win()
})
test('Shell, wave shaders and instrument drag handles in Chromium', async (t) =>
  chromiumStart(t, id, ['Rose window', 'Window 1', 'Crown string', 'Puffins']))
