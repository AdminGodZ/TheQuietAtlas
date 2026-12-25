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
import { basins, brim, channels, height, reach, trough } from '../src/levels/sounding-deep/basins.ts'
import {
  complete,
  controls,
  drift,
  gates,
  homes,
  initial,
  marks,
  open,
  pack,
  places,
  pull,
  shell,
  solved,
  unpack,
  upgrade,
  valid,
  voyages,
} from '../src/levels/sounding-deep/rules.ts'
import site from '../src/levels/sounding-deep/layout.json' with { type: 'json' }
const id = 'sounding-deep'

// Follow the moon everywhere it can go, without storing an answer.
const seen = new Map([[pack(initial()), { state: initial(), way: [] }]])
for (const { state, way } of seen.values())
  for (const d of [1, -1]) {
    const next = pull(state, d)
    if (!seen.has(pack(next))) seen.set(pack(next), { state: next, way: [...way, d] })
  }
const seas = [...seen.values()]
const ends = seas.filter(({ state }) => complete(state))
const moves = ends[0].way

test('One sea brings everybody home, and no tide ever strands a float for good', () => {
  assert.equal(seas.length, 412)
  assert.equal(voyages().size, 412)
  assert.equal(ends.length, 1)
  assert.equal(moves.length, 27)
  // Eleven strokes of the tide, each the other way from the one before.
  assert.equal(moves.filter((d, i) => d !== moves[i - 1]).length, 11)
  // Everything can still be put right from anywhere.
  const back = new Map(seas.map(({ state }) => [pack(state), []]))
  for (const { state } of seas)
    for (const d of [1, -1]) {
      const next = pack(pull(state, d))
      if (next !== pack(state)) back.get(next).push(pack(state))
    }
  const safe = new Set([pack(ends[0].state)])
  for (const key of safe) for (const from of back.get(key)) safe.add(from)
  assert.equal(safe.size, seas.length)
  // Going straight up and down again is no use, however often.
  for (let top = 1; top <= marks; top++) {
    let s = initial()
    for (let i = 0; i < 40; i++) for (const d of [1, -1]) for (let k = 0; k < top; k++) s = pull(s, d)
    assert.ok(!complete(s))
  }
})

test('Floats only cross open gates, never share a pool, and leave a sea at rest', () => {
  for (const { state } of seas) {
    assert.equal(new Set(state.floats).size, 3)
    for (const d of [1, -1]) {
      const next = pull(state, d)
      if (next === state) {
        assert.ok(complete(state) || state.tide === (d > 0 ? marks : 0))
        continue
      }
      const now = state.floats.slice()
      for (const { float, gate, from, to } of drift(state.floats, next.tide, d)) {
        assert.equal(now[float], from)
        assert.ok(open(gates[gate], next.tide))
        assert.deepEqual([gates[gate].sea, gates[gate].shore], d > 0 ? [from, to] : [to, from])
        assert.ok(!now.includes(to))
        now[float] = to
      }
      assert.deepEqual(now, next.floats)
      assert.deepEqual(drift(now, next.tide, d), [])
    }
  }
})

test('Seas survive a save, and broken or older saves do not', () => {
  for (const { state } of seas) {
    const key = pack(state)
    assert.deepEqual(unpack(key), state)
    assert.equal(valid(key), !!key)
    assert.equal(solved(key), false)
    assert.equal(solved(pack(state, true)), complete(state))
  }
  const some = pack(seas[5].state)
  for (const text of ['mt', 'mt0', 'mt9613', 'mt5000', 'mt0abc', 'mt!', some.slice(0, -1), some + '!'])
    assert.ok(!valid(text), text)
  assert.ok(!valid(some + '~'))
  // The strings of the old harp say nothing about the tide.
  assert.equal(upgrade('sd43256'), '')
  assert.equal(upgrade('sd43256~'), '')
  assert.equal(upgrade(some), some)
  const list = controls(some)
  assert.equal(new Set(list.map((c) => c.id)).size, list.length)
  assert.equal(new Set(list.map((c) => c.label)).size, list.length)
  assert.equal(list.filter((c) => / float\./.test(c.description)).length, 3)
})

test('Pools lie apart, gates lie between them, and every mark covers one more rim', () => {
  assert.equal(basins.length, places)
  for (let i = 0; i < places; i++) {
    assert.equal(shell(i), homes.includes(i))
    for (let j = 0; j < i; j++) {
      const a = basins[i],
        b = basins[j]
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > a.r + b.r + 0.1, 'pools ' + i + ' and ' + j)
    }
    // Water stays inside its own basin and channels.
    for (let k = 0; k < 360; k++) {
      const a = (k * Math.PI) / 180,
        d = reach(i, a)
      const x = basins[i].x + d * Math.cos(a),
        z = basins[i].z + d * Math.sin(a)
      basins.forEach((b, j) => {
        if (j !== i) assert.ok(Math.hypot(x - b.x, z - b.z) > b.r)
      })
    }
  }
  for (const c of channels) {
    const a = basins[c.sea],
      b = basins[c.shore]
    assert.ok(c.middle > a.r - 0.01 && c.length - c.middle > b.r - 0.01)
    assert.ok(trough < Math.min(a.r, b.r))
  }
  for (let rim = 0; rim < marks; rim++) {
    assert.ok(brim(rim) > height(rim) && brim(rim) < height(rim + 1))
    assert.ok(gates.some((g) => g.rim === rim) || rim === marks - 1)
  }
})

test('The buoy follows the tide and stays tethered during large pulls', async () => {
  await ready()
  const water = new WaveField()
  const { hull, p, cable, rock, tick } = harbour(water)
  const rest = site.buoy.at[1]
  try {
    const { mass, probes } = waterline()
    assert.ok(mass > 40 && mass < 290)
    assert.ok(Math.abs(hull.mass() - mass) < 1e-4)
    assert.ok(probes.every((q) => q.depth > 0 && q.area > 0))
    let highest = -10,
      lowest = 10
    for (let i = 0; i < 5200; i++) {
      // Calm at first, then a pull, then the whole tide up, down and halfway back.
      const goal = i < 1600 ? 0 : height(i < 2600 ? marks : i < 3800 ? 0 : 2)
      water.level += Math.max(-0.0034, Math.min(0.0034, goal - water.level))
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
      const y = position(hull).y - water.level
      if (i < 300) {
        highest = Math.max(highest, y)
        lowest = Math.min(lowest, y)
      }
      assert.ok(y > -0.6 && y < 0.7, 'height over the sea ' + y + ' at step ' + i)
      if (i === 2599 || i === 3799 || i === 5199) assert.ok(Math.abs(y - rest) < 0.09)
    }
    assert.ok(highest - lowest > 0.019)
  } finally {
    p.dispose()
  }
})

test('Floats, shells, moon, bellows, organ, study fittings, birds and buoy are clear', async () => {
  await withIsland(
    (root, scene) => {
      checkTrip(camera, scene.constrainCamera)
      const authored = (m) =>
        m.userData.authored ||
        ['Braided signal lights', 'Buds and stems', 'Rock garden', 'Tide marks'].includes(m.parent?.name)
      const of = (m, pattern) => {
        for (let n = m; n; n = n.parent) if (pattern.test(n.name)) return true
        return false
      }
      const moving =
        'Iris PipeKey Sharp Swell Bell Buoy Puffin Book DeskDrawer Vane Globe Float Fan0 Fan1 Fan2 Cradle'
      const checks = [
        clearance(
          root,
          moving.split(' ').filter((s) => !s.startsWith('Fan')),
          {
            include: (m) => authored(m) && !of(m, /^(Fan|Scallop)/),
          },
        ),
        // The hinge of a shell sits in its own dish and in the rim of the pool.
        clearance(root, ['Fan0', 'Fan1', 'Fan2', 'Float'], {
          include: (m) => authored(m) && !of(m, /^(Reef|Scallop)/),
        }),
      ]
      const check = () => checks.forEach((f) => f())
      const hit = (k) => scene.hit(k, new Vector3())
      let time = 0
      const run = (steps, extra = () => {}) => {
        for (let k = 0; k < steps; k++) {
          extra(k)
          scene.animate((time += 1 / 30), 1 / 30)
          if (k % 2) check()
        }
      }
      // Everything around the puzzle moves at once.
      for (let j = 0; j < 4; j++) {
        for (const k of 'book drawer wind globe puffin swell iris buoy bell lung'.split(' ')) hit(k)
        for (let n = 0; n < 15; n++) for (const id of ['ivory-', 'sharp-']) hit(id + n)
        run(48, (k) => {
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
        })
      }
      // Then the sea does everything it can, up to the last shell.
      for (const d of moves) {
        hit(d > 0 ? 'moon-up' : 'moon-down')
        run(42)
      }
      run(120)
    },
    false,
    () => {},
  )
})

const mast = (tide, viewport) =>
  screen(
    [site.moon.at[0], site.moon.low + site.moon.step * tide, site.moon.at[2] + 0.66],
    viewport,
    camera.opening,
    camera.views.tide,
  )
test('Silent touch play, moon dragging, phone rotation, reload, seal and replay', async (t) => {
  const a = await game(t, id)
  await a.visit()
  await a.inspect('tide')
  const mouse = a.page.mouse
  const at = (tide) => mast(tide, a.page.viewportSize())
  let sea = initial()
  // Tapping a pool only makes a ring on the water.
  const [x, z] = site.reef.pools[4]
  await a.tap(screen([x, basins[4].rest, z], a.page.viewportSize(), camera.opening, camera.views.tide))
  assert.equal(await a.state(), '')
  const drag = async (to) => {
    await mouse.move(...at(sea.tide))
    await mouse.down()
    await mouse.move(...at(to), { steps: 8 })
    await mouse.up()
    await a.frame()
    while (sea.tide !== to) sea = pull(sea, to > sea.tide ? 1 : -1)
    assert.equal(await a.state(), pack(sea))
  }
  await drag(3)
  await drag(1)
  await a.page.click('#reset')
  await a.frame()
  sea = initial()
  assert.equal(await a.state(), '')
  await a.inspect('tide')
  const sizes = {
    2: [375, 812],
    11: [844, 390],
    20: [1190, 761],
  }
  for (const [j, d] of moves.entries()) {
    if (sizes[j]) {
      await a.page.setViewportSize({ width: sizes[j][0], height: sizes[j][1] })
      await a.frame()
    }
    if (j === 6) {
      await a.reload()
      await a.inspect('tide')
      assert.equal(await a.state(), pack(sea))
    }
    await a.tap(at(sea.tide + 0.85 * d))
    sea = pull(sea, d)
    if (j !== moves.length - 1) assert.equal(await a.state(), pack(sea), 'move ' + j)
  }
  await a.win()
})
test('Moving tide, sightlines and physical features work by keyboard, reloading mid-coda', async (t) => {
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
    'Pool 5',
    'Rose shell',
  ])
    await a.press(label)
  assert.equal(await a.state(), '')
  // The sea may lag behind quick hands, but it never forgets a pull.
  for (const [i, d] of moves.entries()) {
    if (i % 8 === 7) await a.page.waitForTimeout(6500)
    await a.press(d > 0 ? 'Raise the moon' : 'Lower the moon')
  }
  assert.ok((await a.state()).endsWith('~'))
  await a.reload()
  await a.win()
})
test('Shell, tide, wave shaders and pools in Chromium', async (t) =>
  chromiumStart(t, id, ['Rose window', 'Pool 1', 'Amber shell', 'Puffins']))
