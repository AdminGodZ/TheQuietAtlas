import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Raycaster, Vector2, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { withIsland } from '../art/arcades-of-elsewhere/assembly.mjs'
import { expedition } from './horizon.mjs'
import { board, checkTrip, chromiumStart, screen, useCamera } from './isles.mjs'
import * as rules from '../src/levels/arcades-of-elsewhere/rules.ts'
import * as camera from '../src/levels/arcades-of-elsewhere/tour.ts'
import { gates, squares, tall } from '../src/levels/arcades-of-elsewhere/gates.ts'
import { ground, opening as bay, path as walk } from '../src/levels/arcades-of-elsewhere/walk.ts'
import { elsewhere } from '../src/levels/arcades-of-elsewhere/elsewhere.ts'
import site from '../src/levels/arcades-of-elsewhere/layout.json' with { type: 'json' }

const id = 'arcades-of-elsewhere'
const { opening } = camera
const home = (size) => board(opening, size)
// The picture depends on how the screen is held.
const hold = (width, height) => Object.assign(globalThis, { innerWidth: width, innerHeight: height })
const large = [1232, 792],
  upright = [390, 844],
  lying = [844, 390]
hold(...large)
const apply = (s, move) => (move === 'pedestal' ? rules.lift(s) : rules.pass(s, +move.slice(5)))
const moves = (s) => ['pedestal', ...rules.near(s.at).map((i) => 'arch-' + i)]

// The shortest way to a place where something is true, found by trying.
function search(first, reached) {
  const found = new Map([[rules.pack(first), []]]),
    queue = [first]
  for (const s of queue) {
    const way = found.get(rules.pack(s))
    if (reached(s)) return way
    for (const move of moves(s)) {
      const next = apply(s, move)
      if (next === s || found.has(rules.pack(next))) continue
      found.set(rules.pack(next), [...way, move])
      queue.push(next)
    }
  }
}
const path = search(rules.initial(), rules.complete)
// Everywhere the shortest way leads, and what is done there.
const stops = path.reduce((list, move) => [...list, apply(list.at(-1), move)], [rules.initial()])

// The live scene with its clock in our hands.
const story = (visit, still = false, saved = []) =>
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
      const bird = root.getObjectByName('Peacock')
      return visit({ root, scene, run, hit, saved, bird })
    },
    still,
    (text, done) => saved.push(done ? text + ' done' : text),
  )
function solid(root, include = () => true) {
  root.updateMatrixWorld(true)
  const position = [],
    index = [],
    p = new Vector3()
  root.traverse((m) => {
    if (!m.isMesh || !m.geometry.index || !include(m)) return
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
// Everything built that is there in every world, and nothing that only shines.
const built = (m) => /^Town-31-(?!Fill|Shade)/.test(m.name) || /^Town-31-(?!Fill|Shade)/.test(m.parent?.name)
const eye = ({ target, width, height, yaw, pitch }, aspect) =>
  new Vector3()
    .setFromSphericalCoords(
      (opening.distance * Math.max(height, width / aspect)) /
        Math.max(opening.height, opening.width / aspect),
      Math.PI / 2 - pitch,
      yaw,
    )
    .add(new Vector3(...target))
const middles = (i) => {
  const { at, axis, bays, pitch } = gates[i]
  return Array.from({ length: bays }, (_, k) => {
    const off = (k - (bays - 1) / 2) * pitch
    return [at[0] + (axis === 'x' ? 0 : off), at[1], at[2] + (axis === 'x' ? off : 0)]
  })
}

// Where a finger would aim for something: somewhere on it that nothing else is
// in front of. Asked of the scene itself, through the lens of the game.
function aims(root, s, [width, height]) {
  const size = { width, height }
  hold(width, height)
  const boxes = []
  root.traverseVisible((m) => m.name === 'Pick volume' && boxes.push(m))
  const from = eye(home(size), width / height)
  const ray = new Raycaster()
  const first = (point) => {
    ray.set(from, new Vector3(...point).sub(from).normalize())
    return ray.intersectObjects(boxes, false)[0]?.object.userData.action
  }
  const places = {}
  for (const i of rules.near(s.at)) {
    places['arch-' + i] = middles(i).flatMap(([x, y, z]) =>
      [0.5, 0.3, 0.7, 0.1].map((h) => [x, y + h * tall, z]),
    )
  }
  if (rules.pedestals[s.world] === s.at) {
    const { plinth, y } = squares[s.at]
    places.pedestal = [0.95, 0.7, 1.3].map((h) => [plinth[0], y + h, plinth[1]])
  }
  const { stand, y } = squares[s.at]
  places.bird = [1.15, 0.8, 1.6].map((h) => [stand[0], y + h, stand[1]])
  return Object.fromEntries(
    Object.entries(places).map(([key, points]) => {
      const inside = (p) => {
        const [x, y] = screen(p, size, opening, home(size))
        return x > 8 && x < width - 8 && y > 8 && y < height - 8
      }
      return [key, points.find((p) => inside(p) && first(p) === key)]
    }),
  )
}

test('Every arch leads from one square to the next, wide enough to walk through, and low ones are low', () =>
  story(({ root }) => {
    const town = solid(root, built)
    const back = 1.7
    for (const [i, { a, b, low }] of rules.arches.entries()) {
      for (const [x, y, z] of middles(i)) {
        const up = town.raycastFirst(new Ray(new Vector3(x, y + 0.3, z), new Vector3(0, 1, 0)), DoubleSide)
        const free = up.point.y - y
        if (low) assert.ok(free > 1.15 && free < back - 0.25, `arch ${i} is ${free} high`)
        else assert.ok(free > back + 0.6, `arch ${i} is only ${free} high`)
      }
      for (const [at, to] of [
        [a, b],
        [b, a],
      ]) {
        const way = walk(i, at, new Vector2(...squares[at].stand))
        const p = new Vector2(),
          last = new Vector2(...squares[at].stand)
        way.place(way.long, p)
        assert.ok(p.distanceTo(new Vector2(...squares[to].stand)) < 0.01)
        // Between the pillars, not through them.
        way.place(way.gate, p)
        assert.ok(p.distanceTo(bay(i, last, new Vector2(...squares[to].stand))) < 0.1)
        let height = squares[at].y
        for (let s = 0; s <= way.long; s += 0.05) {
          way.place(s, p)
          const y = ground(p.x, p.y)
          assert.ok(Math.abs(y - height) < 0.42, `a step too high under arch ${i}`)
          height = y
          // Knee and breast stay clear of walls, trees and the fountain.
          for (const h of [0.45, 0.95]) {
            const near = town.closestPointToPoint(new Vector3(p.x, y + h, p.y))
            assert.ok(near.distance > 0.16, `arch ${i} from ${at}: something is in the way at ${p.toArray()}`)
          }
        }
        assert.ok(Math.abs(height - squares[to].y) < 0.01)
      }
    }
  }))

test('A picture in an arch is the world behind it, from this side and from the other', () => {
  const places = elsewhere()
  const { route, gate, here, tide } = places.uniforms
  const table = (stage) =>
    gates.map((_, k) =>
      Array.from({ length: 5 }, (_, w) => {
        const n = (stage * 12 + k) * 5 + w
        return route.value[n >> 2].getComponent(n & 3)
      }),
    )
  for (const s of stops.slice(0, 40)) {
    places.show(s)
    places.draw(eye(opening.playView, 1.6))
    assert.equal(here.value, s.world)
    const rows = table(0)
    for (const i of rules.near(s.at)) {
      const { at, axis } = gates[i]
      const k = gate.value.findIndex(
        (g) =>
          g.x === +(axis === 'x') &&
          Math.abs(g.z - at[axis === 'x' ? 0 : 2]) < 1e-6 &&
          Math.abs(g.w - (axis === 'x' ? -at[2] : at[0])) < 1e-6,
      )
      const ahead = rules.behind(i, s.at, s.world)
      // Walled up looks walled up. Open shows the other world, or this one from behind.
      assert.equal(rows[k][s.world] < 0, ahead < 0)
      if (ahead >= 0) assert.ok([ahead, s.world].includes(rows[k][s.world]))
    }
    const next = apply(
      s,
      moves(s).find((m) => m !== 'pedestal' && apply(s, m) !== s),
    )
    places.cross(next, 0, 0)
    places.draw(eye(opening.playView, 1.6))
    assert.ok(places.flowing && tide.value.w === next.world)
    assert.deepEqual(table(0), rows)
  }
})

test('Whatever can be done now can be touched, on every square and on a phone held either way', () =>
  story(({ root, scene, run }) => {
    const seen = new Set()
    for (const s of stops) {
      if (seen.has(s.at + ' ' + s.world)) continue
      seen.add(s.at + ' ' + s.world)
      scene.open(rules.pack(s))
      run(0.02)
      for (const [width, height] of [upright, lying, large]) {
        const size = { width, height },
          list = Object.entries(aims(root, s, [width, height]))
        for (const [key, p] of list) assert.ok(p, `${key} cannot be reached from square ${s.at} at ${width}`)
        const spots = list.map(([, p]) => screen(p, size, opening, home(size)))
        for (const [i, [x, y]] of spots.entries())
          for (const [j, [a, b]] of spots.slice(0, i).entries())
            assert.ok(
              Math.hypot(a - x, b - y) >= (list[i][0] === 'bird' ? 30 : 34),
              `${list[i][0]} and ${list[j][0]} are too close on square ${s.at} at ${width}`,
            )
      }
    }
    assert.ok(seen.size > 20)
    hold(...large)
  }))

test('The peacock walks without a jump, keeps to the ground, and stands where it should', () =>
  story(({ run, hit, bird, saved }) => {
    run(0.5)
    let s = rules.initial()
    const last = bird.position.clone()
    let far = 0,
      moved = ''
    const watch = () => {
      const p = bird.position
      const step = Math.hypot(p.x - last.x, p.z - last.z)
      far = Math.max(far, step)
      assert.ok(step < 0.22, 'it jumps ' + step + ' in ' + moved)
      const high = p.y - ground(p.x, p.z)
      assert.ok(high > -0.75 && high < 0.45, 'it hangs in the air by ' + high)
      last.copy(p)
    }
    for (const [i, move] of path.slice(0, 24).entries()) {
      hit(move)
      moved = i + ' ' + move
      s = apply(s, move)
      assert.equal(saved.at(-1), rules.pack(s))
      // Sometimes several wishes at once.
      if (i % 5 > 1) run(3.4, watch)
    }
    run(12, watch)
    assert.ok(far > 0.02)
    const { stand, y } = squares[s.at]
    assert.ok(Math.hypot(last.x - stand[0], last.z - stand[1]) < 0.02 && Math.abs(last.y - y) < 0.1)
  }))

test('Walled up, too low or too far: it shows why, and nothing changes', () =>
  story(({ run, hit, bird, saved, scene, root }) => {
    // Somewhere with a light on the back before a low arch that is open.
    const s = (() => {
      const way = search(
        rules.initial(),
        (s) =>
          rules.load(s) >= 0 &&
          rules.near(s.at).some((i) => rules.arches[i].low && rules.behind(i, s.at, s.world) >= 0),
      )
      return way.reduce(apply, rules.initial())
    })()
    const low = rules.near(s.at).find((i) => rules.arches[i].low && rules.behind(i, s.at, s.world) >= 0)
    scene.open(rules.pack(s))
    run(0.5)
    const { stand } = squares[s.at]
    const light = root.getObjectByName('Light ' + rules.load(s))
    const stone = solid(root, built)
    hit('arch-' + low)
    let near = 9,
      touch = 9
    run(3.2, () => {
      const door = bay(low, new Vector2(...stand), new Vector2(...stand))
      near = Math.min(near, Math.hypot(bird.position.x - door.x, bird.position.z - door.y))
      touch = Math.min(touch, stone.closestPointToPoint(light.position).distance)
    })
    assert.ok(near < 0.75, 'it does not go up to the arch')
    // A light is this big. It knocks on the stone and does not go into it.
    assert.ok(touch < 0.42 && touch > 0.12, 'the light is ' + touch + ' from the stone')
    run(1)
    assert.ok(Math.hypot(bird.position.x - stand[0], bird.position.z - stand[1]) < 0.02)
    // Every other thing that cannot be done now.
    for (const move of [...rules.arches.map((_, i) => 'arch-' + i), 'pedestal', 'bird'])
      if (!moves(s).includes(move) || apply(s, move) === s) hit(move)
    for (const { id } of rules.controls('')) if (!/^(arch|pedestal)/.test(id)) hit(id)
    run(3)
    assert.deepEqual(saved, [])
    // A wish in the middle of a refusal is granted at once.
    hit('arch-' + low)
    run(0.7)
    const open = moves(s).find((m) => m !== 'pedestal' && apply(s, m) !== s)
    hit(open)
    run(4)
    assert.deepEqual(saved, [rules.pack(apply(s, open))])
    const there = squares[apply(s, open).at].stand
    assert.ok(Math.hypot(bird.position.x - there[0], bird.position.z - there[1]) < 0.02)
  }))

test('The whole way can be walked, left at any point, and ends with all worlds at once', async () => {
  const saved = []
  let s = rules.initial()
  await story(
    ({ run, hit, scene, root }) => {
      for (const [i, move] of path.entries()) {
        hit(move)
        s = apply(s, move)
        assert.equal(saved.at(-1), rules.pack(s), 'step ' + i)
        if (i % 9 === 8) run(20, undefined, 30)
        if (i !== 20) continue
        scene.open(rules.pack(s))
        run(0.5)
      }
      assert.ok(rules.complete(s))
      const parted = () => {
        let r = 0
        root.traverse((m) => (r = m.material?.uniforms?.parted?.value ?? r))
        return r
      }
      run(3)
      assert.equal(parted(), 0)
      run(20, undefined, 30)
      assert.ok(parted() > 400)
      assert.equal(saved.at(-1), rules.pack(s, true) + ' done')
      assert.equal(saved.filter((text) => text.endsWith('done')).length, 1)
    },
    false,
    saved,
  )
  // Closed in the middle of the ending: it plays again and is then kept.
  const again = []
  await story(
    ({ run, scene }) => {
      scene.open(rules.pack(s))
      run(5)
      assert.ok(!again.some((text) => text.endsWith('done')))
      run(6)
      assert.equal(again.at(-1), rules.pack(s, true) + ' done')
      scene.open('')
      run(1)
      assert.equal(again.at(-1), rules.pack(s, true) + ' done')
    },
    false,
    again,
  )
})

test('Without motion every wish is fulfilled at once', () =>
  story(({ run, hit, bird, saved }) => {
    let s = rules.initial()
    for (const move of path) {
      hit(move)
      s = apply(s, move)
      run(1 / 60)
      const { stand } = squares[s.at]
      if (!rules.complete(s))
        assert.ok(Math.hypot(bird.position.x - stand[0], bird.position.z - stand[1]) < 0.001)
    }
    run(0.1)
    assert.equal(saved.at(-1), rules.pack(s, true) + ' done')
    assert.deepEqual(
      [bird.position.x, bird.position.z].map((n) => +n.toFixed(3)),
      [site.perch[0], site.perch[2]],
    )
  }, true))

test('Seven views, the tour and the orbit keep their distance from every wall', () =>
  story(({ root, scene }) => {
    checkTrip(camera, scene.constrainCamera)
    const town = solid(
      root,
      (m) =>
        /^(Town|Train)-\d+-(?!Fill|Shade)/.test(m.name) ||
        /^(Town|Train)-\d+-(?!Fill|Shade)/.test(m.parent?.name),
    )
    for (const aspect of [0.461, 1, 1.6, 2.16]) {
      hold(800 * aspect, 800)
      const far = (view) => town.closestPointToPoint(eye(view, aspect)).distance
      for (const [name, view] of Object.entries(camera.views))
        assert.ok(far(view) > 0.5, `${name} ${aspect}: ${far(view)}`)
      let before
      for (let k = 0; k < 384; k++) {
        const view = camera.tour(0.1 * k),
          at = eye(view, aspect)
        assert.ok(far(view) > 0.6, 'tour ' + k / 10)
        if (before && before.distanceTo(at) > 1e-6) {
          const hit = town.raycastFirst(new Ray(before, at.clone().sub(before).normalize()), DoubleSide)
          assert.ok(!hit || hit.distance > before.distanceTo(at), 'through a wall at ' + k / 10)
        }
        before = at
      }
      for (let k = 0; k < 120; k++) assert.ok(far(camera.orbit(0.1 * k)) > 1)
    }
    hold(...large)
  }))

test('Touch alone finds the way, on a phone held either way, across a reload and into a replay', async (t) => {
  // The scene in Node says where to aim, the game in the browser has to agree.
  const sizes = [large, upright, lying]
  const turn = (i) => (i < 6 ? 0 : i < 40 ? 1 : 2)
  const targets = await story(({ root, scene, run }) =>
    path.map((move, i) => {
      scene.open(rules.pack(stops[i]))
      run(0.02)
      return aims(root, stops[i], sizes[turn(i)])[move]
    }),
  )
  hold(...large)
  const a = await expedition(t, id, camera)
  for (const [i] of path.entries()) {
    if (i && turn(i) !== turn(i - 1)) {
      hold(...sizes[turn(i)])
      await a.resize(...sizes[turn(i)])
    }
    if (i === 25) await a.resume()
    await a.touch(targets[i])
    if (i % 6 === 0 || i > 70) {
      const next = stops[i + 1]
      if (!rules.complete(next)) assert.equal(await a.state(), rules.pack(next), `touch ${i}: ${path[i]}`)
    }
  }
  await a.win()
})

test('Tours change nothing. The keyboard finds every toy and every step, also while things move', async (t) => {
  const a = await useCamera(t, id, camera.views, 'arcades')
  for (const { id, label } of rules.controls('')) if (!/^(arch|pedestal)/.test(id)) await a.press(label)
  assert.equal(await a.state(), '')
  // The page asks once, when it opens, whether things may move.
  const moving = async (reducedMotion) => {
    await a.page.emulateMedia({ reducedMotion })
    await a.reload()
  }
  await moving('reduce')
  let s = rules.initial()
  for (const [i, move] of path.entries()) {
    if (i === 8) await moving('no-preference')
    if (i === 14) await moving('reduce')
    await a.press(rules.controls(rules.pack(s)).find((c) => c.id === move).label)
    s = apply(s, move)
    if (i % 6 === 0) assert.equal(await a.state(), rules.pack(s))
  }
  await a.win()
})
test('The Arcades of Elsewhere open in Chromium', async (t) =>
  chromiumStart(t, id, ['Train on the viaduct', 'Fountain', 'Peacock']))
