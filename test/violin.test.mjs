import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Raycaster, Vector3 } from 'three'
import { board, game, screen, chromiumStart, useCamera, checkTrip } from './isles.mjs'
import { withIsland } from '../art/silent-violin/assembly.mjs'
import { clearance } from './solids.mjs'
import {
  complete,
  controls,
  footing,
  initial,
  lineAt,
  meets,
  note,
  notes,
  pack,
  part,
  places,
  reach,
  solved,
  start,
  step,
  things,
  tune,
  underfoot,
  unpack,
  valid,
  walk,
} from '../src/levels/silent-violin/rules.ts'
import { abroad } from '../src/levels/silent-violin/frame.ts'
import * as camera from '../src/levels/silent-violin/tour.ts'
import { duration, figures, last, music, shots } from '../src/levels/silent-violin/melody.ts'

const id = 'silent-violin'
// The shortest way through, every step as the control that takes it.
const plan = (() => {
  const from = initial(),
    seen = new Map([[pack(from), undefined]])
  let front = [from]
  for (;;) {
    const next = []
    for (const s of front)
      for (const [key, to] of [
        ...reach(s.at).map((i) => ['sand-' + i, walk(s, i)]),
        ['peg-up', tune(s, 1)],
        ['peg-down', tune(s, -1)],
      ]) {
        if (to === s || seen.has(pack(to))) continue
        seen.set(pack(to), { before: s, key, to })
        if (complete(to)) {
          const steps = []
          for (let k = pack(to); seen.get(k); k = pack(seen.get(k).before)) steps.unshift(seen.get(k))
          return steps
        }
        next.push(to)
      }
    assert.ok(next.length, 'The violin can be mended')
    front = next
  }
})()
const label = (s, key) => controls(pack(s)).find((c) => c.id === key).label

test('Every control has its own name, and a note only changes where both lines run', () => {
  assert.ok(plan.length > 50)
  // The parts lie on different lines, so no two of them can share a name either.
  for (const [at] of places.entries())
    for (const got of [0, 7]) {
      const text = pack({ at, got })
      if (!valid(text)) continue
      const names = controls(text).map((c) => c.label)
      assert.equal(new Set(names).size, names.length, text + ' ' + names.join(', '))
    }
  for (const { before, key, to } of plan) {
    const names = controls(pack(before)).map((c) => c.label)
    assert.ok(names.includes(label(before, key)))
    if (key.startsWith('peg')) assert.ok(lineAt(note(to), places[to.at].x, places[to.at].z))
  }
  for (const [i, p] of places.entries()) {
    const s = { at: i, got: 0 }
    for (const way of [1, -1]) {
      const at = footing(s, way)
      // The crab only ever shuffles aside along the line it stands on.
      if (at >= 0) assert.ok(reach(i).includes(at) && meets(at) === p.note + way)
      else assert.equal(tune(s, way), s)
    }
  }
})

test('A save keeps the crab and what it carries, and anything else is refused', () => {
  assert.equal(pack(initial()), '')
  for (const { to } of plan) {
    const text = pack(to, complete(to))
    assert.ok(valid(text), text)
    assert.deepEqual(unpack(text), to)
    assert.equal(solved(text), complete(to))
  }
  const { before } = plan.at(-1)
  assert.equal(walk(plan.at(-1).to, before.at), plan.at(-1).to)
  for (const text of ['', 'sv', 'sv8a0', 'sv0zz', 'sv0', pack(before) + '~', pack(before) + '0'])
    assert.ok(!valid(text), text)
})

test('The ending has a figure for every note, and the camera moves between the beats', () => {
  assert.deepEqual(
    figures.map((f) => f.note).toSorted((a, b) => a - b),
    Array.from({ length: notes }, (_, i) => i),
  )
  assert.equal(figures.at(-1).at, last)
  assert.deepEqual(
    shots,
    shots.toSorted((a, b) => a - b),
  )
  for (const [, pitch, at, long] of music) {
    assert.ok(pitch >= 55 && at >= 0 && long > 0)
    assert.ok(at < duration)
  }
})

test('The sand on the belly lies where the rules say, and the crab keeps to it', async () => {
  let saved = '',
    done = false
  await withIsland(
    (root, scene, plate) => {
      checkTrip(camera, scene.constrainCamera)
      for (const p of places) {
        // Deep on its own line, and nothing where the wood swings most.
        let most = 0,
          least = 1
        for (let dz = -4; dz <= 4; dz++)
          for (let dx = -4; dx <= 4; dx++) {
            const at = [p.note, p.x + dx * step, p.z + dz * step]
            most = Math.max(most, plate.drift(...at))
            least = Math.min(least, Math.abs(plate.swinging(...at)))
          }
        assert.ok(most > 0.04, `a ridge at ${p.x} ${p.z} on note ${p.note}, ${most}`)
        assert.ok(least < 0.04, `the wood swings at ${p.x} ${p.z}, ${least}`)
        // What is a crossing also looks like one, from both notes.
        const near = [-2, -1, 0, 1, 2].flatMap((a) => [-2, -1, 0, 1, 2].map((b) => [a * step, b * step]))
        const seen = Math.max(...near.map(([dx, dz]) => plate.drift(p.note, p.x + dx, p.z + dz)))
        if (p.to !== undefined) assert.ok(seen > 0.03, `no sand at ${p.x} ${p.z} on note ${p.note}, ${seen}`)
      }
      // A part only touches the sand of lines on which it can be taken along.
      root.updateMatrixWorld(true)
      for (const [k, name] of [
        [0, 'Bridge'],
        [1, 'Soundpost'],
        [2, 'Rosin'],
        [2, 'Velvet'],
      ]) {
        const under = []
        root.traverseVisible((o) => {
          if (o.name !== name) return
          o.traverse((m) => {
            for (let i = 0; i < (m.geometry?.attributes.position.count ?? 0); i++)
              under.push(
                root
                  .getObjectByName('Violin')
                  .worldToLocal(m.getVertexPosition(i, new Vector3()).applyMatrix4(m.matrixWorld)),
              )
          })
        })
        assert.ok(under.length > 50, name)
        const { x, z } = places[things[k]]
        for (let n = 0; n < notes; n++) {
          const high = Math.max(...under.map((v) => plate.drift(n, v.x, v.z)))
          const mine = places.some((p, i) => part(i) === k && p.note === n)
          assert.equal(mine, !!lineAt(n, x, z), `${name} on note ${n}`)
          assert.ok(mine ? high > 0.03 : high < 0.03, `${name} on note ${n}, ${high}`)
        }
      }
      // On a phone held upright every place lies on the screen, clear of the buttons.
      for (const [w, h] of [
        [390, 844],
        [360, 640],
        [320, 568],
      ]) {
        Object.assign(globalThis, { innerWidth: w, innerHeight: h })
        for (const { x, z } of places) {
          const at = abroad(x, plate.floor(x, z), z)
          const [a, b] = screen(
            at,
            { width: w, height: h },
            camera.opening,
            board(camera.opening, { width: w, height: h }),
          )
          assert.ok(a > 14 && a < w - 14 && b > 62 && b < h - 62, `${x} ${z} is at ${a} ${b} of ${w} ${h}`)
        }
      }
      delete globalThis.innerWidth
      const bare = Array.from({ length: notes }, () => [0, 0])
      for (let n = 0; n < notes; n++)
        for (let z = -9; z <= 9; z += 0.3)
          for (let x = -3; x <= 3; x += 0.3)
            if (Math.abs(plate.swinging(n, x, z)) > 0.45) {
              bare[n][0]++
              if (plate.drift(n, x, z) > 0.02) bare[n][1]++
            }
      for (const [free, sandy] of bare) assert.ok(free > 60 && sandy / free < 0.01, `${sandy} of ${free}`)

      const crab = root.getObjectByName('Fiddler crab')
      // The bridge exists where it lies, on the crab and in the ending. One is seen.
      const bridge = () => {
        let at
        root.traverseVisible((o) => {
          if (o.name === 'Bridge') at = o.getWorldPosition(new Vector3())
        })
        return at
      }
      const lay = bridge()
      let time = 0
      const run = (seconds, each = () => {}) => {
        for (let i = 0; i < seconds * 30; i++) {
          scene.animate((time += 1 / 30), 1 / 30)
          each()
        }
      }
      const beside = (n, reachable) => {
        const { x, z } = crab.position
        assert.ok(plate.room(x, z) > 0.25, `the crab hangs over an edge at ${x} ${z}`)
        for (let dz = -reachable; dz <= reachable; dz++)
          for (let dx = -reachable; dx <= reachable; dx++) if (lineAt(n, x + dx * step, z + dz * step)) return
        assert.fail(`no sand under the crab at ${x} ${z} on note ${n}`)
      }
      const hit = (key) => scene.hit(key, new Vector3())
      // Pulling where the lines do not cross changes nothing.
      hit('peg-up')
      run(2.4)
      hit('listen-up')
      run(4)
      assert.equal(saved, '')
      for (const { before, key, to } of plan) {
        hit(key)
        assert.equal(saved, pack(to))
        if (complete(to)) break
        const n = note(before)
        run(key.startsWith('sand') ? 2.5 : 2, () => key.startsWith('sand') && beside(n, 3))
        beside(note(to), 3)
      }
      // The ending: the bridge stands, the strings run over it, and afterwards a
      // new game finds everything where it lay.
      let whole = true
      run(duration + 1, () => {
        const { x, y, z } = bridge()
        whole &&= Number.isFinite(x + y + z) && plate.room(crab.position.x, crab.position.z) > 0.25
      })
      assert.ok(whole)
      assert.equal(saved, pack(plan.at(-1).to, true))
      assert.ok(done)
      const violin = root.getObjectByName('Violin')
      const stands = violin.worldToLocal(bridge())
      assert.ok(Math.hypot(stands.x, stands.z) < 0.01 && stands.y > plate.floor(0, 0) - 0.1)
      scene.open('')
      scene.animate(0, 0)
      root.updateMatrixWorld(true)
      assert.ok(bridge().distanceTo(lay) < 1e-6)
    },
    false,
    (state, finished) => {
      saved = state
      done = finished
    },
  )
})

test('No camera path leads through the violin', async () => {
  await withIsland((root) => {
    const eyes = []
    for (const aspect of [0.46, 1, 1.6, 2.16])
      for (const path of [camera.tour, camera.orbit])
        for (let t = 0; t < (path === camera.tour ? 38.4 : 12); t += 0.2) {
          const { yaw, pitch, width, height, target } = path(t)
          const { opening } = camera
          const far =
            (opening.distance * Math.max(height, width / aspect)) /
            Math.max(opening.height, opening.width / aspect)
          const to = new Vector3(...target)
          eyes.push([
            aspect,
            t,
            to,
            new Vector3().setFromSphericalCoords(far, Math.PI / 2 - pitch, yaw).add(to),
          ])
        }
    const solid = []
    root.traverse((o) => {
      if (o.isMesh && !o.isInstancedMesh && !o.material.isShaderMaterial && o.material.visible) solid.push(o)
    })
    const ray = new Raycaster()
    for (const [i, [aspect, t, , eye]] of eyes.entries()) {
      // Something solid within a hand's breadth on any side.
      for (const way of [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1],
      ]) {
        ray.set(eye, new Vector3(...way))
        ray.far = 0.35
        const [near] = ray.intersectObjects(solid, false)
        assert.ok(!near, `${near?.object.name} is in the way at ${t.toFixed(1)} s, shape ${aspect}`)
      }
      const before = eyes[i - 1]
      if (!before || before[0] !== aspect || t === 0) continue
      ray.set(before[3], eye.clone().sub(before[3]).normalize())
      ray.far = eye.distanceTo(before[3])
      const [through] = ray.intersectObjects(solid, false)
      assert.ok(!through, `${through?.object.name} is crossed at ${t.toFixed(1)} s, shape ${aspect}`)
    }
  })
})

test('The feather boat sails its round without touching anything', async () => {
  await withIsland(
    (root, scene) => {
      const check = clearance(root, ['Boat'], { include: (m) => m.userData.authored })
      const boat = root.getObjectByName('Boat')
      const home = boat.getWorldPosition(new Vector3())
      let farthest = 0
      scene.hit('boat', new Vector3())
      for (let i = 0; i < 230; i++) {
        scene.animate(i / 30, 1 / 30)
        check()
        farthest = Math.max(farthest, boat.getWorldPosition(new Vector3()).distanceTo(home))
      }
      assert.ok(farthest > 1.5)
      assert.ok(boat.getWorldPosition(new Vector3()).distanceTo(home) < 0.05)
    },
    false,
    () => {},
  )
})

// Where everything is that a finger can go to, taken from the live scene after
// every step of the solution.
async function chart() {
  const spots = []
  await withIsland(
    (root, scene) => {
      const at = (key) => {
        let found
        root.traverse((o) => {
          if (!found && o.userData.action === key) found = o
        })
        // The middle of it, since a finger goes for what can be seen.
        return new Box3().setFromObject(found).getCenter(new Vector3()).toArray()
      }
      const claw = () =>
        root
          .getObjectByName('CrabClaw')
          .localToWorld(new Vector3(0.34, 0.02, 0))
          .toArray()
      for (const { key } of plan) {
        root.updateMatrixWorld(true)
        const wheel = root.getObjectByName('TunerScrew').getWorldPosition(new Vector3()).toArray()
        spots.push({ claw: claw(), wheel, at: key.startsWith('sand') ? at(key) : undefined })
        scene.hit(key, new Vector3())
        scene.animate(0, 0)
      }
    },
    true,
    () => {},
  )
  return spots
}

test('The whole violin is mended by touch, on a wide screen, a phone and a phone on its side', async (t) => {
  const spots = await chart()
  const a = await game(t, id)
  await a.visit()
  const sizes = [
    [1240, 770],
    [390, 844],
    [844, 390],
  ]
  // The framing on the way in depends on the shape of the screen.
  const turned = async ([width, height]) => {
    Object.assign(globalThis, { innerWidth: width, innerHeight: height })
    await a.page.setViewportSize({ width, height })
    await a.frame()
  }
  const place = (p) =>
    screen(p, a.page.viewportSize(), camera.opening, board(camera.opening, a.page.viewportSize()))
  // Pulls something with the mouse, a few steps at a time.
  const pull = async ([x, y], dx, dy) => {
    await a.page.mouse.move(x, y)
    await a.page.mouse.down()
    await a.page.mouse.move(x + dx, y + dy, { steps: 5 })
    await a.page.mouse.up()
    await a.frame()
  }
  await turned(sizes[0])
  // Nothing happens to a claw that is let go where it was, and nothing at all
  // on the first note, whose neighbour does not cross here.
  const [cx, cy] = place(spots[0].claw)
  await pull([cx, cy - 15], 0, -9)
  await pull([cx, cy], 0, -60)
  assert.equal(await a.state(), '')
  const third = Math.ceil(plan.length / sizes.length)
  let tunings = 0,
    aside
  for (const [i, { key, to: next, before }] of plan.entries()) {
    if (i % third === 0) await turned(sizes[i / third])
    if (i === 30) {
      await a.reload()
      assert.equal(await a.state(), pack(before))
    }
    // A step this short is under the crab. It takes it by itself with the claw.
    const after = plan[i + 1]?.key
    if (key.startsWith('sand') && after?.startsWith('peg')) {
      const a = places[before.at],
        b = places[next.at]
      if (Math.hypot(a.x - b.x, a.z - b.z) < underfoot) {
        assert.equal(footing(before, after === 'peg-up' ? 1 : -1), next.at)
        aside = before.at
        continue
      }
    }
    if (key.startsWith('sand')) {
      // Where the claw hides a place on a small screen, a finger goes for the
      // side of it that can best be told from the two halves of the claw.
      const [x, y] = place(spots[i].at),
        [cx, cy] = place(spots[i].claw)
      const d = Math.hypot(x - cx, y - cy) || 1
      const clear = (off) =>
        Math.hypot(x + ((x - cx) / d) * off - cx, Math.abs(y + ((y - cy) / d) * off - cy) - 14) - off
      const off = d < 24 && clear(9) > clear(0) ? 9 : 0
      await a.tap([x + ((x - cx) / d) * off, y + ((y - cy) / d) * off])
      // Several notes can cross the line close together. Then any place near by
      // will do, because the claw finds the right one of them by itself.
      const got = unpack(await a.state())
      if (got.at !== next.at) {
        assert.equal(footing(got, after === 'peg-up' ? 1 : -1), next.at, `step ${i}, ${key}, not ${got.at}`)
        assert.equal(got.got, next.got)
        aside = got.at
        continue
      }
    } else {
      const up = key === 'peg-up' ? 1 : -1,
        near = aside !== undefined,
        claw = place(spots[near && aside === plan[i - 1].before.at ? i - 1 : i].claw)
      aside = undefined
      if (i < third && tunings % 3 === 2) {
        // A quarter turn of the wheel on the tailpiece.
        const [x, y, z] = spots[i].wheel
        const rim = (a) => place([x + 0.62 * Math.cos(a), y + 0.7, z + 0.62 * Math.sin(a)])
        const from = rim(0.9),
          to = rim(0.9 + 1.2 * up)
        await pull(from, to[0] - from[0], to[1] - from[1])
        tunings++
        assert.equal(await a.state(), pack(next))
        continue
      }
      const [x, y] = claw
      if (tunings++ % 2 || near) await pull([x, y], 0, -52 * up)
      else await a.tap([x, y - 15 * up])
    }
    if (i < plan.length - 1) assert.equal(await a.state(), pack(next), `step ${i}, ${key}`)
  }
  await a.win()
})

test('Without motion the whole violin can be mended from the keyboard', async (t) => {
  const a = await game(t, id)
  await a.visit()
  // Listening and pulling in vain never count as a move.
  for (const name of ['Listen to the note above', 'Listen to the note below', 'Tune higher', 'Tune lower'])
    await a.press(name)
  assert.equal(await a.state(), '')
  for (const { before, key, to } of plan) {
    await a.press(label(before, key))
    if (!complete(to)) assert.equal(await a.state(), pack(to))
  }
  await a.win()
})

test('Everything answers in motion, and the ending plays again after a reload', async (t) => {
  const a = await useCamera(t, id, camera.views, 'violin')
  for (const { label } of controls('').slice(0, 13)) await a.press(label)
  assert.equal(await a.state(), '')
  // A quick player does not wait for the sand.
  const play = async (steps) => {
    for (const { before, key, to } of steps) {
      await a.press(label(before, key))
      assert.equal(await a.state(), pack(to))
    }
  }
  await play(plan.slice(0, 7))
  const late = plan.at(-6)
  await a.page.evaluate(
    ([id, state]) => {
      const book = JSON.parse(localStorage.getItem('quiet-atlas.v2'))
      book.entries[id].state = state
      localStorage.setItem('quiet-atlas.v2', JSON.stringify(book))
    },
    [id, pack(late.before)],
  )
  await a.reload()
  assert.equal(await a.state(), pack(late.before))
  await play(plan.slice(-6))
  assert.ok((await a.state()).endsWith('~'))
  await a.page.waitForTimeout(1200)
  await a.reload()
  await a.win()
})

test('The sand, the sea and the strings also run on Chromium', async (t) => {
  const a = await chromiumStart(t, id, [
    'Fiddler crab',
    'Hermit crab',
    'Loose strings',
    'Feather boat',
    'Listen to the note above',
    'Tune higher',
  ])
  const { key } = plan[0]
  await a.press(label(initial(), key))
  assert.equal(await a.state(), pack(plan[0].to))
})
