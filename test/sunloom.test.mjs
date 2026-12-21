import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { withIsland } from '../art/sunloom/assembly.mjs'
import { clearance } from './solids.mjs'
import { game, screen, chromiumStart, useCamera, checkTrip } from './isles.mjs'
import * as camera from '../src/levels/sunloom/tour.ts'
import {
  cloth,
  brocade,
  legX,
  pack,
  unpack,
  solved,
  valid,
  initial,
  toggle,
  matches,
  tieUp,
  throwShuttle,
  unpick,
} from '../src/levels/sunloom/rules.ts'
import { pose } from '../src/levels/sunloom/sewing.ts'
import layout from '../src/levels/sunloom/layout.json' with { type: 'json' }
const id = 'sunloom'
const { mill: m } = layout
const candidates = Array.from({ length: 1 << tieUp.length }, (_, i) => i)
const options = brocade.map((row) => candidates.filter((v) => cloth(v) === row))
function changes(s, row) {
  const difference = s.treadles ^ options[row][0]
  return tieUp.flatMap((_, i) => (difference & (1 << i) ? [i] : []))
}

test('The full pattern has a unique construction and every pass can be undone', () => {
  assert.ok(options.every((v) => v.length === 1))
  let s = initial()
  assert.equal(pack(s), '')
  let steps = 0
  for (let i = 0; i < m.rows; i++) {
    for (const k of changes(s, i)) {
      s = toggle(s, k)
      steps++
      assert.deepEqual(unpack(pack(s)), s)
    }
    assert.deepEqual(unpick(throwShuttle(s)), s)
    s = throwShuttle(s)
    assert.ok(valid(pack(s)))
    assert.deepEqual(unpack(pack(s)), s)
    assert.ok(!solved(pack(s)))
    assert.equal(matches(s), i === m.rows - 1)
  }
  assert.ok(steps > 12)
  assert.ok(solved(pack(s, true)))
  assert.equal(throwShuttle(s), s)
  assert.equal(toggle(s, 0), s)
  for (const value of [
    'sl',
    'sl0',
    'sl=',
    'sl0101!',
    'sl0111111',
    'sl00000000',
    pack(s).slice(0, -1),
    pack(s) + '!',
  ])
    assert.ok(!valid(value))
})
test('The eccentric drives a rigid link through a full turn', () => {
  const d = layout.machine
  for (let i = 0; i <= 360; i++) {
    const { pinZ, y, needle, tilt } = pose((i * Math.PI) / 180)
    assert.ok(Math.abs(Math.hypot(pinZ, y - d.wheel[1]) - d.eccentric) < 1e-9)
    assert.ok(Math.abs(Math.cos(tilt) * d.rod + needle - y) < 1e-9)
    assert.ok(Math.abs(Math.sin(tilt) * d.rod + d.guide[2] - pinZ) < 1e-9)
  }
})
test('Free travel on the sewing table, in the shop, at the mill and on the quay', async () => {
  await withIsland(
    (root, scene) => {
      checkTrip(camera, scene.constrainCamera)
      const check = clearance(
        root,
        'Flywheel Pinion Rod Needle Bobbin Lever WeftCrank Shuttle CatBody KitBody Bell Cotton SewDrawer Dress Scissor0 Scissor1 Faucet'.split(
          ' ',
        ),
        { include: (m) => m.userData.authored || m.name === 'Brocade' },
      )
      for (let j = 0; j < 4; j++) {
        for (const k of ['wheel', 'faucet', 'bell', 'drawer', 'dress', 'scissors', 'ball', 'cat'])
          scene.hit(k, new Vector3())
        for (let i = 0; i < 6; i++) scene.hit('finger-' + i, new Vector3())
        for (let k = 0; k < 60; k++) {
          if (k === 22) scene.hit(j === 3 ? 'unpick' : 'shuttle', new Vector3())
          if (k === 6)
            scene.drag(
              {
                key: 'flag',
                point: new Vector3(-3.5, 0.672, 2.84),
                target: new Vector3(-3.5 + j * 0.46, 1.266, 3.641),
              },
              14,
              -9,
            )
          if (k === 19) scene.release()
          scene.animate((k + 60 * j) / 30, 1 / 30)
          check()
        }
      }
    },
    false,
    () => {},
  )
})
test('A muted touch playthrough with a mistake, resuming and rotating a phone', async (t) => {
  const a = await game(t, id)
  await a.visit()
  await a.inspect('weave')
  const tap = (x, y, z) =>
    a.tap(
      screen(
        [m.at[0] - x, m.at[1] + y, m.at[2] - z],
        a.page.viewportSize(),
        camera.opening,
        camera.views.weave,
      ),
    )
  const pass = (i) => tap((i % 2 ? 1 : -1) * m.shuttleX, m.shuttleY, m.z + 0.137)
  let s = initial()
  await pass(0)
  assert.equal(await a.state(), pack(throwShuttle(s)))
  await tap(3.997, 0.611, 0.708)
  assert.equal(await a.state(), '')
  for (let i = 0; i < m.rows; i++) {
    if (i === 1 || i === 3 || i === 5) {
      await a.page.setViewportSize(
        i === 1
          ? { width: 375, height: 812 }
          : i === 3
            ? { width: 844, height: 390 }
            : { width: 1260, height: 812 },
      )
      await a.frame()
    }
    if (i === 2) {
      await a.reload()
      await a.inspect('weave')
      assert.equal(await a.state(), pack(s))
    }
    for (const k of changes(s, i)) {
      await tap(legX(k), m.leversY, m.controlZ + 0.095)
      s = toggle(s, k)
      assert.equal(await a.state(), pack(s))
    }
    await pass(i)
    s = throwShuttle(s)
    if (i + 1 < m.rows) assert.equal(await a.state(), pack(s))
  }
  await a.win()
})
test('The coda survives a reload after keyboard play with motion and sound', async (t) => {
  const a = await useCamera(t, id, camera.views, 'sunloom')
  for (const key of [
    'Harbour cats',
    'Ball of wool',
    'Brass tap',
    'Town bell',
    'Sewing treadle',
    'Sewing drawer',
    'Dress form',
    'Tailor scissors',
    'Handwheel',
    'Sea birds',
  ])
    await a.press(key)
  assert.equal(await a.state(), '')
  let s = initial()
  for (let i = 0; i < m.rows; i++) {
    for (const k of changes(s, i)) {
      await a.press('Wooden treadle ' + (k + 1))
      s = toggle(s, k)
      assert.equal(await a.state(), pack(s))
    }
    await a.press('Shuttle')
    s = throwShuttle(s)
    assert.equal(await a.state(), pack(s))
    if (i < m.rows - 1) await a.page.waitForTimeout(1300)
  }
  await a.reload()
  await a.win()
})
test('Sunloom shutters and fountain shaders in Chromium', async (t) =>
  chromiumStart(t, id, ['Fitting room', 'Brass tap', 'Lanterns', 'Dress form']))
