import assert from 'node:assert/strict'
import test from 'node:test'
import { InstancedMesh, Matrix4, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { withIsland } from '../art/whistling-cliffs/assembly.mjs'
import { board, checkTrip, chromiumStart, game, screen, useCamera } from './isles.mjs'
import * as camera from '../src/levels/whistling-cliffs/tour.ts'
import { beats, duration, homeward } from '../src/levels/whistling-cliffs/phrase.ts'
import {
  after,
  breath,
  calls,
  complete,
  controls,
  goatNames,
  home,
  pack,
  solved,
  start,
  valid,
  whistle,
} from '../src/levels/whistling-cliffs/rules.ts'
import site from '../src/levels/whistling-cliffs/layout.json' with { type: 'json' }

const id = 'whistling-cliffs'
const stone = (i) => 'Whistle stone ' + (i + 1)
// Look for a breath that brings them all home. No handwritten route.
let found
function search() {
  if (found) return found
  let list = ['']
  for (let n = 0; n < breath; n++) {
    const next = []
    for (const s of list)
      for (let i = 0; i < calls.length; i++) {
        const t = whistle(s, i)
        if (t === s) continue
        if (complete(t)) return (found = t)
        next.push(t)
      }
    list = next
  }
  throw Error('Nobody comes home')
}
const presses = () => Array.from(search(), (c) => calls.indexOf(c))
// The same breaths every time, none of them the right one.
function* wrong(count, seed = 5) {
  const random = (n) => ((seed = (seed * 48271) % 2147483647) >> 8) % n
  for (let k = 0; k < count; k++) {
    let s = ''
    for (let i = 0; i < breath; i++) {
      const t = whistle(s, random(calls.length))
      if (!complete(t)) s = t
    }
    yield s
  }
}

test('Every call is acted out on the cliff the way the rules have it', async () => {
  let saved = ''
  await withIsland(
    (root, scene) => {
      const herd = goatNames.map((_, i) => root.getObjectByName('Goat' + i))
      const ledge = site.shelves.map((p) => new Vector3(...p))
      let time = 0,
        shared = 0
      const at = () => herd.map((g) => g.position.clone())
      const run = (seconds, look = () => {}) => {
        for (let i = 0; i < seconds * 30; i++) {
          scene.animate((time += 1 / 30), 1 / 30)
          look()
        }
      }
      const stands = (h, note) =>
        at().forEach((p, i) => assert.ok(p.distanceTo(ledge[h.at[i]]) < 0.02, note + ' ' + goatNames[i]))
      run(0.2)
      stands({ at: start }, 'at the start')
      for (const phrase of wrong(7)) {
        let s = ''
        for (const c of phrase) {
          const before = at(),
            from = after(s)
          const next = s + c
          const [beat] = beats(s, next)
          const moved = herd.map(() => 0),
            left = herd.map(() => Infinity),
            landed = herd.map(() => 0)
          scene.hit('stone-' + calls.indexOf(c), new Vector3())
          assert.equal(saved, pack(next), 'saved at once')
          const from_ = time,
            where = at()
          run(duration(s, next) + 0.1, () => {
            const now = at()
            now.forEach((p, i) => {
              const d = p.distanceTo(before[i])
              moved[i] = Math.max(moved[i], d)
              if (d > 0.12) left[i] = Math.min(left[i], time - from_)
              // The last moment at which it was not yet where it is now.
              if (p.distanceTo(where[i]) > 0.05) landed[i] = time - from_
              where[i].copy(p)
              // Nobody jumps through anybody.
              for (let j = 0; j < i; j++) assert.ok(p.distanceTo(now[j]) > 0.8, s + '>' + c)
            })
          })
          s = next
          stands(after(s), 'after a call')
          if (c === 'e') continue
          // Whoever is meant and cannot obey still tries. All the others stay.
          const act = new Map(beat.steps.map((step) => [step.goat, 'balks' in step]))
          herd.forEach((_, i) => {
            if (!act.has(i)) assert.ok(moved[i] < 0.02, 'one that is not meant stays')
            else assert.ok(act.get(i) ? moved[i] > 0.25 && moved[i] < 1 : moved[i] > 2)
          })
          // Two or three that answer one stone go one after the other, the one who listens first.
          if (beat.steps.length) assert.equal(beat.steps[0].goat, from.who)
          beat.steps.forEach((step, k) => {
            const last = beat.steps[k - 1]
            if (!last) return
            shared++
            assert.ok(left[step.goat] > landed[last.goat] + 0.1, 'a clean gap between two of them')
          })
        }
        const way = homeward(after(s).at)
        way.forEach(({ path }, i) => assert.equal(path.at(-1), start[i]))
        scene.hit('breath', new Vector3())
        run(duration(s, '') + 0.1)
        stands({ at: start }, 'after a new breath')
      }
      assert.ok(shared > 2, 'shared calls were among them')
      // Calls may come much faster than goats can jump.
      const [quick] = wrong(1, 11)
      for (const c of quick) scene.hit('stone-' + calls.indexOf(c), new Vector3())
      assert.equal(saved, pack(quick))
      run(16)
      stands(after(quick), 'after a hurry')
    },
    false,
    (text) => (saved = text),
  )
})

test('A call that waits is still in the air when the island is opened again', async () => {
  const waits = [...wrong(60)].flatMap((s) => Array.from(s, (_, i) => s.slice(0, i + 1)))
  const held = waits.filter((s) => after(s).back || after(s).all)
  assert.ok(held.length > 5)
  for (const s of [...held.slice(0, 6), ''])
    for (const still of [true, false])
      await withIsland(
        (root, scene) => {
          scene.open(pack(s))
          scene.animate(0.1, 0.1)
          const { back, all } = after(s)
          const turning = []
          root.traverseVisible((n) => /^Held\d$/.test(n.name) && turning.push(Number(n.name[4])))
          assert.deepEqual(turning, [back && 3, all && 4].filter(Boolean))
          const heard = controls(pack(s)).find((c) => c.id === 'stone-0').description
          assert.equal(heard.includes('stone 4'), back)
          assert.equal(heard.includes('stone 5'), all)
        },
        still,
        () => {},
      )
})

test('Cameras stay clear of the rock, the trees and the hut, and every control has its place', async () => {
  await withIsland((root, scene) => {
    checkTrip(camera, scene.constrainCamera)
    // Every control is something that can be seen and touched.
    const keys = new Set()
    root.traverse((n) => keys.add(n.userData.action))
    for (const { id: key } of controls('')) assert.ok(keys.has(key), key)
    const solid = []
    root.updateMatrixWorld(true)
    root.traverse((m) => {
      if (!m.isMesh || !m.visible || m.isSkinnedMesh) return
      let name = ''
      for (let n = m; n; n = n.parent) if (n.name && !/Surface|mesh_/.test(n.name)) name ||= n.name
      if (!/^(Cliff|Stone\d|Stack\d|Hut|Thatch|Ladder|Boat|Sail|Snag|Dragon.*|Gardens)$/.test(name)) return
      const bvh = new MeshBVH(m.geometry, { indirect: true })
      const count = m instanceof InstancedMesh ? m.count : 1
      for (let i = 0; i < count; i++) {
        const place = new Matrix4()
        if (m instanceof InstancedMesh) m.getMatrixAt(i, place)
        place.premultiply(m.matrixWorld)
        solid.push({ name, bvh, back: place.clone().invert(), size: place.getMaxScaleOnAxis() })
      }
    })
    assert.ok(solid.length > 20)
    const { opening, views, tour, orbit } = camera
    const eye = new Vector3(),
      local = new Vector3()
    for (const aspect of [0.461, 1.6, 2.16]) {
      const clear = (view, label) => {
        const reach =
          (opening.distance * Math.max(view.height, view.width / aspect)) /
          Math.max(opening.height, opening.width / aspect)
        eye.setFromSphericalCoords(reach, Math.PI / 2 - view.pitch, view.yaw).add(new Vector3(...view.target))
        for (const { name, bvh, back, size } of solid) {
          local.copy(eye).applyMatrix4(back)
          const near = bvh.closestPointToPoint(local, {}, 0, 0.5 / size)
          assert.ok(!near || near.distance * size > 0.45, `${label} comes too close to ${name}, ${aspect}`)
        }
      }
      for (const [key, view] of Object.entries(views)) clear(view, key)
      for (let k = 0; k < 384; k += 2) clear(tour(0.1 * k), 'tour at ' + (0.1 * k).toFixed(1))
      for (let k = 0; k < 120; k += 2) clear(orbit(0.1 * k), 'orbit at ' + (0.1 * k).toFixed(1))
    }
  })
})

const middle = (i) => {
  const [x, y, z] = site.stones[i].at
  return [x, y + [1.3, 1.7, 0.8, 1.1, 1.05, 1.0][i], z]
}
const branch = [-6.2, 1.25, 8.4]
test('Stones and goats are large enough on a phone, however it is held', () => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 844, height: 390 },
    { width: 1232, height: 792 },
  ]) {
    const spec = board(camera.opening, viewport)
    const on = (p) => screen(p, viewport, camera.opening, spec)
    const spots = [...site.stones.map((_, i) => on(middle(i))), on(branch)]
    for (const [i, a] of spots.entries()) {
      assert.ok(a[0] > 14 && a[0] < viewport.width - 14 && a[1] > 14 && a[1] < viewport.height - 14)
      for (const b of spots.slice(0, i)) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) >= 34)
    }
    site.shelves.forEach(([x, y, z]) => {
      const foot = on([x, y, z]),
        top = on([x, y + 1.47, z])
      assert.ok(foot[0] > 10 && foot[0] < viewport.width - 10 && top[1] > 0)
      assert.ok(foot[1] - top[1] >= 28, `a goat is ${(foot[1] - top[1]).toFixed()} high`)
    })
  }
})

test('A full playthrough by touch, with a new breath, a reload and a turned phone', async (t) => {
  const a = await game(t, id, { viewport: { width: 390, height: 844 } })
  await a.visit()
  const tap = async (p) => {
    const viewport = a.page.viewportSize()
    await a.tap(screen(p, viewport, camera.opening, board(camera.opening, viewport)))
  }
  // Each of the six by itself first, so that no finger lands on a neighbour.
  for (const i of [0, 1, 2, 3, 4, 5]) {
    await tap(middle(i))
    assert.equal(await a.state(), i === 5 ? pack('nusrae') : pack('nusrae'.slice(0, i + 1)))
  }
  await tap(branch)
  assert.equal(await a.state(), '')
  let s = ''
  for (const [k, i] of presses().entries()) {
    if (k === 2) {
      await a.page.setViewportSize({ width: 844, height: 390 })
      await a.frame()
    }
    if (k === 4) {
      await a.reload()
      assert.equal(await a.state(), pack(s))
    }
    if (k === 5) {
      await a.page.setViewportSize({ width: 1232, height: 792 })
      await a.frame()
    }
    await tap(middle(i))
    s = whistle(s, i)
    if (!complete(s)) assert.equal(await a.state(), pack(s))
  }
  await a.win()
})

test('Sound, both camera moves, a hasty keyboard and a finale that survives a reload', async (t) => {
  const a = await useCamera(t, id, camera.views, 'cliffs')
  // Goats and salt answer, but they are no move.
  for (const label of [...goatNames, 'Salt lick of the white goat']) await a.press(label)
  assert.equal(await a.state(), '')
  await a.press(stone(1))
  await a.press('Take a new breath')
  let s = ''
  for (const i of presses()) {
    await a.press(stone(i))
    s = whistle(s, i)
  }
  const text = await a.state()
  assert.ok(valid(text) && !solved(text))
  assert.equal(text, pack(s))
  await a.page.waitForTimeout(900)
  await a.reload()
  await a.win()
})

test('Whistling Cliffs shaders in Chromium', async (t) =>
  chromiumStart(t, id, [...goatNames, 'Salt lick of the black goat']))
