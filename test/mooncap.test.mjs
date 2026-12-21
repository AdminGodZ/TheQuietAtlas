import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { withIsland } from '../art/mooncap-hollow/assembly.mjs'
import { clearance } from './solids.mjs'
import { game, screen, chromiumStart, useCamera, checkTrip } from './isles.mjs'
import * as camera from '../src/levels/mooncap-hollow/tour.ts'
import {
  center,
  nodes,
  initial,
  rotate,
  adjust,
  rotatable,
  neighbours,
  valid,
  solved,
  pack,
  unpack,
  trace,
} from '../src/levels/mooncap-hollow/rules.ts'
import site from '../src/levels/mooncap-hollow/layout.json' with { type: 'json' }
const id = 'mooncap-hollow'
// Eliminate incompatible socket orientations, then branch on the
// smallest unresolved domain. No hand-written winning route.
function search() {
  const complete = []
  const visit = (sets) => {
    let changed = true
    while (changed) {
      changed = false
      for (let i = 0; i < nodes.length; i++) {
        const a = sets[i]
        const possible = a.filter((value) =>
          neighbours[i].every((other, d) => {
            const bit = !!(value & (1 << d))
            return other < 0 ? !bit : sets[other].some((v) => bit === !!(v & (1 << ((d + 3) % 6))))
          }),
        )
        if (!possible.length) return
        if (possible.length !== a.length) {
          changed = true
          sets[i] = possible
        }
      }
    }
    const count = Math.min(...sets.filter((a) => a.length > 1).map((a) => a.length))
    if (!Number.isFinite(count)) {
      complete.push(sets.map((a) => a[0]))
      return
    }
    const i = sets.findIndex((a) => a.length === count)
    for (const value of sets[i]) visit(sets.with(i, [value]))
  }
  visit(
    nodes.map((n, i) => [
      ...new Set(Array.from({ length: rotatable(i) ? 6 : 1 }, (_, d) => rotate(n.ports, d))),
    ]),
  )
  return complete
}
const layouts = search(),
  feasible = layouts.filter((v) => trace(v).complete)
const moves = feasible[0].flatMap((m, i) =>
  Array([0, 1, 2, 3, 4, 5].find((k) => rotate(nodes[i].ports, -k) === m)).fill(i),
)

test('Every bed is reversible, with one fully supplied arrangement and canonical saves', () => {
  assert.equal(feasible.length, 1)
  assert.ok(layouts.length > 1)
  assert.ok(moves.length >= 12)
  let state = initial()
  assert.equal(pack(state), '')
  for (const i of moves) {
    assert.deepEqual(adjust(adjust(state, i, -1), i, 1), state)
    state = adjust(state, i, -1)
    const id = pack(state)
    assert.ok(valid(id))
    assert.deepEqual(unpack(id), state)
    assert.equal(solved(id), false)
    assert.equal(solved(pack(state, true)), trace(state).complete)
  }
  assert.ok(trace(state).complete)
  for (const s of [
    'mh',
    'mh0',
    'mh' + '0'.repeat(nodes.length),
    pack(state).slice(0, -1),
    pack(state) + '!',
    '!',
  ])
    assert.ok(!valid(s))
})

test('Nursery mechanisms, animals, ferry and animated fixtures are clear during aggressive inputs', async () => {
  await withIsland(
    (root, scene) => {
      checkTrip(camera, scene.constrainCamera)
      const check = clearance(
        root,
        ['Mouse', 'Ferry', 'Bell', 'LeafPage', 'Drawer', 'Globe', 'Root', 'Raft'],
        { include: (m) => m.userData.authored },
      )
      for (let j = 0; j < 5; j++) {
        for (const k of ['bell', 'mouse', 'drawer', 'book', 'globe', 'basket'])
          scene.hit(k, new Vector3())
        for (let i = 0; i < nodes.length; i++) scene.hit('bed-' + i, new Vector3())
        for (let i = 0; i < 52; i++) {
          if (i === 7)
            scene.drag(
              {
                key: 'basket',
                point: root
                  .getObjectByName('Ferry')
                  .position.clone()
                  .add(new Vector3(1, 0.209, 0.392)),
                target: new Vector3(j % 2 ? -49 : 100, 0, j % 3 === 0 ? 72 : -32),
              },
              10,
              13,
            )
          if (i === 39) scene.release()
          scene.animate((i + j * 52) / 30, 1 / 30)
          check()
        }
      }
    },
    false,
    () => {},
  )
})
test('A full muted playthrough by touch, including a reload and rotating a phone', async (t) => {
  const a = await game(t, id)
  await a.visit()
  await a.inspect('nursery')
  let s = initial()
  for (const [k, i] of moves.entries()) {
    if (k === 3 || k === 13 || k === 23) {
      await a.page.setViewportSize(
        k === 3
          ? { width: 375, height: 812 }
          : k === 13
            ? { width: 844, height: 390 }
            : { width: 1260, height: 812 },
      )
      await a.frame()
    }
    if (k === 11) {
      await a.reload()
      await a.inspect('nursery')
      assert.equal(await a.state(), pack(s))
    }
    const [x, y] = center(i)
    const p = site.field.at
    await a.tap(
      screen(
        [p[0] - x, p[1] + y, p[2] - 0.342],
        a.page.viewportSize(),
        camera.opening,
        camera.views.nursery,
      ),
    )
    s = adjust(s, i, -1)
    if (k < moves.length - 1) assert.equal(await a.state(), pack(s))
  }
  await a.win()
})
test('The coda survives a reload, sound, both camera moves and keyboard exploration', async (t) => {
  const a = await useCamera(t, id, camera.views, 'mooncap')
  for (const label of [
    'Acorn boat',
    'Field mice',
    'Luna moth',
    'Medicine drawer',
    'Leaf press',
    'Glass cloche',
    'Apothecary bottles',
    'Mushroom bell',
  ])
    await a.press(label)
  assert.equal(await a.state(), '')
  for (const i of moves) await a.press('Rosette ' + (i + 1))
  assert.ok((await a.state()).endsWith('~'))
  await a.reload()
  await a.win()
})
test('Mooncap shaders and cutaway in Chromium', async (t) =>
  chromiumStart(t, id, ['Field mice', 'Round door', 'Medicine drawer']))
