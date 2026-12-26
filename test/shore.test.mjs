import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { withIsland } from '../art/fourth-shore/assembly.mjs'
import { expedition } from './horizon.mjs'
import { board, checkTrip, chromiumStart, screen, useCamera } from './isles.mjs'
import * as rules from '../src/levels/fourth-shore/rules.ts'
import * as camera from '../src/levels/fourth-shore/tour.ts'
import { chord, cut, layers, moor, pass, sliceAt } from '../src/levels/fourth-shore/space.ts'
import { grown, lit } from '../src/levels/fourth-shore/places.ts'
import { swing } from '../src/levels/fourth-shore/swing.ts'
import { play } from '../src/levels/fourth-shore/play.ts'

const id = 'fourth-shore'
const { acts, along, cells, turn, views } = rules

const near = (a, b, text, far = 1e-6) => assert.ok(Math.abs(a - b) < far, `${text}: ${a} and ${b}`)
const reach = [0.5, 0.5, 0.5]
const middle = (c) => [0, 1, 2].map((axis) => along(c, axis) + 0.5)
const range = (n) => Array.from({ length: n }, (_, i) => i)
const main = (s) => layers(s).find((l) => l.n === 0)

test('a whole turn ends exactly in the picture of the next view', () => {
  for (let view = 0; view < views.length; view++)
    for (const turning of [0, 1])
      for (const at of [0, 31, 62, 93, 124]) {
        const end = sliceAt({ at, view }, turning, Math.PI / 2)
        const rest = sliceAt(turn({ act: 0, at, lanterns: [], view }, turning), 0, 0)
        for (const way of ['across', 'into'])
          for (let i = 0; i < 3; i++) near(end[way][i], rest[way][i], `view ${view}, turn ${turning}, ${way}`)
      }
})

test('a slice shows as much of the island as the slanted line crosses', () => {
  for (const angle of [0, 0.2, 0.5, Math.PI / 4, 1.1, 1.5]) {
    const s = sliceAt({ at: 62, view: 0 }, 0, angle)
    const all = main(s)
    let area = 0
    for (let c = 0; c < cells; c++) {
      const part = cut(s, all, middle(c), reach)
      if (part) area += 4 * part[1] * part[3]
    }
    // The cells fill the slice without a gap and without lying over each other.
    near(area, 4 * all.half[0] * all.half[1], `angle ${angle}`)
    // Through the very middle, the island is as wide as a square at that slant.
    near(all.half[0], 2.5 / Math.max(Math.cos(angle), Math.sin(angle)), `width at ${angle}`)
  }
})

test('the traveller stays in its cell while the island turns', () => {
  for (const at of [2, 57, 118])
    for (let angle = 0; angle <= 1.57; angle += 0.157)
      for (const turning of [0, 1]) {
        const s = sliceAt({ at, view: 3 }, turning, angle)
        assert.deepEqual(
          pass(s, main(s), middle(at)).map((v) => Math.round(v * 1e6) + 0),
          [0, 0, 0],
        )
      }
  assert.equal(chord([0.5, 0.5, 0.5], [1, 0, 0], [0, 1, 0], [2, 2, 2], [3, 3, 3]), null)
})

test('every wall of the puzzle is a planter, and nothing tall hides an open cell', () => {
  acts.forEach((act, i) => {
    const things = grown(i)
    const at = (t) => t.at.reduce((sum, v, axis) => sum + Math.floor(v) * 5 ** axis, 0)
    const blocks = things.filter((t) => ['Planter', 'Basin'].includes(t.name)).map(at)
    assert.deepEqual(
      blocks.sort((a, b) => a - b),
      act.walls.flatMap((w, c) => (w ? [c] : [])),
    )
    for (const tree of things.filter((t) => t.name.endsWith('Tree')))
      for (const axis of [0, 1, 2])
        if (Math.floor(tree.at[axis]) < 4) assert.ok(act.walls[at(tree) + 5 ** axis], 'a tree hides a cell')
    // A seal shines once a lantern stands on it.
    const [first, ...rest] = act.seals
    const lanterns = [first, ...act.lanterns.filter((c) => !act.seals.includes(c)).slice(1)]
    const moving = lit(i, lanterns.map(middle))
    assert.deepEqual(moving.filter((t) => t.name === 'Lantern').map(at), lanterns)
    assert.deepEqual(
      moving.filter((t) => t.name === 'Seal').map((t) => [at(t), t.glow]),
      [[first, 1], ...rest.map((c) => [c, 0])],
    )
  })
})

test('no stair and no wall comes loose while the island turns', () => {
  const outer = grown(0).filter((t) => t.reach && t.at.some((v) => v < 0 || v > 5))
  let kept = 0
  for (const at of [2, 57, 62, 118])
    for (let view = 0; view < views.length; view++)
      for (const turning of [0, 1])
        for (const angle of [0, 0.2, 0.5, 0.8, 1.1, 1.4]) {
          const s = sliceAt({ at, view }, turning, angle),
            l = main(s)
          for (const thing of outer) {
            const seen = cut(s, l, thing.at, thing.reach)
            if (!seen) continue
            for (const axis of [0, 1]) {
              const [middle, half] = [seen[2 * axis], seen[2 * axis + 1]]
              const to = moor(l, axis, middle, half, 0.99)
              if (!angle) near(to, middle, thing.name + ' at rest')
              else if (to !== middle) kept++
              assert.ok(Math.abs(to - l.middle[axis]) - half <= l.half[axis] + 0.991, thing.name)
            }
          }
        }
  assert.ok(kept)
})

test('a turn can be held half way and falls to the nearer side', () => {
  for (const [pulled, swaps] of [
    [3, 0],
    [6, 1],
  ])
    for (const [x, z, way] of [
      [pulled, 1, 0],
      [1, -pulled, 1],
    ]) {
      const through = []
      const s = swing({ moved() {}, through: (...turn) => through.push(turn) })
      s.pull(0, 0)
      s.pull(x, z)
      const held = s.angle
      for (let i = 0; i < 60; i++) s.tick(1 / 60)
      assert.equal(s.angle, held, 'a held island does not move')
      s.release(false)
      for (let i = 0; i < 300; i++) s.tick(1 / 60)
      assert.equal(s.angle, 0)
      assert.deepEqual(
        through.map(([side]) => side),
        swaps ? [way] : [],
      )
      // The rest of the turn starts where the hand left it.
      if (swaps) near(through[0][1], held / (Math.PI / 2), 'lead')
    }
})

// One way through every court: right, left, away and forwards, and the two turns,
// sideways and inwards.
const courts = [
  ['laaaiarfflfrrfrslaraiarslfslfifraaafflsllsllaraallfrrarfff'].join(''),
  [
    'raaalasrrsrffrsrfifllaaiallffifrfsrrifrslarrfraaslaiarflffrralflasralllialfslffrralflaarallfsrfrrria',
    'lsraalffsrfllraaliallffifrfsrrliaarrrfslfifrrifraaslaiarflffrralflasralllialfslffrralflaaralrfsrrfsl',
    'ialfrrsrffllslalsrrlaarrrfslfifrrifraaslaiarflffrralflasralllialfslffrralalf',
  ].join(''),
  [
    'araiarrasrrfiflsraalfslfarrflsrrffllasliflalaarsrrfsrfslrasllasllffsralasrrfsrrraslllffrslflalaarrll',
    'ffralarffrrslaarrarsllfiffrliffrrslaararrfallfrfiarffaliaarfsrflrfiflalfrfliflaalarrlffrrslaarrarsll',
    'flffraiarrflrfsrfsllaaliffralaiarlffraiarsrfalslfliarfslsrralfliaarsrfslfifrrallialfrfslslfiariaalfr',
    'araaslsrfrfllialslfrifrslarfralsraialrfiallsrffsrflalslasraialfsrflalfrfliflaalarrlffrrslaarrarfsrfl',
    'lflalaifralarfiarsrfalsrffiall',
  ].join(''),
  [
    'rrsrarrslalslrsraaslslfarsrfialllffrslrslaarrrfslfslflslafrsraraiaalslfarsrfriflaallslllslffrsraflsl',
    'aararsrrrfsllffrslflarrslaarrrffiflrasraslslfiarrrfslllfifrrllslffrsraflslaarsrsrrfsrrfifflraalfslfi',
    'frlasrsraiffrraarifflslalarfffliffrsraffrsraialfslfrfifrrasraiarrsrfalsrslfifrsrfflslaliffrslaflslaa',
    'rsrffrrslaarlffrrsraiallaiaarslfsrflfslllaarrasllfifrfrallaalasllfsrsrasrrflaiaarslfalsrslfifrlliffr',
    'rsraialslffsllsrraaslasllfiarsraalfrsrraiflialfsrfffsralaaifrffsllaalasllfiarsraalfaiaarslfarslffrff',
    'slllaaarfffrraaslalliffrrfrsllaifrsrralrfsrraiflraslsllfflfsrsrralslaasrsllffrrslaasrfflaaiaarslfars',
    'llsllfialarsllrfsrralrfsrraiflflslaarflfslfsrslafrslasrrfiallrriaalfrflalslasraialfrsrfiflialfrflifl',
    'aaflslaarsrrifraasralialfflfraarsllffrrfrallsraasrrfslflslaarff',
  ].join(''),
]
const ids = { r: 'go-right', l: 'go-left', a: 'go-away', f: 'go-near', s: 'turn-0', i: 'turn-1' }
const steps = { r: [0, 1], l: [0, -1], a: [1, 1], f: [1, -1] }
const apply = (s, move) =>
  move === 's' ? rules.turn(s, 0) : move === 'i' ? rules.turn(s, 1) : rules.go(s, ...steps[move])
const follow = (s, moves) => [...moves].reduce(apply, s)
// The position with only the last push of a court still to come.
const nearly = (court) => {
  const s = follow(rules.initial(), courts.slice(0, court).join('') + courts[court].slice(0, -1))
  return { s, text: rules.pack(s), push: courts[court].at(-1) }
}
const place = (s, c, high = 0) => {
  const [x, y] = views[s.view]
  return [(along(c, x) + 0.5) * 2 - 5, 3.36 + high, 5 - (along(c, y) + 0.5) * 2]
}

// The live island with its clock in our hands.
const story = (visit, { still = false, saved = [] } = {}) =>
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
      const hit = (key, at = [0, 0, 0]) => scene.hit(key, new Vector3(...at))
      const name = (text) => root.getObjectByName(text)
      return visit({ root, scene, run, hit, name, saved })
    },
    still,
    (text, done) => saved.push(done ? text + ' done' : text),
  )
// Which cells of the visible slice hold what, read from the lists the graphics card gets.
function standing(name) {
  const found = {}
  let left = Infinity,
    low = Infinity
  for (const kind of [
    'Lantern Granite',
    'Seal Planter',
    'Planter Planter',
    'Basin Planter',
    'PaverA Planter',
    'PaverB Planter',
    'PaverC Planter',
  ]) {
    const g = name(kind)?.geometry
    for (let i = 0; i < (g?.instanceCount ?? 0); i++) {
      if (Math.round(g.attributes.home.getW(i)) !== 5) continue
      const { place, mark } = g.attributes
      // Only what stands right in the slice is as large as it can be.
      const round = !/^(Planter|Basin)/.test(kind)
      if (round && kind.startsWith('Lantern') && mark.getZ(i) < 0.99) continue
      const at = round ? [place.getX(i), place.getY(i)] : [place.getX(i), place.getZ(i)]
      left = Math.min(left, at[0])
      low = Math.min(low, at[1])
      ;(found[kind.replace(/^Paver./, 'Paver').split(' ')[0]] ??= []).push(at)
    }
  }
  return (kind) =>
    (found[kind] ?? []).map(([a, b]) => Math.round(a - left) + ',' + Math.round(b - low)).sort()
}

test('the way of a hand counts from where it took hold', () => {
  const s = swing({ moved() {}, through() {} })
  s.pull(1, 0, { x: 4, z: 0 })
  near(s.angle, Math.PI / 6, 'three metres')
})

test('the picture agrees with the rules after every kind of move, in every court', () =>
  story(({ scene, run, hit, name }) => {
    for (const [court, moves] of courts.entries()) {
      let s = follow(rules.initial(), courts.slice(0, court).join('') + moves.slice(0, 40))
      scene.open(rules.pack(s))
      run(0.1)
      for (const move of moves.slice(40, 58)) {
        hit(ids[move])
        const { act } = s
        s = apply(s, move)
        run(s.act === act ? 1.9 : 4.4, undefined, 30)
        const at = name('Pangolin').getWorldPosition(new Vector3())
        const [x, , z] = place(s, s.at)
        assert.ok(Math.hypot(at.x - x, at.z - z) < 0.01, `traveller in court ${court}`)
        const [across, into, h] = views[s.view]
        const here = (list) =>
          list
            .filter((c) => along(c, h) === along(s.at, h))
            .map((c) => along(c, across) + ',' + along(c, into))
            .sort()
        const seen = standing(name)
        assert.deepEqual(seen('Lantern'), here(s.lanterns), `lanterns in court ${s.act}`)
        assert.deepEqual(seen('Seal'), here(acts[s.act].seals), `seals in court ${s.act}`)
        assert.deepEqual(
          [...seen('Planter'), ...seen('Basin')].sort(),
          here(acts[s.act].walls.flatMap((w, c) => (w ? [c] : []))),
          `walls in court ${s.act}`,
        )
      }
    }
  }))

test('all four courts can be walked from the first step to the last, and every move is kept at once', () =>
  story(
    ({ run, hit, saved }) => {
      let s = rules.initial()
      for (const move of courts.join('')) {
        hit(ids[move])
        s = apply(s, move)
        assert.equal(saved.at(-1), rules.pack(s))
        run(0.02, undefined, 50)
      }
      assert.ok(rules.complete(s))
      run(0.1)
      assert.equal(saved.at(-1), rules.pack(s, true) + ' done')
      assert.equal(saved.filter((text) => text.endsWith('done')).length, 1)
    },
    { still: true },
  ))

test('the way back to the first step stays open after the page was closed', (t) => {
  const box = new Map()
  const store = {
    getItem: (k) => box.get(k) ?? null,
    setItem: (k, v) => box.set(k, v),
    removeItem: (k) => box.delete(k),
  }
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { value: store, configurable: true })
  t.after(() => {
    delete globalThis.localStorage
    if (before) Object.defineProperty(globalThis, 'localStorage', before)
  })
  const arrive = (state) => {
    const game = play({ still: () => true, save() {}, starts() {}, passes() {} })
    game.reset(state)
    return game
  }
  let seed = 7
  const any = (n) => (seed = (seed * 48271) % 2147483647) % n
  for (const act of range(acts.length)) {
    box.clear()
    const { start: at, lanterns } = acts[act]
    const first = rules.pack({ act, at, lanterns, view: 0 })
    const game = arrive(first)
    for (let i = 0; i < 600; i++) {
      const k = any(20)
      if (k < 12) game.step(any(2), any(2) ? 1 : -1)
      else if (k < 15) game.walk(any(cells))
      else if (k < 18) game.turn(any(2))
      else if (k < 19) game.back()
      else if (i % 4 === 0) game.reset(rules.restart(rules.pack(game.state)))
    }
    const later = arrive(rules.pack(game.state))
    assert.ok(later.past > 100 && later.past === game.past, `${later.past} of ${game.past} steps`)
    while (later.back()) if (game.back()) assert.deepEqual(later.state, game.state)
    assert.equal(rules.pack(later.state), first)
    // Steps that led somewhere else are not taken for these.
    game.turn(0)
    assert.equal(arrive(first).past, 0)
  }
})

test('fingers that are quicker than the traveller lose nothing, and every step can be taken back', () =>
  story(({ run, hit, saved, name }) => {
    const moves = courts[0].slice(0, -1)
    const trail = [rules.initial()]
    for (const move of moves) {
      hit(ids[move])
      trail.push(apply(trail.at(-1), move))
      assert.equal(saved.at(-1), rules.pack(trail.at(-1)))
      run(0.08)
    }
    // Back again, faster than it came, past the point where it began.
    trail.pop()
    for (const s of trail.reverse()) {
      hit('back')
      assert.equal(saved.at(-1), rules.pack(s))
      run(0.05)
    }
    const kept = saved.length
    hit('back')
    assert.equal(saved.length, kept)
    run(2)
    const at = name('Pangolin').getWorldPosition(new Vector3())
    const [x, , z] = place(rules.initial(), rules.initial().at)
    assert.ok(Math.hypot(at.x - x, at.z - z) < 0.01)
  }))

test('what cannot be pushed stays, and a finished court can still be taken back', () =>
  story(({ run, hit, saved, scene }) => {
    // A planter stands beside the traveller, and the edge of the island before it.
    let s = rules.initial()
    for (const move of 'rlaf')
      if (apply(s, move) === s) {
        hit(ids[move])
        run(1.2)
        assert.deepEqual(saved, [])
      }
    const { s: before, text, push } = nearly(0)
    scene.open(text)
    run(0.1)
    hit(ids[push])
    s = apply(before, push)
    assert.equal(s.act, 1)
    assert.equal(saved.at(-1), rules.pack(s))
    run(5)
    hit('back')
    assert.equal(saved.at(-1), text)
    run(3)
  }))

test('a tap on a cell walks there, and a pulled lantern comes along', () =>
  story(({ run, hit, saved, scene }) => {
    let s = rules.initial()
    const goal = range(cells).filter((c) => rules.route(s, c).length > 3)
    for (const c of goal) {
      s = rules.walk(s, c)
      hit('gravel', place(s, c))
      assert.equal(saved.at(-1), rules.pack(s))
      run(1.5)
    }
    // A finger moves over the court: the traveller follows it cell by cell.
    scene.open('')
    run(0.1)
    s = rules.initial()
    const [move] = [...'rlaf'].filter((m) => apply(s, m) !== s)
    const [across, way] = steps[move]
    const from = place(s, s.at)
    const target = new Vector3(...from)
    target[across ? 'z' : 'x'] += (across ? -1 : 1) * way * 2.1
    scene.drag({ key: 'gravel', point: new Vector3(...from), target }, 1, 0)
    scene.release()
    assert.equal(saved.at(-1), rules.pack(apply(s, move)))
  }))

test('somebody who leaves in the middle of the ending sees it again, and then it is kept', async () => {
  const { s, text, push } = nearly(3)
  const saved = []
  await story(
    ({ run, hit, scene }) => {
      scene.open(text)
      run(0.1)
      hit(ids[push])
      run(6)
    },
    { saved },
  )
  assert.deepEqual(saved, [rules.pack(apply(s, push))])
  await story(
    ({ run, scene, name, saved }) => {
      scene.open(saved.at(-1))
      run(4)
      const door = name('Evening door')
      assert.ok(!door.visible)
      run(6)
      assert.ok(door.visible)
      run(3)
      const seen = (o) => !o || (o.visible && seen(o.parent))
      assert.ok(!seen(name('Pangolin')), 'it has gone through the door')
      assert.ok(!saved.at(-1).endsWith('done'))
      run(3)
      assert.equal(saved.at(-1), rules.pack(apply(s, push), true) + ' done')
      // And from the beginning.
      scene.open('')
      run(0.5)
      assert.ok(!door.visible && seen(name('Pangolin')))
    },
    { saved },
  )
})

test('seven views, the tour and the orbit stay clear of walls and trees', () => {
  checkTrip(camera)
  // The two walls, the island, everything that grows in the court, and the old tree.
  const solid = [
    [-5.6, 0, -5.95, 5.6, 5.95, -5.4],
    [5.4, 0, -5.6, 5.95, 5.95, 5.6],
    [-7.7, 0, -7.7, 7.7, 3.4, 7.7],
    [-5, 0, -5, 5, 6.1, 5],
    [3.4, 3, -8.4, 8.6, 10.2, -3.2],
  ]
  const { opening, tour, orbit, views } = camera
  for (const aspect of [0.461, 1, 1.6, 2.16]) {
    const clear = (view, name) => {
      const eye = new Vector3()
        .setFromSphericalCoords(
          (opening.distance * Math.max(view.height, view.width / aspect)) /
            Math.max(opening.height, opening.width / aspect),
          Math.PI / 2 - view.pitch,
          view.yaw,
        )
        .add(new Vector3(...view.target))
        .toArray()
      for (const box of solid)
        assert.ok(
          eye.some((n, i) => n < box[i] - 0.3 || n > box[i + 3] + 0.3),
          `${name} at ${eye.map((n) => n.toFixed(1))}`,
        )
    }
    for (let k = 0; k < 384; k++) clear(tour(k / 10), 'tour ' + k / 10)
    for (let k = 0; k < 120; k++) clear(orbit(k / 10), 'orbit')
    for (const name of ['court', 'across', 'above', 'garden', 'shore']) clear(views[name], name)
  }
})

const screens = [
  [390, 844],
  [844, 390],
  [1232, 792],
]
test('a finger always finds the cell, the lantern or the traveller it points at', () =>
  story(({ root, scene, run }) => {
    const picks = []
    root.traverse((o) => o.name === 'Pick volume' && picks.push(o))
    const courtsSeen = courts.map((_, i) => nearly(i)).concat({ s: rules.initial(), text: '' })
    for (const { s, text } of courtsSeen)
      for (const [width, height] of screens) {
        Object.assign(globalThis, { innerWidth: width, innerHeight: height })
        const framing = board(camera.opening, { width, height })
        scene.open(text)
        run(0.05)
        const eye = new Vector3()
          .setFromSphericalCoords(52, Math.PI / 2 - framing.pitch, framing.yaw)
          .add(new Vector3(...framing.target))
        const h = views[s.view][2]
        for (const c of range(cells).filter((c) => along(c, h) === along(s.at, h) && !acts[s.act].walls[c])) {
          const lantern = s.lanterns.indexOf(c)
          const what = c === s.at ? 'pangolin' : lantern < 0 ? 'gravel' : 'lantern-' + lantern
          const spot = new Vector3(...place(s, c, what === 'gravel' ? 0 : 0.9))
          const ray = new Raycaster(eye, spot.sub(eye).normalize())
          const hits = picks.flatMap((o) => {
            const list = []
            o.raycast(ray, list)
            return list
          })
          hits.sort((a, b) => a.distance - b.distance)
          assert.equal(hits[0]?.object.userData.action, what, `cell ${c} of ${text} on ${width}`)
        }
      }
  }))

test('every cell is wide enough for a thumb, on a phone held either way', () => {
  for (const [width, height] of screens) {
    Object.assign(globalThis, { innerWidth: width, innerHeight: height })
    const size = { width, height },
      view = board(camera.opening, size)
    const s = rules.initial()
    const h = views[s.view][2]
    const spots = range(cells)
      .filter((c) => along(c, h) === along(s.at, h))
      .map((c) => screen(place(s, c), size, camera.opening, view))
    for (const [i, [x, y]] of spots.entries()) {
      assert.ok(x > 16 && x < width - 16 && y > 60 && y < height - 40, `cell ${i} on ${width}: ${x}, ${y}`)
      for (const [a, b] of spots.slice(0, i))
        assert.ok(Math.hypot(a - x, b - y) >= 34, `two cells are too close on ${width}`)
    }
  }
})

// The cut edge of the island on the side that is nearest, and where a hand pulls it.
const edge = {
  s: [
    [-6.4, 3.36, 0.6],
    [-1.4, 3.36, 0.6],
  ],
  i: [
    [-1.6, 3.36, 6.4],
    [-1.6, 3.36, 1.4],
  ],
}
const jump = async (a, text) => {
  await a.page.evaluate(
    ([key, state]) => {
      const profile = JSON.parse(localStorage.getItem('quiet-atlas.v2') || '{}')
      profile.entries = { ...profile.entries, [key]: { state, completed: false } }
      localStorage.setItem('quiet-atlas.v2', JSON.stringify(profile))
    },
    [id, text],
  )
  await a.page.goto('about:blank')
  await a.visit()
}

test('touch alone brings the lanterns home, on a phone held either way and after a reload', async (t) => {
  const a = await expedition(t, id, camera)
  const hold = async (innerWidth, innerHeight) => {
    Object.assign(globalThis, { innerWidth, innerHeight })
    await a.resize(innerWidth, innerHeight)
  }
  let s = rules.initial()
  for (const [i, move] of [...courts[0]].entries()) {
    if (i === 3) await hold(390, 844)
    if (i === 20) await a.resume()
    if (i === 30) await hold(844, 390)
    const next = apply(s, move)
    if (edge[move]) {
      const [from, to] = edge[move].map((p) => a.aim(p))
      await a.page.mouse.move(...from)
      await a.page.mouse.down()
      await a.page.mouse.move(...to, { steps: 8 })
      await a.page.mouse.up()
      await a.frame()
    } else {
      const [across, way] = steps[move]
      const c = rules.beside(s.at, views[s.view][across], way)
      await a.touch(place(s, c, s.lanterns.includes(c) ? 0.8 : 0))
    }
    s = next
    assert.equal(await a.state(), rules.pack(s), `touch ${i}: ${move}`)
  }
  // One step back is a tap on the traveller itself.
  const { s: before, text, push } = nearly(3)
  await jump(a, text)
  const [across, way] = steps[push]
  const to = rules.beside(before.at, views[before.view][across], way)
  const [step] = [...'rlaf'].filter((m) => {
    const c = rules.beside(before.at, views[before.view][steps[m][0]], steps[m][1])
    return c !== to && c >= 0 && apply(before, m) !== before && !before.lanterns.includes(c)
  })
  if (step) {
    const aside = apply(before, step)
    await a.touch(place(before, aside.at))
    assert.equal(await a.state(), rules.pack(aside))
    await a.touch(place(aside, aside.at, 0.9))
    assert.equal(await a.state(), text)
  }
  await a.touch(place(before, to, 0.8))
  await a.win()
})

test('tours change nothing, and the keyboard alone finishes the island, also while things move', async (t) => {
  const a = await useCamera(t, id, camera.views, 'shore')
  const label = (key) => rules.controls('').find((c) => c.id === key).label
  let s = rules.initial()
  const press = async (move) => {
    const { label } = rules.controls(rules.pack(s)).find((c) => c.id === ids[move])
    await a.press(label)
    s = apply(s, move)
    assert.equal(await a.state(), rules.pack(s))
  }
  for (const move of courts[0].slice(0, 12)) await press(move)
  await a.press(label('back'))
  await a.reload()
  // Arrow keys walk as the picture shows it.
  const { s: before, text, push } = nearly(3)
  await jump(a, text)
  assert.ok(apply(before, push) !== before)
  await a.page.locator('#gameplay canvas').focus()
  await a.page.keyboard.press({ r: 'ArrowRight', l: 'ArrowLeft', a: 'ArrowUp', f: 'ArrowDown' }[push])
  assert.equal(await a.state(), rules.pack(apply(before, push)))
  await a.win()
})

test('The Fourth Shore opens in Chromium', async (t) => chromiumStart(t, id, []))
