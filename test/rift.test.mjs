import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { withIsland } from '../art/verdant-rift/assembly.mjs'
import {
  initial,
  invoke,
  pack,
  unpack,
  valid,
  solved,
  complete,
  faces,
  form,
  skyline,
  landing,
  ornaments,
  names,
} from '../src/levels/verdant-rift/rules.ts'
import * as camera from '../src/levels/verdant-rift/tour.ts'
import map from '../src/levels/verdant-rift/layout.json' with { type: 'json' }
import { expedition, inspectMotion } from './horizon.mjs'
import { useCamera, chromiumStart } from './isles.mjs'
const id = 'verdant-rift'
// Exhaust the physical placements with an independent column model. No
// answer, move sequence or count of correct positions lives in the scene.
const options = faces.map((forms, stone) =>
  forms.flatMap((f, pose) => {
    const choices = []
    for (let x = 0; x <= 3 - f.width; x++)
      for (let z = 0; z <= 3 - f.depth; z++) {
        const span = new Map()
        for (const [u, h, w] of f.cells) {
          const n = x + u + 3 * (z + w)
          if (!span.has(n)) span.set(n, [])
          span.get(n).push(h)
        }
        const cols = Array.from(span, ([i, c]) => ({
          i,
          start: Math.min(...c),
          size: c.length,
          end: 1 + Math.max(...c),
        }))
        if (cols.every((c) => c.start + c.size === c.end))
          choices.push({ part: { stone, pose, x, z }, cols })
      }
    return choices
  }),
)
const results = [],
  counts = Array(8).fill(0),
  surface = map.floor.slice(),
  path = []
function visit(mask = 0) {
  const depth = path.length
  counts[depth]++
  if (depth === faces.length) {
    results.push(path.slice())
    return
  }
  for (let i = 0; i < options.length; i++)
    if (!(mask & (1 << i))) {
      choice: for (const { part, cols } of options[i]) {
        const y = surface[cols[0].i] - cols[0].start
        for (const c of cols) if (y + c.start !== surface[c.i] || y + c.end > 4) continue choice
        path.push({ ...part, y })
        for (const c of cols) surface[c.i] += c.size
        visit(mask | (1 << i))
        for (const c of cols) surface[c.i] -= c.size
        path.pop()
      }
    }
}
visit()
function spins(i, f) {
  const routes = [[]],
    queue = [0]
  for (const j of queue) {
    if (j === f) return routes[j]
    for (const k of ['turn', 'tip']) {
      const q = faces[i][j][k]
      if (routes[q]) continue
      routes[q] = [...routes[j], k]
      queue.push(q)
    }
  }
  throw Error('Unreachable rotation')
}
const route = results[0].map((p) => [
  'seal-' + p.stone,
  ...spins(p.stone, p.pose),
  ...Array(p.x).fill('east'),
  ...Array(p.z).fill('south'),
  'bind',
])

test('One final structure accepts multiple orders among hundreds of thousands of plausible starts', () => {
  assert.ok(counts[4] > 100000)
  assert.ok(results.length > 1)
  const pattern = (s) => s.toSorted((a, b) => a.stone - b.stone)
  for (const stack of results) {
    assert.deepEqual(pattern(stack), pattern(results[0]))
    assert.ok(skyline(stack).every((n) => n === 4))
  }
  let s = initial()
  for (const [j, moves] of route.entries()) {
    for (const m of moves) {
      const prev = s
      s = invoke(s, m)
      assert.notEqual(prev, s)
      assert.deepEqual(unpack(pack(s)), s)
      if (m === 'bind' && !complete(s)) {
        assert.deepEqual(invoke(s, 'rewind'), prev)
        assert.deepEqual(invoke(s, 'seal-' + results[0][j].stone), s)
      }
    }
    assert.deepEqual(s.stack.at(-1), results[0][j])
  }
  assert.ok(solved(pack(s, true)))
  assert.ok(!solved(pack(s)))
  for (const key of [
    'vr+0003',
    'vr+0o00',
    'vr+7100',
    'vr00000000',
    'vrj',
    'vr+1111!',
    pack(s).slice(0, -1),
    pack(s) + '!',
  ])
    assert.ok(!valid(key))
})
test('Swept landings never tunnel. All moves leaving a void or crossing the upper rim are refused', () => {
  let investigated = 0
  for (let j = 0; j < faces.length; j++) {
    const stack = results[0].slice(0, j)
    const floor = skyline(stack)
    for (const n of options)
      for (const { part } of n) {
        if (stack.some((p) => p.stone === part.stone)) continue
        const { y, fits } = landing(floor, part)
        const s = { stack, wisp: part }
        const shape = form(part)
        const blocked = (dy) =>
          shape.cells.some(([x, h, z]) => dy + h < floor[part.x + x + (part.z + z) * 3])
        assert.ok(!blocked(y) && blocked(y - 1))
        if (!fits) assert.equal(invoke(s, 'bind'), s)
        else assert.equal(invoke(s, 'bind').stack.at(-1).y, y)
        investigated++
      }
  }
  assert.ok(investigated > 900)
})
function aim(s, k) {
  if (k.startsWith('seal-')) {
    const [x, y, z] = map.altars[Number(k.slice(-1))]
    return [x, y + 1.19, z]
  }
  if (k !== 'bind') return map.controls[k]
  const p = s.wisp
  const { y } = landing(skyline(s.stack), p)
  const [x, h, z] = form(p).cells.at(-1)
  return [
    map.unit * (p.x + x - 1),
    map.base[1] + map.unit * (y + h + 0.76),
    map.base[2] + map.unit * (p.z + z - 1),
  ]
}
test('All casts and the reverse motion work by touch at phone, landscape and desktop sizes', async (t) => {
  const a = await expedition(t, id, camera)
  await a.inspect('vortex')
  let s = initial()
  for (const [i, sequence] of route.entries()) {
    if (i === 1) await a.resize(390, 844)
    if (i === 4) await a.resize(844, 390)
    if (i === 6) await a.resize(1200, 736)
    const commands = i === 2 ? sequence.concat('rewind', 'bind') : sequence
    for (const k of commands) {
      await a.touch(aim(s, k))
      s = invoke(s, k)
      if (!complete(s)) assert.equal(await a.state(), pack(s), 'cast ' + i + ' action ' + k)
      if (i === 2 && k === 'rewind') {
        await a.resume()
        await a.inspect('vortex')
        assert.equal(await a.state(), pack(s))
      }
    }
  }
  await a.win()
})
test('A drag moves the projection without losing the fragment or committing the spell', async (t) => {
  const a = await expedition(t, id, camera)
  await a.inspect('vortex')
  let s = initial()
  const k = 'seal-0'
  await a.touch(aim(s, k))
  s = invoke(s, k)
  const p = aim(s, 'bind'),
    m = a.page.mouse
  await m.move(...a.aim(p))
  await m.down()
  await m.move(...a.aim([p[0] + map.unit, p[1], p[2]]), { steps: 7 })
  await m.up()
  await a.frame()
  assert.equal(await a.state(), pack(invoke(s, 'east')))
  await a.touch(map.controls.release)
  assert.equal(await a.state(), '')
})
test('A keyboard journey survives a reload both in flight and just before the award', async (t) => {
  const a = await useCamera(t, id, camera.views, 'rift')
  for (const b of ['Ravens', 'Candlelight', 'Outer ward', 'Spirit of the hart', 'Wild ivy'])
    await a.press(b)
  assert.equal(await a.state(), '')
  let s = initial()
  for (const [i, step] of route.flat().entries()) {
    await a.press(kLabel(step))
    s = invoke(s, step)
    if (i === 8 || i === 20) await a.reload()
    if (!complete(s)) assert.equal(await a.state(), pack(s))
  }
  assert.equal(await a.state(), pack(s))
  await a.reload()
  await a.win()
})
function kLabel(k) {
  return ornaments[k] ?? names[Number(k.slice(-1))] + ' sigil'
}
test('The tower raven and hart respond in reduced motion without advancing the puzzle', async () => {
  await withIsland((root, scene) => {
    const flight = root.getObjectByName('Flight')
    const birds = flight.getObjectsByProperty('name', 'Raven')
    assert.equal(birds.length, 8)
    for (const bird of birds) assert.equal(bird.getObjectsByProperty('name', 'Primaries').length, 2)
    const watcher = root.getObjectsByProperty('name', 'Raven').find((o) => o.userData.action === 'watch')
    const feet = watcher.getObjectByName('Grasp')
    const bill = watcher.getObjectByName('LowerBill')
    const ear = root.getObjectByName('HartEarR')
    const grip = feet.matrixWorld.clone()
    const rest = ear.quaternion.clone()
    const pose = (t) => {
      scene.animate(t, 0)
      root.updateMatrixWorld(true)
      assert.ok(feet.matrixWorld.elements.every((n, i) => Math.abs(n - grip.elements[i]) < 1e-6))
    }
    scene.hit('watch', new Vector3())
    scene.hit('beast', new Vector3())
    pose(1)
    assert.ok(bill.rotation.x > 0)
    assert.ok(!ear.quaternion.equals(rest))
    const alert = ear.quaternion.clone()
    const wing = birds[0].getObjectByName('Primaries')
    const angle = wing.quaternion.clone()
    pose(11)
    assert.ok(ear.quaternion.equals(alert) && wing.quaternion.equals(angle))
    scene.hit('watch', new Vector3())
    scene.hit('beast', new Vector3())
    pose(12)
    assert.equal(bill.rotation.x, 0)
    assert.ok(ear.quaternion.equals(rest))
  })
})
test('Wards, ravens, fragments, crumbling masonry and antlers clear the sanctuary throughout', async () => {
  let done = false
  await withIsland(
    (root, scene) => {
      const { hit, run } = inspectMotion(
        root,
        scene,
        camera,
        'Halo0 Halo1 Minor Wraith Ruin0 Ruin1 Ruin2 Raven Shard0 Shard1 Shard2 Shard3 Shard4 Shard5 Shard6',
      )
      for (const [i, steps] of route.entries()) {
        for (const k of steps) {
          hit(k)
          run(0.097, 12)
        }
        run(1.316)
        if (i < 5) {
          hit('rewind')
          run(0.839)
          hit('bind')
          run(1.361)
          hit('ward')
          hit('beast')
          hit('wings')
        }
      }
      run(12.183, 12)
      assert.ok(done)
    },
    false,
    (_, finished) => {
      done = finished
    },
  )
})
test('Chromium renders the spirit and the crossing', async (t) =>
  chromiumStart(t, id, ['The crossing', 'Ravens', 'Outer ward']))
