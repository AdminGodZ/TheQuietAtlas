import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { withIsland } from '../art/mantis-court/assembly.mjs'
import { expedition } from './horizon.mjs'
import { board, checkTrip, chromiumStart, screen, useCamera } from './isles.mjs'
import * as rules from '../src/levels/mantis-court/rules.ts'
import * as camera from '../src/levels/mantis-court/tour.ts'
import { bow, plants, settled } from '../src/levels/mantis-court/hanging.ts'
import { rooms } from '../src/levels/mantis-court/house.ts'
import { swinging } from '../src/levels/mantis-court/swing.ts'

const id = 'mantis-court'
const { opening } = camera
const bits = (n) => Array.from({ length: 24 }, (_, i) => i).filter((i) => n & (1 << i))
const phones = [
  [390, 844],
  [844, 390],
  [1232, 792],
]
// The framing of a court depends on how the window is held.
function hold([width, height], court) {
  Object.assign(globalThis, { innerWidth: width, innerHeight: height })
  camera.enter(court)
  return { width, height }
}

// The court as the rules have it, worked out again without the scene.
function hanging({ court, stems }) {
  const at = settled(court, stems),
    { site } = rooms[court]
  return new Map(
    bits(stems).map((i) => {
      const [a, b] = plants[court].stems[i]
      const [p, q, r, s] = bow(court, i, site(...at.get(a)), site(...at.get(b)))
      const middle = p.clone().add(s).add(q.clone().add(r).multiplyScalar(3)).divideScalar(8)
      return [i, middle]
    }),
  )
}

// A way through all three courts, found by trying. It is never written down.
const dead = new Set()
function search(s) {
  if (rules.complete(s)) return []
  const key = s.court + ':' + s.stems
  if (dead.has(key)) return
  for (const i of rules.garden(s.court).cuts(s.stems, rules.ours)) {
    const { next } = rules.exchange(s, i)
    const rest = !rules.lost(next) && search(next)
    if (rest) return [i, ...rest]
  }
  dead.add(key)
}
const path = search(rules.initial())
const slip = (s) =>
  rules
    .garden(s.court)
    .cuts(s.stems, rules.ours)
    .find((i) => rules.lost(rules.exchange(s, i).next))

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
      // Seconds until something is true.
      const until = (what, most) => {
        const start = t
        while (!what() && t - start < most) run(1 / 60)
        assert.ok(what(), `still waiting after ${most} seconds`)
        return t - start
      }
      const hit = (key) => scene.hit(key, new Vector3())
      return visit({ root, scene, run, until, hit, saved, live: () => handles(root) })
    },
    false,
    (text, done) => saved.push(done ? text + ' done' : text),
  )
// Stems that hang and can be touched.
function handles(root) {
  const seen = new Map()
  root.updateMatrixWorld(true)
  root.traverseVisible((o) => {
    const [, i] = /^stem-(\d+)$/.exec(o.userData.action ?? '') ?? []
    if (i) seen.set(+i, o.getWorldPosition(new Vector3()))
  })
  return seen
}
const mask = (seen) => [...seen.keys()].reduce((n, i) => n | (1 << i), 0)

test('Everything hangs where the rules have it, and there is room for a thumb on every stem', () =>
  story(({ scene, run, live }) => {
    let s = rules.initial()
    for (const move of path) {
      scene.open(rules.pack(s))
      run(0.1)
      const seen = live(),
        own = hanging(s)
      assert.equal(mask(seen), s.stems)
      for (const [i, at] of seen) assert.ok(at.distanceTo(own.get(i)) < 0.3, `stem ${i} hangs elsewhere`)
      for (const phone of phones) {
        const size = hold(phone, s.court),
          view = board(opening, size)
        const spots = [...own].map(([i, p]) => [i, screen(p.toArray(), size, opening, view)])
        for (const [n, [i, [x, y]]] of spots.entries()) {
          assert.ok(
            x > 14 && x < size.width - 14 && y > 14 && y < size.height - 14,
            `stem ${i} of court ${s.court} is out of the picture on ${phone}: ${x | 0}, ${y | 0}`,
          )
          for (const [j, [a, b]] of spots.slice(0, n))
            assert.ok(Math.hypot(a - x, b - y) >= 34, `stems ${i} and ${j} are too close on ${phone}`)
        }
      }
      s = rules.exchange(s, move).next
    }
  }))

test('A cut brings down what hung by it alone. The mantis takes its time, but never long', () =>
  story(({ run, until, hit, live, saved, scene }) => {
    let s = rules.initial()
    run(1)
    for (const [n, move] of path.slice(0, 3).entries()) {
      const { between, next } = rules.exchange(s, move)
      hit('stem-' + move)
      // Decided and kept at once, whatever is seen of it.
      assert.equal(saved.length, n + 1)
      assert.equal(rules.unpack(saved.at(-1)).stems, next.stems)
      const flown = until(() => mask(live()) !== s.stems, 1.2)
      assert.equal(mask(live()), between)
      const thought = until(() => mask(live()) !== between, 2)
      assert.equal(mask(live()), next.stems)
      assert.ok(flown > 0.15 && thought > 0.6 && thought < 1.6, `it thought for ${thought}`)
      // One cut at a time.
      if (!n) {
        hit('stem-' + path[1])
        assert.equal(saved.length, 1)
      }
      run(1.2)
      s = rules.unpack(saved.at(-1))
    }
    // Crimson is not ours to cut, and looking at a stem changes nothing.
    const theirs = bits(s.stems).find((i) => rules.courts[s.court].stems[i][2] === rules.theirs)
    hit('stem-' + (theirs ?? 0))
    scene.notice('stem-' + bits(s.stems)[0], new Vector3(), true)
    run(1)
    scene.notice('', new Vector3())
    run(1)
    assert.equal(saved.length, 3)
    assert.equal(mask(live()), s.stems)
  }))

test('A lost court grows again within two seconds, and the house remembers the game', () =>
  story(({ run, until, hit, live, saved, root }) => {
    const all = rules.whole(0)
    run(1)
    for (let game = 1; game <= 3; game++) {
      const before = saved.length
      hit('stem-' + slip(rules.initial()))
      const lost = rules.unpack(saved.at(-1))
      assert.ok(rules.lost(lost))
      const took = until(() => mask(live()) !== all && !bits(mask(live())).some(Boolean), 4)
      assert.ok(took < 3, `the end of a game took ${took}`)
      const again = until(() => mask(live()) === all, 3)
      assert.ok(again < 2, `it took ${again} to plant the court again`)
      run(1)
      assert.equal(saved.length, before + 2)
      const s = rules.unpack(saved.at(-1))
      assert.equal(s.stems, all)
      assert.equal(rules.games(s), game)
      assert.ok(root.getObjectByName('Dew').count >= game)
    }
  }))

test('What is still in the air when a court is planted anew falls into the water first', () => {
  const landed = new Set()
  const nothing = () => {}
  const bed = swinging(1, {
    splash: (_, speed, stem) => landed.add(stem.index),
    shed: nothing,
    burst: nothing,
  })
  const all = rules.whole(1)
  bed.reset(all, 0)
  bed.drop(all)
  let t = 0
  const run = (seconds) => {
    for (const end = t + seconds; t < end; t += 1 / 120) bed.tick(1 / 120, t, 0)
  }
  run(0.35)
  const early = landed.size
  bed.plant()
  const high = () => bed.ghosts.filter((s) => !landed.has(s.index)).map((s) => s.curve[1].y)
  const [before, count] = [high(), bed.ghosts.length]
  assert.equal(count, bits(all).length)
  assert.ok(early < count, 'nothing was in the air')
  run(0.15)
  // They never stop half way.
  const now = high()
  assert.ok(!now.length || Math.max(...now) < Math.max(...before) - 0.25)
  run(2.5)
  assert.equal(landed.size, count)
  assert.equal(bed.ghosts.length, 0)
  assert.equal(bed.left, all)
})

test('All three courts can be won, also after leaving at any point, and the night comes once', async () => {
  let s = rules.initial()
  const saved = []
  await story(({ run, hit, scene, live }) => {
    run(0.5)
    for (const [i, move] of path.entries()) {
      hit('stem-' + move)
      s = rules.exchange(s, move).next
      assert.equal(rules.unpack(saved.at(-1)).stems, s.stems)
      if (rules.complete(s)) break
      // Left in the middle of an exchange, it comes back as it was decided.
      if (i % 4 === 1) {
        run(0.4)
        scene.open(saved.at(-1))
        run(0.2)
      } else run(s.stems === rules.whole(s.court) ? 5 : 3)
      assert.equal(mask(live()), s.stems, `after cut ${i}`)
    }
    assert.ok(!saved.at(-1).endsWith('done'))
    run(16)
    assert.ok(saved.at(-1).endsWith(' done'))
    assert.equal(saved.filter((text) => text.endsWith('done')).length, 1)
    run(5)
  }, saved)
  // Closed in the middle of the finale: it is seen again and then kept.
  const again = []
  await story(({ run, scene, root }) => {
    scene.open(saved.at(-2))
    run(5)
    assert.ok(!again.some((text) => text.endsWith('done')))
    assert.ok(root.getObjectByName('Moths'))
    run(9)
    assert.ok(again.at(-1).endsWith(' done'))
  }, again)
})

// All that can be seen, as one solid in the pose of this moment.
function solid(root) {
  root.updateMatrixWorld(true)
  const position = [],
    index = [],
    p = new Vector3()
  root.traverseVisible((m) => {
    if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || !m.geometry.index) return
    if (m.material.visible === false || m.material.isShaderMaterial || m.geometry.isInstancedBufferGeometry)
      return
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

test('Seven views, the tour and the orbit keep their distance from the house and its garden', () =>
  story(({ root, run, scene }) => {
    run(0.2)
    const house = solid(root)
    const views = Object.entries(camera.views)
    assert.equal(views.length, 7)
    for (const court of [0, 1, 2]) {
      hold([1232, 792], court)
      checkTrip(camera, scene.constrainCamera)
      for (const aspect of [0.461, 1, 1.6, 2.16]) {
        const far = (view) => house.closestPointToPoint(eye(view, aspect)).distance
        for (const [name, view] of Object.entries(camera.views)) assert.ok(far(view) > 0.8, name)
        if (court) continue
        let before
        for (let k = 0; k < 384; k++) {
          const view = camera.tour(0.1 * k),
            at = eye(view, aspect)
          assert.ok(far(view) > 0.8, `tour ${k / 10} at ${aspect}: ${far(view).toFixed(2)}`)
          if (before && before.distanceTo(at) > 1e-6) {
            const met = house.raycastFirst(new Ray(before, at.clone().sub(before).normalize()), DoubleSide)
            assert.ok(!met || met.distance > before.distanceTo(at), 'through something at ' + k / 10)
          }
          before = at
        }
        for (let k = 0; k < 120; k++) assert.ok(far(camera.orbit(0.1 * k)) > 1.5)
      }
    }
  }))

test('Touch alone wins the duel, on a phone held either way, across a reload and into a replay', async (t) => {
  hold([1232, 792], 0)
  const a = await expedition(t, id, camera)
  let s = rules.initial()
  // The first game is lost. In a still picture a touch plants the court again.
  await a.touch(hanging(s).get(slip(s)).toArray())
  assert.ok(rules.lost(rules.unpack(await a.state())))
  await a.touch(rooms[0].site(0, 3, 0).toArray())
  s = rules.unpack(await a.state())
  assert.equal(s.stems, rules.whole(0))
  assert.equal(rules.games(s), 1)
  for (const [i, move] of path.entries()) {
    const phone = i < 3 ? phones[2] : i % 6 < 3 ? phones[0] : phones[1]
    hold(phone, s.court)
    if (i >= 3 && i % 3 === 0) await a.resize(...phone)
    if (i === 5) await a.resume()
    await a.touch(hanging(s).get(move).toArray())
    s = rules.exchange(s, move).next
    if (!rules.complete(s)) assert.equal(rules.unpack(await a.state()).stems, s.stems, `touch ${i}`)
  }
  await a.win()
})

test('Tours leave the duel alone. The keyboard finds every stem, also while things move', async (t) => {
  hold([1232, 792], 0)
  const a = await useCamera(t, id, camera.views, 'mantis')
  await a.press('Hummingbird')
  await a.press('Queen of the night')
  assert.equal(await a.state(), '')
  let s = rules.initial()
  for (const [i, move] of path.entries()) {
    if (i === 6) await a.reload()
    const { label } = rules.controls(rules.pack(s)).find((c) => c.id === 'stem-' + move)
    // It has to wait for the answer of the mantis like everybody else.
    const next = rules.exchange(s, move).next
    for (let k = 0; ; k++) {
      assert.ok(k < 60, `cut ${i} was never taken`)
      if (rules.unpack(await a.state()).stems !== s.stems) break
      await a.press(label)
      if (rules.unpack(await a.state()).stems !== s.stems) break
      await a.page.waitForTimeout(150)
    }
    s = next
    if (!rules.complete(s)) assert.equal(rules.unpack(await a.state()).stems, s.stems)
  }
  await a.win()
})
test('The Mantis Court opens in Chromium', async (t) =>
  chromiumStart(t, id, ['Hummingbird', 'Queen of the night']))
