import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { withIsland } from '../art/modelmakers-isle/assembly.mjs'
import { expedition } from './horizon.mjs'
import { board, checkTrip, chromiumStart, screen, useCamera } from './isles.mjs'
import * as rules from '../src/levels/modelmakers-isle/rules.ts'
import * as camera from '../src/levels/modelmakers-isle/tour.ts'
import layout from '../src/levels/modelmakers-isle/layout.json' with { type: 'json' }
import { deeper, times } from '../src/levels/modelmakers-isle/heart.ts'

const id = 'modelmakers-isle'
const { opening } = camera
const { bench, candle, giant, glass, pack, places, shut, spent, things } = rules

const apply = (s, move) => (move === 'cover' ? rules.cover(s) : rules.put(s, ...move))
const every = ['cover', ...things.flatMap((_, i) => places.map((_, j) => [i, j]))]
// The shortest story, found by trying.
function search() {
  const found = new Map([[pack(rules.initial()), []]]),
    queue = [rules.initial()]
  for (const s of queue) {
    const path = found.get(pack(s))
    if (rules.complete(s)) return { path, states: queue }
    for (const move of every) {
      const next = apply(s, move)
      if (found.has(pack(next))) continue
      found.set(pack(next), [...path, move])
      queue.push(next)
    }
  }
}
const { path, states } = search()
const movable = (s, i) => s.at[i] !== shut && s.at[i] !== spent && !(i === glass && s.covered)

const eye = ({ target, width, height, yaw, pitch }, aspect) =>
  new Vector3()
    .setFromSphericalCoords(
      (opening.distance * Math.max(height, width / aspect)) /
        Math.max(opening.height, opening.width / aspect),
      Math.PI / 2 - pitch,
      yaw,
    )
    .add(new Vector3(...target))

// The live scene with its clock in our hands, seen as a player sees it.
const story = (visit, saved = [], still = false) =>
  withIsland(
    (root, scene) => {
      const { game, p, world } = globalThis.maker
      world.camera.copy(eye(opening.playView, 1.6))
      world.target.set(...opening.playView.target)
      let t = 0
      const run = (seconds, each = () => {}, hz = 60) => {
        for (let i = 0; i < Math.ceil(seconds * hz); i++) {
          t += 1 / hz
          scene.animate(t, 1 / hz)
          each()
        }
        root.updateMatrixWorld(true)
      }
      // Lets everything finish that is under way.
      const rest = () => {
        let n = 0
        while (!game.idle && n++ < 1800) run(1 / 60)
        assert.ok(game.idle, 'something never ends')
        run(0.5)
      }
      const hit = (key) => scene.hit(key, new Vector3())
      const act = (move) => {
        if (move === 'cover') return hit('cover')
        hit('thing-' + move[0])
        hit('place-' + move[1])
      }
      return visit({ root, scene, game, p, world, run, rest, hit, act, saved })
    },
    still,
    (text, done) => saved.push(done ? text + ' done' : text),
  )
const middle = (game, i) => game.hand.seen[i].at.clone().setY(game.hand.seen[i].at.y + tall[i] / 2)
const { glass: cup, teapot: pot, candle: wax, biscuit: bun, ruler: stick } = layout.things
const tall = [cup.height, 0.08, pot.height, wax.height, bun.height, stick.size[1]]

test('What stands in the model stands on the island, and everything is far enough apart for a thumb', () =>
  story(
    ({ game, scene }) => {
      const sizes = [
        [390, 844],
        [844, 390],
        [1232, 792],
      ].map(([width, height]) => ({ width, height }))
      const seen = new Set()
      for (const s of states) {
        // One example is enough of every giant at every place, and of every set of things on the bench.
        const kinds = [
          things.map((_, i) => +(s.at[i] === bench && movable(s, i))).join(''),
          ...s.at.flatMap((at, i) => (giant(at) ? [i + ' ' + at] : [])),
        ]
        if (kinds.every((k) => seen.has(k))) continue
        for (const k of kinds) seen.add(k)
        scene.open(pack(s))
        for (const [i, at] of s.at.entries()) {
          if (!giant(at)) continue
          const small = game.hand.seen[i].at,
            large = deeper(small.clone(), -1)
          assert.ok(large.y > 1 && large.distanceTo(small) > 3, 'no giant ' + things[i])
          assert.ok(Math.abs(deeper(large).distanceTo(small)) < 1e-9)
          // Its ring on the ground is where the rules have it.
          assert.ok(small.distanceTo(game.middle(at, i)) * times < 3, things[i] + ' far from ' + places[at])
        }
        for (const size of sizes) {
          const at = (p) => screen(p.toArray(), size, opening, board(opening, size))
          const spots = [
            ...places.flatMap((name, j) => (j === bench ? [] : [[name, at(game.middle(j, candle)), j]])),
            ...things.flatMap((name, i) =>
              movable(s, i) && s.at[i] === bench ? [[name, at(middle(game, i)), -1]] : [],
            ),
          ]
          for (const [n, [name, [x, y]]] of spots.entries()) {
            assert.ok(
              x > 12 && x < size.width - 12 && y > 12 && y < size.height - 12,
              `${name} is out of the picture at ${size.width}`,
            )
            for (const [other, [a, b]] of spots.slice(0, n)) {
              const far = Math.hypot(a - x, b - y)
              assert.ok(far >= 32, `${name} and ${other} are ${far.toFixed(0)} px apart at ${size.width}`)
            }
          }
        }
      }
    },
    [],
    true,
  ))

test('The whole story plays through, survives being left, and ends in the evening', async () => {
  let s = rules.initial()
  const saved = []
  await story(({ p, run, rest, act, scene, game }) => {
    for (const [n, move] of path.entries()) {
      act(move)
      s = apply(s, move)
      assert.equal(saved.at(-1), pack(s), 'after ' + move)
      if (n === 4 || n === 8) {
        // Left in the middle of a scene, everything stands where it was decided.
        run(0.7)
        scene.open(pack(s))
      } else if (n % 2) rest()
      else run(0.4)
      assert.deepEqual(game.state, s)
    }
    assert.ok(rules.complete(s))
    rest()
    assert.equal(saved.at(-1), pack(s))
    run(11)
    assert.equal(saved.at(-1), pack(s, true) + ' done')
    assert.equal(saved.filter((text) => text.endsWith('done')).length, 1)
    // The boat has put out to sea.
    assert.ok(p.crew.skipper.getWorldPosition(new Vector3()).distanceTo(new Vector3(7.5, 0, 2)) > 9)
  }, saved)
  // Closed in the middle of the evening: it falls again and is then kept.
  const again = []
  await story(({ run, scene }) => {
    scene.open(pack(s))
    run(5)
    assert.ok(!again.some((text) => text.endsWith('done')))
    run(6)
    assert.equal(again.at(-1), pack(s, true) + ' done')
  }, again)
})

test('When only the teapot is left, the boat runs into its chain until somebody lifts it', () =>
  story(({ scene, game, p, run, rest, hit, act }) => {
    const { boat } = p.crew
    // How far the boat moves along the dock, and how far the giant leans over.
    const watch = (seconds) => {
      const z = [Infinity, -Infinity]
      let lean = 0
      run(seconds, () => {
        z[0] = Math.min(z[0], boat.position.z)
        z[1] = Math.max(z[1], boat.position.z)
        lean = Math.max(lean, 2 * Math.acos(Math.min(1, Math.abs(p.things[2].root.quaternion.w))))
      })
      return { way: z[1] - z[0], front: z[1], back: z[0], lean }
    }
    // Without the bridge it only pulls a little, because there is more to be done.
    scene.open('mmb8b7840')
    run(2)
    assert.ok(watch(11).way < 0.16)
    act([5, 9])
    rest()
    const live = watch(11)
    scene.open('mmb8b7849')
    const loaded = watch(11)
    const { afloat, length } = layout.boat
    for (const { way, back, front, lean } of [live, loaded]) {
      assert.ok(way > 0.4, 'the boat hardly moves: ' + way.toFixed(2))
      assert.ok(lean > 0.03, 'the teapot does not feel it')
      assert.ok(back - length / 2 > layout.dock.z[0], 'through the wall')
      assert.ok(front < afloat[2] + 0.7)
    }
    // In the hand it holds nobody back, and back on the chain it does again.
    hit('thing-2')
    run(3)
    assert.ok(watch(8).way < 0.1)
    hit('thing-2')
    rest()
    assert.ok(watch(11).way > 0.4)
    act([2, bench])
    rest()
    assert.ok(rules.complete(game.state) && watch(11).way > 3, 'the boat does not sail')
  }))

test('A place that will not do costs nothing: the thing comes back to where it was', () =>
  story(({ scene, game, rest, act, saved }) => {
    const seen = new Set()
    let tried = 0
    for (const s of states) {
      if (rules.complete(s)) continue
      for (const [i, j] of every.slice(1)) {
        if (!movable(s, i) || !rules.refuses(s, i, j)) continue
        // One example of every way to be refused is enough.
        const kind = [
          i,
          j,
          s.at[i] === j,
          giant(s.at[i]),
          s.at.indexOf(j),
          rules.gull(s) && j === rules.tower,
        ].join()
        if (seen.has(kind)) continue
        seen.add(kind)
        if (seen.size % 3 && s.at[i] !== j) continue
        tried++
        saved.length = 0
        scene.open(pack(s))
        const before = game.hand.seen.map((one) => one.at.clone())
        act([i, j])
        rest()
        assert.deepEqual(game.state, s)
        assert.deepEqual(saved, [])
        for (const [n, one] of game.hand.seen.entries())
          assert.ok(
            one.at.distanceTo(before[n]) < 0.01,
            `${things[n]} strayed after ${things[i]}, ${places[j]}`,
          )
      }
    }
    assert.ok(tried > 20, tried + ' ways')
  }))

test('A hand that never waits leaves everything where the rules have it', () =>
  story(({ game, run, rest, hit, saved, scene }) => {
    let s = rules.initial(),
      seed = 7
    const dice = (n) => (seed = (seed * 48271) % 2147483647) % n
    for (let n = 0; n < 160; n++) {
      const i = dice(6)
      if (movable(s, i)) {
        hit('thing-' + i)
        const held = game.held
        run(0.1 * dice(9))
        const j = dice(10)
        hit('place-' + j)
        if (held === i) s = rules.put(s, i, j)
      } else hit(['cover', 'gull', 'keeper', 'skipper', 'tortoise'][dice(5)])
      if (dice(9) === 0) hit('cover')
      s = game.state
      if (rules.complete(s)) {
        scene.open('')
        s = rules.initial()
      }
      run(0.1 * dice(5))
    }
    rest()
    assert.equal(saved.at(-1), pack(game.state))
    s = game.state
    const at = game.hand.seen.map((one) => one.at.clone())
    scene.open(pack(s))
    for (const [n, one] of game.hand.seen.entries())
      if (s.at[n] !== spent && s.at[n] !== shut) assert.ok(one.at.distanceTo(at[n]) < 0.01, things[n])
  }))

// All that can be seen of the island and of the model on it, as one solid.
function solid(root) {
  root.updateMatrixWorld(true)
  const position = [],
    index = [],
    p = new Vector3()
  root.traverseVisible((m) => {
    const g = m.geometry
    if (!m.isMesh || !g.index || !g.attributes.nest || m.material.isShaderMaterial) return
    if (m.name === 'Shade' || m.material.name === 'Water') return
    // Plainer copies lie on top of the full ones, and grass is thin air.
    for (let n = 0; n < g.instanceCount; n++) {
      const level = g.attributes.nest.getX(n)
      if (level > 1) continue
      const first = position.length / 3
      for (let i = 0; i < g.attributes.position.count; i++) {
        deeper(m.getVertexPosition(i, p).applyMatrix4(m.matrixWorld), level)
        position.push(p.x, p.y, p.z)
      }
      for (const i of g.index.array) index.push(first + i)
    }
  })
  const all = new BufferGeometry()
  all.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  all.setIndex(index)
  return new MeshBVH(all, { indirect: true, maxDepth: 60 })
}

test('The views, the orbit and the dive into the model pass through nothing, whatever stands around', () =>
  story(({ root, scene }) => {
    checkTrip(camera, scene.constrainCamera)
    // At the start, with the teapot in the dock, with everything outside at once.
    for (const state of ['', 'mm80b7000', 'mm85b7869']) {
      if (state) assert.ok(rules.valid(state), state)
      scene.open(state)
      const all = solid(root)
      for (const aspect of [0.461, 1, 1.6, 2.16]) {
        const far = (view) => all.closestPointToPoint(eye(view, aspect)).distance
        for (const [name, view] of Object.entries({ ...camera.views, twins: camera.twins }))
          assert.ok(far(view) > 0.4, name + ' at ' + aspect)
        let before
        for (let k = 0; k < 768; k++) {
          const t = 0.05 * k,
            view = camera.tour(t),
            at = eye(view, aspect),
            // Close to the model everything is smaller, distances as well.
            near = 0.4 * Math.min(1, view.height / 3)
          assert.ok(far(view) > near, `tour at ${t.toFixed(1)} s, ${far(view).toFixed(2)}`)
          const jump = t >= camera.turning && t - 0.05 < camera.turning
          if (before && !jump && before.distanceTo(at) > 1e-6) {
            const hit = all.raycastFirst(new Ray(before, at.clone().sub(before).normalize()), DoubleSide)
            assert.ok(!hit || hit.distance > before.distanceTo(at), 'through something at ' + t.toFixed(1))
          }
          before = at
        }
        for (let k = 0; k < 120; k++) assert.ok(far(camera.orbit(0.1 * k)) > 1.5)
      }
    }
  }))

test('The tour ends in the model as it began on the island, and changes over where only the roof is seen', () => {
  const first = camera.tour(0),
    last = camera.tour(38.4 - 1e-7)
  for (const k of ['width', 'height', 'yaw', 'pitch']) {
    assert.ok(Math.abs(first[k] - opening[k]) < 1e-9, k)
    assert.ok(Math.abs(last[k] - opening[k]) < 1e-4, k)
  }
  assert.ok(new Vector3(...last.target).distanceTo(new Vector3(...opening.target)) < 1e-4)
  const before = camera.tour(camera.turning - 1e-7),
    after = camera.tour(camera.turning)
  assert.ok(Math.abs(before.width * times - after.width) < 1e-4)
  assert.ok(deeper(new Vector3(...after.target)).distanceTo(new Vector3(...before.target)) < 1e-5)
})

// Where a finger has to go for every move, taken from the scene itself.
async function fingers() {
  const list = []
  await story(
    ({ game, scene }) => {
      let s = rules.initial()
      for (const move of path) {
        const [i, j] = move === 'cover' ? [glass, -1] : move
        const from = middle(game, i).toArray()
        // Two taps: the thing, and then its place or the candle it goes over.
        const place = j > bench && game.middle(j, i).toArray()
        const wick = middle(game, candle).toArray()
        s = apply(s, move)
        scene.open(pack(s))
        list.push([from, j < 0 ? wick : place || middle(game, i).toArray()])
      }
    },
    [],
    true,
  )
  return list
}

test('Touch alone tells the story, on a phone held either way, across a reload and into a replay', async (t) => {
  const taps = await fingers()
  const a = await expedition(t, id, camera)
  let s = rules.initial()
  for (const [n, move] of path.entries()) {
    if (n === 1) await a.resize(390, 844)
    if (n === 4) {
      await a.resume()
      assert.equal(await a.state(), pack(s))
    }
    if (n === 6) await a.resize(844, 390)
    for (const at of taps[n]) await a.touch(at)
    s = apply(s, move)
    if (!rules.complete(s)) assert.equal(await a.state(), pack(s), `touch ${n}: ${move}`)
  }
  await a.win()
})

test('Things can be pulled across as well, and one that is let go in the air returns', async (t) => {
  const pulls = await fingers()
  const a = await expedition(t, id, camera)
  const pull = async ([from, to], lift = 0) => {
    const [x, y] = a.aim(from),
      [u, v] = a.aim(to)
    await a.page.mouse.move(x, y)
    await a.page.mouse.down()
    await a.page.mouse.move((x + u) / 2, (y + v) / 2, { steps: 4 })
    await a.page.mouse.move(u, v - lift, { steps: 4 })
    await a.page.mouse.up()
    await a.frame()
  }
  let s = rules.initial()
  // High up in the sky there is no place for anything.
  await pull(pulls[0], 400)
  assert.equal(await a.state(), '')
  for (const [n, move] of path.slice(0, 5).entries()) {
    if (n === 2) await a.resize(390, 844)
    if (n === 4) await a.resize(844, 390)
    await pull(pulls[n])
    s = apply(s, move)
    assert.equal(await a.state(), pack(s), `pull ${n}: ${move}`)
  }
})

test('Tours leave the story alone. The keyboard finds everybody and every place, also while things move', async (t) => {
  const a = await useCamera(t, id, camera.views, 'isle')
  let s = rules.initial()
  const label = (what) => rules.controls(pack(s)).find((c) => c.id === what).label
  for (const who of ['tortoise', 'gull', 'skipper', 'keeper', 'place-7']) await a.press(label(who))
  assert.equal(await a.state(), '')
  for (const [n, move] of path.entries()) {
    if (n === 5) await a.reload()
    for (const what of move === 'cover' ? ['cover'] : ['thing-' + move[0], 'place-' + move[1]])
      await a.press(label(what))
    s = apply(s, move)
    if (!rules.complete(s)) assert.equal(await a.state(), pack(s), `key ${n}: ${move}`)
  }
  await a.win()
})
test("The Modelmaker's Isle opens in Chromium", async (t) =>
  chromiumStart(t, id, ['Gull', 'Modelmaker', 'In the model: over the well']))
