import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { withIsland } from '../art/unseen-village/assembly.mjs'
import { expedition } from './horizon.mjs'
import { board, checkTrip, chromiumStart, screen, useCamera } from './isles.mjs'
import * as rules from '../src/levels/unseen-village/rules.ts'
import * as camera from '../src/levels/unseen-village/tour.ts'
import site from '../src/levels/unseen-village/layout.json' with { type: 'json' }

const id = 'unseen-village'
const { opening, views } = camera
const people = ['Lady', 'Gent', 'Child', 'Granny']
const place = (i) => site.spots[i].map((n, k) => (k === 1 ? n + 0.6 : n))
// The middle of each door of the weather house.
const door = (i) => {
  const { at, turn, doors } = site.weatherHouse,
    [x, y] = doors[i]
  return [
    at[0] + x * Math.cos(turn) + 0.42 * Math.sin(turn),
    at[1] + y + 0.5,
    at[2] - x * Math.sin(turn) + 0.42 * Math.cos(turn),
  ]
}

// The shortest story, found by trying: every move is the name of a target.
const targets = [...rules.skies.map((_, i) => 'sky-' + i), ...site.spots.map((_, i) => 'place-' + i)]
function apply(s, move) {
  const [kind, n] = move.split('-')
  return kind === 'sky' ? rules.turn(s, +n) : rules.walk(s, +n)
}
function search() {
  const first = rules.initial(),
    found = new Map([[rules.pack(first), []]]),
    queue = [first]
  for (const s of queue) {
    const way = found.get(rules.pack(s))
    if (rules.complete(s)) return way
    for (const move of targets) {
      const next = apply(s, move)
      if (found.has(rules.pack(next))) continue
      found.set(rules.pack(next), [...way, move])
      queue.push(next)
    }
  }
}
const story = search()

// The live scene with its clock in our hands.
const visit = (play, saved = [], still = false) =>
  withIsland(
    (root, scene) => {
      let t = 0
      const run = (seconds, each = () => {}, hz = 60) => {
        for (let i = 0; i < Math.ceil(seconds * hz); i++) {
          t += 1 / hz
          scene.animate(t, 1 / hz)
          each()
        }
        root.updateMatrixWorld(true)
      }
      return play({
        root,
        scene,
        run,
        hit: (key) => scene.hit(key, new Vector3()),
        badger: root.getObjectByName('Lamplighter').position,
        // How far each of the four has come out of the door.
        outside: () =>
          people.map((name) => {
            const { z } = root.getObjectByName(name).position,
              { in: home, out } = site.weatherHouse
            return (z - home) / (out - home)
          }),
      })
    },
    still,
    (text, done) => saved.push(done ? text + ' done' : text),
  )
const stands = (at, i) => Math.hypot(at.x - site.spots[i][0], at.z - site.spots[i][2]) < 0.02
const alone = (outside, i) => outside.every((n, k) => Math.abs(n - (k === i)) < 0.02)

const eye = ({ target, width, height, yaw, pitch }, aspect) =>
  new Vector3()
    .setFromSphericalCoords(
      (opening.distance * Math.max(height, width / aspect)) /
        Math.max(opening.height, opening.width / aspect),
      Math.PI / 2 - pitch,
      yaw,
    )
    .add(new Vector3(...target))
// Everything there is once every house has come back, as one solid.
function solid(root) {
  const position = [],
    index = [],
    seen = new Set(),
    p = new Vector3()
  root.updateMatrixWorld(true)
  root.traverseVisible((m) => {
    if (!m.isMesh || m.isInstancedMesh || !m.material.visible || m.material.isShaderMaterial) return
    // The materials of a house share its geometry.
    const key = m.geometry.uuid + m.matrixWorld.elements
    if (!m.geometry.index || seen.has(key)) return
    seen.add(key)
    const first = position.length / 3
    for (let i = 0; i < m.geometry.attributes.position.count; i++) {
      p.fromBufferAttribute(m.geometry.attributes.position, i).applyMatrix4(m.matrixWorld)
      position.push(p.x, p.y, p.z)
    }
    for (const i of m.geometry.index.array) index.push(first + i)
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  g.setIndex(index)
  return new MeshBVH(g, { indirect: true, maxDepth: 60 })
}

test('Everything that can be touched is where the rules have it, and a thumb can tell it apart', () =>
  visit(({ root }) => {
    const seen = new Map()
    root.traverse((o) => {
      const key = o.userData.action
      if (key) seen.set(key, [...(seen.get(key) ?? []), o.getWorldPosition(new Vector3())])
    })
    const at = Object.fromEntries([
      ...site.spots.map((_, i) => ['place-' + i, place(i)]),
      ...people.map((_, i) => ['sky-' + i, door(i)]),
    ])
    for (const [key, p] of Object.entries(at))
      assert.ok(
        seen.get(key).some((o) => o.distanceTo(new Vector3(...p)) < 0.05),
        key,
      )
    for (const { id: key } of rules.controls('')) assert.ok(seen.has(key), key + ' is not in the scene')
    for (const [width, height] of [
      [390, 844],
      [844, 390],
      [1232, 792],
    ]) {
      const size = { width, height }
      const apart = (key, view) => {
        const [x, y] = screen(at[key], size, opening, view)
        if (x < 18 || x > width - 18 || y < 40 || y > height - 60) return 0
        return Math.min(
          ...Object.keys(at)
            .filter((other) => other !== key)
            .map((other) => {
              const [a, b] = screen(at[other], size, opening, view)
              return Math.hypot(a - x, b - y)
            }),
        )
      }
      // Whatever is too close in play is easy to reach in one of the views.
      for (const key of Object.keys(at)) {
        const best = [board(opening, size), ...Object.values(views)].map((view) => apart(key, view))
        assert.ok(Math.max(...best) >= 34, `${key} is hard to touch on ${width} × ${height}`)
      }
    }
  }))

test('A change of weather is quick, can be interrupted, and shows who stands outside', () => {
  const saved = []
  return visit(({ run, hit, outside }) => {
    run(0.5)
    assert.ok(alone(outside(), 0))
    hit('sky-2')
    // Kept at once, even though it is still to come.
    assert.equal(rules.unpack(saved.at(-1)).sky, 2)
    run(0.8)
    assert.ok(!alone(outside(), 0) && !alone(outside(), 2), 'nothing is half way between')
    run(1.2)
    assert.ok(alone(outside(), 2))
    // Somebody who changes their mind twice only waits for the last one.
    hit('sky-3')
    run(0.3)
    hit('sky-0')
    hit('sky-1')
    run(2.6)
    assert.ok(alone(outside(), 1))
    assert.equal(rules.unpack(saved.at(-1)).sky, 1)
  }, saved)
})

test('Where the weather shows no way, he feels for one, and stays', () => {
  const saved = []
  return visit(({ run, hit, badger }) => {
    run(0.5)
    const s = rules.initial()
    for (const move of targets.filter((key) => key.startsWith('place'))) {
      if (apply(s, move) !== s) continue
      hit(move)
      let leaned = 0
      run(
        2.4,
        () =>
          (leaned = Math.max(leaned, Math.hypot(badger.x - site.spots[0][0], badger.z - site.spots[0][2]))),
      )
      assert.ok(leaned < 0.5, 'he left without a way')
      assert.ok(move === 'place-' + s.at || leaned > 0.2, 'he did not even try')
      assert.ok(stands(badger, s.at))
    }
    assert.deepEqual(saved, [])
    // The small things in the village have nothing to do with it either.
    for (const { id: key } of rules.controls('')) if (!/^(sky|place)/.test(key)) hit(key)
    run(4)
    assert.deepEqual(saved, [])
  }, saved)
})

test('The story plays through without a jump, and ends with a feast that is kept', () => {
  const saved = []
  return visit(({ run, hit, scene, badger, outside }) => {
    let s = rules.initial()
    const last = new Vector3()
    const smooth = () => {
      assert.ok(badger.distanceTo(last) < 0.4, 'he jumps at ' + badger.toArray())
      last.copy(badger)
    }
    run(0.1)
    last.copy(badger)
    for (const [i, move] of story.entries()) {
      hit(move)
      s = apply(s, move)
      assert.equal(saved.at(-1), rules.pack(s))
      // Sometimes in peace, sometimes one thing right after the other.
      run(i % 3 ? 0.4 : 9, smooth)
      if (!(i % 3)) assert.ok(stands(badger, s.at) && alone(outside(), s.sky), move)
      if (i !== 7) continue
      scene.open(rules.pack(s))
      run(0.1)
      assert.ok(stands(badger, s.at))
      last.copy(badger)
    }
    assert.ok(rules.complete(s))
    assert.equal(saved.at(-1), rules.pack(s))
    run(32, smooth)
    assert.deepEqual(
      saved.filter((text) => text.endsWith('done')),
      [rules.pack(s, true) + ' done'],
    )
    // Then it begins again, as unseen as before.
    scene.open('')
    run(0.5)
    assert.ok(stands(badger, 0) && alone(outside(), 0))
    hit('sky-1')
    assert.equal(saved.at(-1), rules.pack(rules.turn(rules.initial(), 1)))
  }, saved)
})

test('Closed in the middle of the feast, it comes back to it. Without motion it is over at once', async () => {
  const end = story.reduce(apply, rules.initial())
  for (const still of [false, true]) {
    const saved = []
    await visit(
      ({ run, scene }) => {
        scene.open(rules.pack(end))
        run(3)
        assert.equal(saved.at(-1).endsWith('done'), still)
        run(still ? 0 : 12)
        assert.equal(saved.at(-1), rules.pack(end, true) + ' done')
      },
      saved,
      still,
    )
  }
})

test('Seven views, the tour and the orbit keep their distance from the whole village', () =>
  visit(({ root, run, scene }) => {
    checkTrip(camera, scene.constrainCamera)
    scene.open(rules.pack(story.reduce(apply, rules.initial())))
    run(14, undefined, 30)
    const village = solid(root)
    for (const aspect of [0.461, 1, 1.6, 2.16]) {
      const far = (view) => village.closestPointToPoint(eye(view, aspect)).distance
      for (const [name, view] of Object.entries(views)) assert.ok(far(view) > 1, name)
      let before
      for (let k = 0; k < 384; k++) {
        const view = camera.tour(0.1 * k),
          at = eye(view, aspect)
        assert.ok(far(view) > 1, 'tour ' + k / 10)
        if (before && before.distanceTo(at) > 1e-6) {
          const hit = village.raycastFirst(new Ray(before, at.clone().sub(before).normalize()), DoubleSide)
          assert.ok(!hit || hit.distance > before.distanceTo(at), 'through a wall at ' + k / 10)
        }
        before = at
      }
      for (let k = 0; k < 120; k++) assert.ok(far(camera.orbit(0.1 * k)) > 1, 'orbit')
    }
  }))

test('Touch alone tells the story, on a phone held either way, across a reload and into a replay', async (t) => {
  const a = await expedition(t, id, camera)
  let s = rules.initial(),
    near = ''
  // On a small screen one goes where the thing is.
  const go = async (view) => {
    if (near !== view) await a.inspect(view)
    near = view
  }
  for (const [i, move] of story.entries()) {
    const [kind, n] = move.split('-')
    if (i === 1) await a.resize(390, 844)
    if (i === 4) {
      await a.resume()
      near = ''
      assert.equal(await a.state(), rules.pack(s))
    }
    if (i === 9) await a.resize(844, 390)
    const { width } = a.page.viewportSize()
    if (kind === 'sky') {
      if (width < 1000) await go('house')
      await a.touch(door(+n))
    } else {
      await go(width === 390 && ['9', '11'].includes(n) ? 'tower' : '')
      await a.touch(place(+n))
    }
    s = apply(s, move)
    if (!rules.complete(s)) assert.equal(await a.state(), rules.pack(s), `touch ${i}: ${move}`)
  }
  await a.win()
})

test('Tours leave the story alone. The keyboard finds every place and every toy, also while things move', async (t) => {
  const a = await useCamera(t, id, views, 'village')
  const labels = new Map(rules.controls('').map((c) => [c.id, c.label]))
  for (const [key, label] of labels) if (!/^(sky|place)/.test(key)) await a.press(label)
  assert.equal(await a.state(), '')
  let s = rules.initial()
  for (const [i, move] of story.entries()) {
    if (i === 5) await a.reload()
    await a.press(labels.get(move))
    s = apply(s, move)
    if (!rules.complete(s)) assert.equal(await a.state(), rules.pack(s))
  }
  await a.win()
})
test('The Unseen Village opens in Chromium', async (t) =>
  chromiumStart(t, id, ['Cat', 'Gull', 'Washing on the line']))
