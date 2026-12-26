import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { withIsland } from '../art/thousand-lamps/assembly.mjs'
import { expedition } from './horizon.mjs'
import { board, checkTrip, chromiumStart, screen, useCamera } from './isles.mjs'
import * as rules from '../src/levels/thousand-lamps/rules.ts'
import { along, lines, places } from '../src/levels/thousand-lamps/plan.ts'
import * as camera from '../src/levels/thousand-lamps/tour.ts'
import site from '../src/levels/thousand-lamps/layout.json' with { type: 'json' }

const id = 'thousand-lamps'
const { opening } = camera
const all = places.map((_, i) => i)
const has = (mask, i) => (mask & (1 << i)) !== 0
const list = (mask) => all.filter((i) => has(mask, i))
// The gong and the bowls, as somebody sees and touches them.
const gong = [site.gong.at[0], site.gong.at[1] + site.gong.height, site.gong.at[2] + 0.1]
const bowl = (i) => [places[i].x, places[i].y - 0.05, places[i].z]

// The lamps to light on each evening, found by trying every choice there is.
const answers = rules.evenings.map(({ gongs, aim }) => {
  const { near } = rules
  for (let lit = 1; lit <= rules.everything; lit++) {
    let burning = lit,
      empty = 0
    for (let k = 0; k < gongs && burning; k++) {
      let once = 0,
        more = 0
      for (let m = burning; m; m &= m - 1) {
        const ties = near[31 - Math.clz32(m & -m)]
        more |= once & ties
        once |= ties
      }
      ;[burning, empty] = [once & ~more & ~burning & ~empty, burning]
    }
    if (burning === aim) return lit
  }
})

// The live scene with its clock in our hands.
const story = (visit, saved = []) =>
  withIsland(
    (root, scene) => {
      let t = 0
      const run = (seconds, each = () => {}, hz = 60) => {
        for (let i = 0; i < Math.ceil(seconds * hz); i++) {
          t += 1 / hz
          scene.animate(t, 1 / hz)
          each(t)
        }
        root.updateMatrixWorld(true)
      }
      const hit = (key) => scene.hit(key, new Vector3())
      return visit({ root, scene, run, hit, saved })
    },
    false,
    (text, done) => saved.push(done ? text + ' done' : text),
  )
// The whole mountain as one solid.
function solid(root) {
  root.updateMatrixWorld(true)
  const position = [],
    index = [],
    p = new Vector3()
  root.traverseVisible((m) => {
    if (!m.isMesh || m.isInstancedMesh || !m.userData.authored || !m.geometry.index) return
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
const eye = ({ target, width, height, yaw, pitch }, aspect) =>
  new Vector3()
    .setFromSphericalCoords(
      (opening.distance * Math.max(height, width / aspect)) /
        Math.max(opening.height, opening.width / aspect),
      Math.PI / 2 - pitch,
      yaw,
    )
    .add(new Vector3(...target))
// The strength of the light on every lamp, as the scene shows it.
const flames = (root) => {
  const life = root.getObjectByName('Flames').geometry.getAttribute('life')
  return all.reduce((m, i) => (life.getX(i) > 0.5 ? m | (1 << i) : m), 0)
}

test('Every lamp and string hangs where the rules have it, in plain sight and apart from the others', () =>
  story(({ root }) => {
    const seen = new Map()
    root.traverse((o) => {
      const [, i] = /^lamp-(\d+)$/.exec(o.userData.action ?? '') ?? []
      if (i) seen.set(+i, o)
    })
    assert.equal(seen.size, rules.lamps)
    for (const [i, o] of seen) {
      const at = o.getWorldPosition(new Vector3())
      assert.ok(at.distanceTo(places[i]) < 0.1)
      assert.ok(o.userData.label.endsWith(`, ${list(rules.near[i]).length} strings`))
    }
    assert.deepEqual(
      lines.map(({ a, b }) => [a, b]),
      rules.strings,
    )
    const mountain = solid(root),
      p = new Vector3()
    for (const [width, height, space] of [
      [1440, 900, 60],
      [390, 844, 32],
      [844, 390, 32],
    ]) {
      const size = { width, height },
        view = board(opening, size),
        from = eye(view, width / height)
      const spots = places.map((q) => screen(q.toArray(), size, opening, view))
      for (const [i, [x, y]] of spots.entries()) {
        assert.ok(x > 16 && x < width - 16 && y > 16 && y < height - 16, `lamp ${i} is cut off on ${width}`)
        for (const [k, [a, b]] of spots.slice(0, i).entries()) {
          const far = Math.hypot(a - x, b - y)
          assert.ok(far >= space, `lamps ${k} and ${i} are ${far.toFixed(1)} apart on ${width}`)
        }
      }
      // Nothing solid may stand in front of a string.
      for (const line of lines)
        for (let k = 1; k < 24; k++) {
          along(line, k / 24, p)
          p.y -= 0.12
          const hit = mountain.raycastFirst(new Ray(from, p.clone().sub(from).normalize()), DoubleSide)
          assert.ok(
            !hit || hit.distance > from.distanceTo(p) - 0.1,
            `string ${line.a}-${line.b} is hidden at ${k / 24} on ${width}`,
          )
        }
    }
  }))

test('Fire travels the same way in the scene as in the rules, and arrives everywhere at once', () =>
  story(({ root, run, hit, scene, saved }) => {
    // A choice that goes wrong, with flames that meet.
    const wrong = rules.unpack(rules.pack({ evening: 2, lit: answers[2] ^ 1 }))
    scene.open(rules.pack(wrong))
    run(1)
    assert.equal(flames(root), wrong.lit)
    const rounds = rules.night(wrong)
    hit('gong')
    const caught = new Map()
    let clock = 0,
      before = wrong.lit
    run(rounds.length * 2.4, () => {
      clock += 1 / 60
      const now = flames(root)
      for (const i of list(now & ~before))
        caught.set(clock.toFixed(2), (caught.get(clock.toFixed(2)) ?? 0) | (1 << i))
      before = now
    })
    assert.deepEqual(
      [...caught.values()],
      rounds
        .slice(1)
        .map((r) => r.burning)
        .filter(Boolean),
      'the lamps do not catch as the rules have it, or not at the same moment',
    )
    assert.equal(flames(root), rounds.at(-1).burning)
    // Then the novices have filled the bowls, and the first choice burns again.
    run(5)
    assert.equal(flames(root), wrong.lit)
    assert.deepEqual(saved, [])
    // The prayer wheel goes back, one round at a time.
    for (const r of rounds.slice(1).reverse()) {
      hit('wheel')
      run(1)
      assert.equal(flames(root), r.burning)
    }
    // Whoever does not want to wait changes a lamp at once.
    hit('gong')
    run(rounds.length * 2.4 + 0.4)
    hit('lamp-0')
    run(0.6)
    assert.equal(flames(root), answers[2])
    assert.equal(saved.at(-1), rules.pack({ evening: 2, lit: answers[2] }))
  }))

test('Three evenings play through, can be left at any point, and end with a thousand lamps', async () => {
  const saved = []
  await story(({ root, run, hit, scene }) => {
    for (const [evening, lit] of answers.entries()) {
      for (const i of list(lit)) hit('lamp-' + i)
      assert.equal(saved.at(-1), rules.pack({ evening, lit }))
      if (evening === 1) {
        scene.open(rules.pack({ evening, lit }))
        run(0.5)
      }
      hit('gong')
      run(rules.evenings[evening].gongs * 2.4 + 2.7)
      const next = { evening: evening + 1, lit: 0 }
      if (evening < 2) {
        assert.equal(saved.at(-1), rules.pack(next))
        // On the second evening somebody is too eager to wait for the bowls.
        if (evening === 0) run(5)
      } else {
        assert.ok(root.getObjectByName('A thousand lamps').visible)
        run(12)
        assert.equal(flames(root), rules.everything)
        assert.equal(saved.at(-1), rules.pack(next, true) + ' done')
        assert.equal(saved.filter((text) => text.endsWith('done')).length, 1)
      }
    }
    const lanterns = root.getObjectByName('A thousand lamps').geometry.instanceCount
    assert.ok(lanterns >= 950, 'only ' + lanterns)
  }, saved)
  // Closed in the middle of the finale: it plays again and is then kept.
  const again = []
  await story(({ run, scene }) => {
    scene.open(rules.pack({ evening: 3, lit: 0 }))
    run(6)
    assert.ok(!again.some((text) => text.endsWith('done')))
    run(6)
    assert.ok(again.at(-1).endsWith(' done'))
  }, again)
})

test('Everything else that can be touched leaves the lamps alone', () =>
  story(({ run, hit, saved, root }) => {
    for (const { id } of rules.controls('')) if (!id.startsWith('lamp')) hit(id)
    // A gong without any fire only sounds.
    run(4)
    assert.deepEqual(saved, [])
    assert.equal(flames(root), 0)
    for (const { label, description = '' } of rules.controls(''))
      assert.ok(label !== label.toUpperCase() && !/undefined|NaN/.test(label + description))
  }))

test('Seven views, the tour and the orbit keep their distance from the mountain', () =>
  story(({ root, scene }) => {
    checkTrip(camera, scene.constrainCamera)
    const mountain = solid(root)
    const point = {}
    for (const aspect of [0.461, 1, 1.6, 2.16]) {
      const far = (view) => mountain.closestPointToPoint(eye(view, aspect), point).distance
      for (const [name, view] of Object.entries(camera.views))
        if (name !== 'hall') assert.ok(far(view) > 1.2, name + ' ' + far(view))
      let before
      for (let k = 0; k < 384; k++) {
        const at = eye(camera.tour(0.1 * k), aspect)
        assert.ok(mountain.closestPointToPoint(at, point).distance > 1.2, 'tour ' + k / 10)
        if (before && before.distanceTo(at) > 1e-6) {
          const hit = mountain.raycastFirst(new Ray(before, at.clone().sub(before).normalize()), DoubleSide)
          assert.ok(!hit || hit.distance > before.distanceTo(at), 'through rock at ' + k / 10)
        }
        before = at
      }
      for (let k = 0; k < 120; k++) assert.ok(far(camera.orbit(0.1 * k)) > 1.2)
    }
  }))

test('Touch alone plays all evenings, on a phone held either way, across a reload and into a replay', async (t) => {
  const a = await expedition(t, id, camera)
  for (const [evening, lit] of answers.entries()) {
    if (evening < 2)
      await a.resize(
        ...[
          [390, 844],
          [844, 390],
        ][evening],
      )
    else await a.resize(390, 844)
    let now = 0
    for (const [k, i] of list(lit).entries()) {
      await a.touch(bowl(i))
      now |= 1 << i
      assert.equal(await a.state(), rules.pack({ evening, lit: now }), `lamp ${i}`)
      if (k === 2) await a.resume()
    }
    await a.touch(gong)
    if (evening < 2) assert.equal(await a.state(), rules.pack({ evening: evening + 1, lit: 0 }))
  }
  await a.win()
})

test('Tours leave the lamps alone. The keyboard finds everything, also while things move', async (t) => {
  const a = await useCamera(t, id, camera.views, 'monastery')
  const labels = new Map(rules.controls('').map((c) => [c.id, c.label]))
  for (const [key, label] of labels) if (!/^(lamp|gong)/.test(key)) await a.press(label)
  assert.equal(await a.state(), '')
  for (const i of list(answers[0])) await a.press(labels.get('lamp-' + i))
  assert.equal(await a.state(), rules.pack({ evening: 0, lit: answers[0] }))
  await a.press(labels.get('gong'))
  const next = rules.pack({ evening: 1, lit: 0 })
  while ((await a.state()) !== next) await a.page.waitForTimeout(200)
  // The last evening, while the bowls are still being carried about.
  await a.page.evaluate(
    ([id, state]) => {
      const book = JSON.parse(localStorage.getItem('quiet-atlas.v2'))
      book.entries[id].state = state
      localStorage.setItem('quiet-atlas.v2', JSON.stringify(book))
    },
    [id, rules.pack({ evening: 2, lit: answers[2] })],
  )
  await a.reload()
  await a.press(labels.get('gong'))
  await a.page.waitForTimeout(2600)
  await a.press(labels.get('gong'))
  await a.win()
})

test('A Thousand Lamps opens in Chromium', async (t) =>
  chromiumStart(t, id, ['Abbot', 'Yak', 'Turn the great prayer wheel']))
