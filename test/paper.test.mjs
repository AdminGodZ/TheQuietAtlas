import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { withIsland } from '../art/paper-harbour/assembly.mjs'
import { expedition } from './horizon.mjs'
import { board, checkTrip, chromiumStart, screen, useCamera } from './isles.mjs'
import * as rules from '../src/levels/paper-harbour/rules.ts'
import { book, spot } from '../src/levels/paper-harbour/folding.ts'
import * as camera from '../src/levels/paper-harbour/tour.ts'
import site from '../src/levels/paper-harbour/layout.json' with { type: 'json' }

const id = 'paper-harbour'
const { opening } = camera
const top = book.level + book.board + book.block
const places = rules.printed.flatMap((there, i) => (there ? [i] : []))
const place = (i) => spot(i).map((n, k) => (k === 1 ? top : n))
// The cloth at the outer edge of the right cover.
const edge = [book.wide + 0.1, top - 0.2, 0.4]
// The red tab on it.
const tab = [book.wide - 0.2, top + 0.05, site.handle]

// The shortest story, found by trying. "fold" closes the book, a number is a walk.
function search() {
  const first = rules.initial(),
    found = new Map([[rules.pack(first), []]]),
    queue = [first]
  for (const s of queue) {
    const path = found.get(rules.pack(s))
    if (rules.complete(s)) return path
    for (const move of ['fold', ...places]) {
      const next = apply(s, move)
      if (found.has(rules.pack(next))) continue
      found.set(rules.pack(next), [...path, move])
      queue.push(next)
    }
  }
}
const apply = (s, move) => (move === 'fold' ? rules.close(s) : rules.walk(s, move))
const path = search()
const action = (move) => (move === 'fold' ? 'book-edge' : 'spot-' + move)

// The live scene with its clock in our hands.
const story = (visit, saved = []) =>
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
      const hit = (key) => scene.hit(key, new Vector3())
      return visit({ root, scene, run, hit, saved })
    },
    false,
    (text, done) => saved.push(done ? text + ' done' : text),
  )
// All that can be seen, as one solid in the pose of this moment.
function solid(root, include = () => true) {
  root.updateMatrixWorld(true)
  const position = [],
    index = [],
    p = new Vector3()
  root.traverseVisible((m) => {
    if (!m.isMesh || m.isInstancedMesh || !m.material.visible || m.material.isShaderMaterial) return
    if (!m.geometry.index || !include(m)) return
    const first = position.length / 3
    for (let i = 0; i < m.geometry.attributes.position.count; i++) {
      m.getVertexPosition(i, p).applyMatrix4(m.matrixWorld)
      position.push(p.x, p.y, p.z)
    }
    for (const i of m.geometry.index.array) index.push(first + i)
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  g.setIndex(index)
  return new MeshBVH(g, { indirect: true, maxDepth: 60 })
}
const eye = ({ target, width, height, yaw, pitch }, aspect) =>
  new Vector3()
    .setFromSphericalCoords(
      (opening.distance * Math.max(height, width / aspect)) /
        Math.max(opening.height, opening.width / aspect),
      Math.PI / 2 - pitch,
      yaw,
    )
    .add(new Vector3(...target))
const isMouse = (m) => m.isSkinnedMesh && m.skeleton.bones.some((b) => b.name.includes('Mouse'))

test('Every printed place lies where the rules have it, in plain sight and wide enough for a thumb', () =>
  story(({ root }) => {
    const seen = new Map()
    root.traverse((o) => {
      const [, i] = /^spot-(\d+)$/.exec(o.userData.action ?? '') ?? []
      if (i) seen.set(+i, o.getWorldPosition(new Vector3()))
    })
    assert.deepEqual(
      [...seen.keys()].sort((a, b) => a - b),
      places,
    )
    for (const [i, at] of seen) {
      assert.ok(at.distanceTo(new Vector3(...place(i))) < 0.02)
      // Shut the book in your mind: the facing place comes to lie on this one.
      const other = place(rules.facing(i))
      assert.ok(Math.hypot(at.x + other[0], at.z - other[2]) < 0.02)
    }
    for (const [width, height] of [
      [390, 844],
      [844, 390],
      [1232, 792],
    ]) {
      const size = { width, height },
        view = board(opening, size)
      const spots = places.map((i) => screen(place(i), size, opening, view))
      for (const [i, [x, y]] of spots.entries()) {
        assert.ok(x > 18 && x < width - 18 && y > 40 && y < height - 60)
        for (const [a, b] of spots.slice(0, i))
          assert.ok(Math.hypot(a - x, b - y) >= 34, `${places[i]} is too close to another on ${width}`)
      }
      for (const p of [edge, tab]) {
        const [x] = screen(p, size, opening, view)
        assert.ok(x < width - 10, 'the edge of the book is out of the picture')
      }
    }
    const paper = solid(root, (m) => !isMouse(m))
    for (const aspect of [0.461, 1, 1.6]) {
      const from = eye(board(opening, { width: aspect, height: 1 }), aspect)
      for (const i of places)
        for (const [dx, dz] of [
          [0, 0],
          [0.3, 0],
          [-0.3, 0],
          [0, 0.3],
          [0, -0.3],
        ]) {
          const to = new Vector3(...place(i)).add(new Vector3(dx, 0, dz)),
            ray = new Ray(from, to.clone().sub(from).normalize()),
            hit = paper.raycastFirst(ray, DoubleSide)
          assert.ok(
            !hit || hit.distance > from.distanceTo(to) - 0.12,
            'something hides place ' + i + ' at ' + hit?.point.toArray(),
          )
        }
    }
  }))

test('From high above the mouse leans back and shows its face, on every place, and is larger there', () =>
  story(({ root, run, scene }) => {
    const { world } = globalThis.paper
    const head = new Vector3(),
      ahead = new Vector3()
    const nose = []
    root.traverse((m) => {
      if (isMouse(m)) nose.push(m.skeleton.bones.find((b) => b.name === 'Bone MouseHead'))
    })
    for (const aspect of [1.6, 0.461]) {
      const view = board(opening, { width: aspect, height: 1 })
      world.target.set(...view.target)
      world.camera.copy(eye(view, aspect))
      for (const i of places) {
        scene.open(rules.pack({ at: i, lamp: false }))
        run(0.4)
        nose[0].matrixWorld.decompose(head, nose[0].quaternion.clone(), new Vector3())
        ahead.setFromMatrixColumn(nose[0].matrixWorld, 2).normalize()
        const angle = ahead.angleTo(world.camera.clone().sub(head))
        assert.ok(angle < 0.95, `its face is turned away by ${angle.toFixed(2)} on place ${i}`)
      }
    }
    // The opening of the island was drawn with it standing upright.
    world.target.set(...opening.target)
    world.camera.copy(eye(opening, 1.6))
    scene.open('')
    run(0.4)
    const up = new Vector3().setFromMatrixColumn(root.getObjectByName('Mouse').matrixWorld, 1)
    assert.ok(Math.abs(up.y - 1) < 1e-6 && Math.abs(up.length() - 1) < 1e-6)
  }))

test('The book shuts flat with everything in it, and lies open again as before', () =>
  story(({ root, run, hit, saved }) => {
    const inside = (m) => {
      for (let o = m; o; o = o.parent) if (o.name === 'Pages') return true
      return false
    }
    const book3 = root.getObjectByName('Book'),
      right = root.getObjectByName('Right page')
    const angle = () => Math.atan2(right.matrix.elements[1], right.matrix.elements[0])
    run(1)
    assert.equal(angle(), 0)
    hit('book-edge')
    let last = 0,
      checked = 0
    run(5, () => {
      const a = Math.abs(angle())
      // It never jumps, whatever its speed.
      assert.ok(Math.abs(a - last) < 0.12, 'the page jumps')
      last = a
      if (Math.PI - a > 1e-6 || checked) return
      checked++
      const box = solid(root, (m) => inside(m) && !m.geometry.name.includes('Ribbon')).geometry
      box.computeBoundingBox()
      const { min, max } = box.boundingBox,
        y = book3.position.y
      const ceiling = book.level + 2 * (book.board + book.block) + 0.06
      const flat = []
      const p = new Vector3()
      // The ribbon hangs out over the front, all else stays between the covers.
      for (let i = 0; i < box.attributes.position.count; i++) {
        p.fromBufferAttribute(box.attributes.position, i)
        if (p.y - y > ceiling || p.x > 1.2 || p.x < -book.wide - 1.2 || p.z < -7) flat.push(p.toArray())
      }
      assert.deepEqual(flat.slice(0, 3), [], 'something sticks out of the shut book')
      assert.ok(max.y - min.y < 2.4)
    })
    assert.equal(checked, 1)
    assert.equal(angle(), 0)
    assert.equal(rules.unpack(saved.at(-1)).at, rules.facing(rules.start))
  }))

test('A hand on the edge leads the page. It falls back, or through, and counts once', () =>
  story(({ run, hit, scene, saved }) => {
    const from = new Vector3(book.wide, top, 0),
      hold = (a) =>
        scene.drag(
          {
            key: 'book-edge',
            point: from,
            target: new Vector3(from.x * Math.cos(a), top + 8 * Math.sin(a), 0),
          },
          1,
          0,
        )
    run(0.5)
    assert.ok(hold(0.1))
    run(0.8, () => hold(0.8))
    scene.release()
    run(3)
    assert.deepEqual(saved, [])
    hold(0.1)
    run(1, () => hold(1.8))
    scene.release()
    run(6)
    let s = rules.close(rules.initial())
    assert.deepEqual(saved, [rules.pack(s)])
    // Pressed shut, it stays shut for as long as somebody holds it.
    hold(0.1)
    run(1.5, () => hold(1.5))
    run(2, () => hold(3.14))
    s = rules.close(s)
    assert.equal(rules.pack(s), '')
    assert.deepEqual(saved.slice(1), [''])
    scene.release()
    run(5)
    assert.equal(saved.length, 2)
    // Everything else that can be touched leaves the story alone.
    for (const { id } of rules.controls('')) if (!/^(spot|book)/.test(id)) hit(id)
    run(6)
    assert.ok(new Set(saved.slice(2)).size <= 1)
  }))

test('The whole story plays through, survives being left at any point, and ends in the evening', async () => {
  let s = rules.initial()
  const saved = []
  await story(({ run, hit, scene }) => {
    for (const [i, move] of path.entries()) {
      hit(action(move))
      s = apply(s, move)
      assert.equal(saved.at(-1), rules.pack(s))
      run(i % 3 ? 0.4 : 5)
      if (i !== 3) continue
      // Left in the middle of a fold, it comes back as it was decided.
      scene.open(rules.pack(s))
      run(1)
    }
    assert.ok(rules.complete(s))
    run(14)
    // Nothing moves on while the last walk and the fold before it are under way.
    run(12)
    assert.equal(saved.at(-1), rules.pack(s, true) + ' done')
    assert.equal(saved.filter((text) => text.endsWith('done')).length, 1)
  }, saved)
  // Closed in the middle of the finale: the finale plays again and is then kept.
  const again = []
  await story(({ run, scene }) => {
    scene.open(rules.pack(s))
    run(5)
    assert.ok(!again.some((text) => text.endsWith('done')))
    run(6)
    assert.equal(again.at(-1), rules.pack(s, true) + ' done')
  }, again)
})

test('Seven views, the tour and the orbit keep their distance from all paper, by day and in the evening', () =>
  story(({ root, run, scene }) => {
    checkTrip(camera, scene.constrainCamera)
    for (const state of ['', rules.pack({ at: rules.goal, lamp: true }, true)]) {
      scene.open(state)
      run(state ? 12 : 1, undefined, 30)
      const paper = solid(root)
      for (const aspect of [0.461, 1, 1.6, 2.16]) {
        const far = (view) => paper.closestPointToPoint(eye(view, aspect)).distance
        for (const [name, view] of Object.entries(camera.views)) assert.ok(far(view) > 1.5, name)
        let before
        for (let k = 0; k < 384; k++) {
          const view = camera.tour(0.1 * k),
            at = eye(view, aspect)
          assert.ok(far(view) > 1.5, 'tour ' + k / 10)
          if (before && before.distanceTo(at) > 1e-6) {
            const hit = paper.raycastFirst(new Ray(before, at.clone().sub(before).normalize()), DoubleSide)
            assert.ok(!hit || hit.distance > before.distanceTo(at), 'through paper at ' + k / 10)
          }
          before = at
        }
        for (let k = 0; k < 120; k++) assert.ok(far(camera.orbit(0.1 * k)) > 1.5)
      }
    }
  }))

test('Touch alone tells the story, on a phone held either way, across a reload and into a replay', async (t) => {
  const a = await expedition(t, id, camera)
  let s = rules.initial()
  for (const [i, move] of path.entries()) {
    if (i === 1) await a.resize(390, 844)
    if (i === 4) {
      await a.resume()
      assert.equal(await a.state(), rules.pack(s))
    }
    if (i === 6) await a.resize(844, 390)
    await a.touch(move === 'fold' ? (i % 2 ? edge : tab) : place(move))
    s = apply(s, move)
    if (!rules.complete(s)) assert.equal(await a.state(), rules.pack(s), `touch ${i}: ${move}`)
  }
  await a.win()
})

test('Tours leave the story alone. The keyboard finds every toy and every place, also while things move', async (t) => {
  const a = await useCamera(t, id, camera.views, 'paper')
  const labels = new Map(rules.controls('').map((c) => [c.id, c.label]))
  for (const [key, label] of labels) if (!/^(spot|book|flame|tower)/.test(key)) await a.press(label)
  assert.equal(await a.state(), '')
  let s = rules.initial()
  for (const [i, move] of path.entries()) {
    if (i === 5) await a.reload()
    await a.press(labels.get(action(move)))
    s = apply(s, move)
    if (!rules.complete(s)) assert.equal(await a.state(), rules.pack(s))
  }
  await a.win()
})
test('The Paper Harbour opens in Chromium', async (t) =>
  chromiumStart(t, id, ['Paper crane on a pull tab', 'Town gate', 'Sun wheel']))
