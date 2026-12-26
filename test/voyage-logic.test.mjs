import test from 'node:test'
import assert from 'node:assert/strict'
import * as book from '../src/levels/paper-harbour/rules.ts'
import * as village from '../src/levels/unseen-village/rules.ts'
import * as model from '../src/levels/modelmakers-isle/rules.ts'
import * as violin from '../src/levels/silent-violin/rules.ts'
import * as hare from '../src/levels/hare-hill/rules.ts'
import * as goats from '../src/levels/whistling-cliffs/rules.ts'
import * as arcades from '../src/levels/arcades-of-elsewhere/rules.ts'
import * as mantis from '../src/levels/mantis-court/rules.ts'
import * as lamps from '../src/levels/thousand-lamps/rules.ts'
import * as shore from '../src/levels/fourth-shore/rules.ts'

const range = (n) => Array.from({ length: n }, (_, i) => i)
// Walks through everything that can happen. Returns the number of moves to the
// end, how many positions there are, and how many of them have no way home.
function explore(first, moves, key, complete) {
  const found = new Map([[key(first), 0]]),
    back = new Map(),
    ends = [],
    queue = [first]
  for (const s of queue) {
    const k = key(s)
    if (complete(s)) {
      ends.push(k)
      continue
    }
    for (const n of moves(s)) {
      const j = key(n)
      if (j === k) continue
      if (!back.has(j)) back.set(j, [])
      back.get(j).push(k)
      if (!found.has(j)) {
        found.set(j, found.get(k) + 1)
        queue.push(n)
      }
    }
  }
  const alive = new Set(ends)
  for (const k of alive) for (const j of back.get(k) ?? []) alive.add(j)
  return {
    moves: Math.min(...ends.map((k) => found.get(k))),
    size: found.size,
    stuck: found.size - alive.size,
    queue,
  }
}
// Every position survives being saved, and only a finished one earns the seal.
function keeps(rules, states) {
  for (const s of states) {
    const text = rules.pack(s)
    assert.ok(text.length <= 80)
    assert.deepEqual(rules.unpack(text), s)
    assert.equal(text === '' || rules.valid(text), true, text)
    assert.equal(rules.solved(text), false)
    if (rules.complete(s)) assert.ok(rules.solved(rules.pack(s, true)))
  }
  for (const text of ['', 'x', '!', rules.pack(states.at(-1)) + 'zz', 'zz' + rules.pack(states.at(-1))])
    assert.equal(rules.valid(text), false, text)
  assert.ok(rules.controls('').every(({ id, label }) => id && label))
}

test('The Paper Harbour is a short story with room to look around', () => {
  const r = explore(
    book.initial(),
    (s) => [book.close(s), ...range(book.spots).map((i) => book.walk(s, i))],
    book.pack,
    book.complete,
  )
  assert.equal(r.stuck, 0)
  assert.ok(r.moves >= 9 && r.moves <= 13, `${r.moves} moves`)
  assert.ok(r.size < 90, `${r.size} positions`)
  keeps(book, r.queue)
})

test('The Unseen Village needs every kind of weather and never traps anybody', () => {
  const moves = (s) => [
    ...village.skies.map((_, i) => village.turn(s, i)),
    ...range(village.places).map((i) => village.walk(s, i)),
  ]
  const r = explore(village.initial(), moves, village.pack, village.complete)
  assert.equal(r.stuck, 0)
  assert.ok(r.moves >= 13 && r.moves <= 18, `${r.moves} moves`)
  for (const [i, sky] of village.skies.entries()) {
    const without = explore(
      village.initial(),
      (s) => moves(s).filter((n) => n.sky !== i || n.sky === s.sky),
      village.pack,
      village.complete,
    )
    if (sky !== 'sun') assert.equal(without.moves, Infinity, `can be done without ${sky}`)
  }
  keeps(village, r.queue)
})

test('Nothing on the Modelmaker’s Isle can be put out of reach', () => {
  const r = explore(
    model.initial(),
    (s) => [
      model.cover(s),
      ...model.things.flatMap((_, i) => model.places.map((_, j) => model.put(s, i, j))),
    ],
    model.pack,
    model.complete,
  )
  assert.equal(r.stuck, 0)
  assert.ok(r.moves >= 11 && r.moves <= 14, `${r.moves} moves`)
  keeps(
    model,
    r.queue.filter((_, i) => i % 97 === 0),
  )
})

test('The Silent Violin takes about thirty changes of note', () => {
  let r = explore(
    violin.initial(),
    (s) => [violin.tune(s, 1), violin.tune(s, -1), ...violin.reach(s.at).map((i) => violin.walk(s, i))],
    violin.pack,
    violin.complete,
  )
  assert.equal(r.stuck, 0)
  keeps(violin, r.queue)
  // Count the notes alone. Walking along a line is free.
  const line = (s) => `${violin.places[s.at].note}.${violin.places[s.at].piece}.${s.got}`
  const settle = (s) => violin.reach(s.at).reduce((t, i) => violin.walk(t, i), s)
  r = explore(
    settle(violin.initial()),
    (s) =>
      violin.reach(s.at).flatMap((i) => {
        const t = violin.walk(s, i)
        return [1, -1]
          .map((way) => violin.tune(t, way))
          .filter((n) => n !== t)
          .map(settle)
      }),
    line,
    (s) => s.got === violin.all && violin.reach(s.at).includes(violin.start),
  )
  assert.equal(r.moves, 32)
  for (const p of violin.places) assert.equal(violin.lineAt(p.note, p.x, p.z), p.piece)
  // What looks like a crossing is one, and a part can be taken from every line it lies on.
  const joined = new Set(
    violin.places.flatMap((p) =>
      p.to === undefined ? [] : [`${p.note}.${p.piece}.${violin.places[p.to].piece}`],
    ),
  )
  for (const n of range(violin.notes - 1))
    violin.sand[n].forEach((line, row) =>
      Array.from(line).forEach((a, i) => {
        const b = violin.sand[n + 1][row][i]
        if (a !== '0' && b !== '0') assert.ok(joined.has(`${n}.${a}.${b}`), `${n}: ${a} meets ${b}`)
      }),
    )
  for (const [k, i] of violin.things.entries()) {
    const { x, z } = violin.places[i]
    for (const n of range(violin.notes)) {
      const piece = violin.lineAt(n, x, z)
      const here = violin.places.findIndex((p) => p.note === n && p.x === x && p.z === z)
      if (piece) assert.equal(violin.part(here), k)
    }
  }
})

test('The Hare on the Hill needs all five hares and almost the whole night', () => {
  // Paths of one hare under the hedges the earlier ones hold open, reduced to
  // the stones they sit on. A set of ghosts that opens less is never better.
  const bit = (stone, t) => 1n << BigInt(t * hare.stones.length + stone)
  function nights(open) {
    let layer = new Map([[hare.burrow + ':0', [hare.burrow, 0n]]]),
      won = false
    for (let t = 0; t < hare.beats; t++) {
      const next = new Map()
      for (const [at, held] of layer.values())
        for (const { to, hedge } of [{ to: at, hedge: -1 }, ...hare.next[at]]) {
          if (hedge >= 0 && !(open & bit(hedge, t))) continue
          if (to === hare.summit) won = true
          const stone = hare.stones.indexOf(to)
          const h = stone < 0 ? held : held | bit(stone, t + 1)
          next.set(to + ':' + h, [to, h])
        }
      layer = next
    }
    return { won, held: new Set([...layer.values()].map(([, h]) => h)) }
  }
  let fronts = [0n]
  for (let n = 1; n <= hare.hares; n++) {
    const all = new Set()
    let won = 0
    for (const open of fronts) {
      const r = nights(open)
      if (r.won) won++
      for (const h of r.held) all.add(open | h)
    }
    assert.equal(won > 0, n === hare.hares, `hare ${n}`)
    if (won) assert.ok(won / fronts.length < 0.1, `${won} of ${fronts.length}`)
    const size = (x) => x.toString(2).replaceAll('0', '').length
    fronts = []
    for (const x of [...all].sort((a, b) => size(b) - size(a)))
      if (!fronts.some((y) => (x & y) === x)) fronts.push(x)
  }
  // A stone never opens a hedge right beside it.
  for (const [a, b, hedge] of hare.trails) if (hedge >= 0) assert.ok(![a, b].includes(hare.stones[hedge]))
  let s = hare.initial()
  const seen = [s]
  let seed = 7
  for (let i = 0; i < 70; i++) {
    const ways = hare.choices(s)
    seed = (seed * 48271) % 2147483647
    s = hare.over(s) ? hare.dawn(s) : hare.hop(s, ways[seed % ways.length])
    if (s !== seen.at(-1)) seen.push(s)
  }
  keeps(hare, seen)
  assert.deepEqual(hare.recall(s, 1).length, 2)
})

test('Only one breath in hundreds of thousands brings the goats home', () => {
  let tried = 0
  const found = []
  const states = []
  for (let queue = [goats.initial()]; queue.length;) {
    const next = []
    for (const s of queue) {
      tried++
      if (tried % 997 === 0) states.push(s)
      if (goats.complete(s)) found.push(s)
      else
        for (const i of range(goats.calls.length)) {
          const n = goats.whistle(s, i)
          if (n !== s) next.push(n)
        }
    }
    queue = next
  }
  assert.equal(found.length, 1)
  assert.equal(found[0].length, goats.breath)
  // Neither every call once nor all echoes at the end: that would be too easy to guess.
  assert.match(found[0], /e.*[^e].*e/)
  assert.ok(goats.calls.some((c) => c !== 'e' && found[0].split(c).length === 3))
  // The first touches move somebody, so that nobody takes the wind for broken.
  for (const c of ['u', 's']) assert.notDeepEqual(goats.after(c).at, goats.start)
  assert.ok(tried > 250000)
  keeps(goats, [...states, found[0]])
})

test('The Arcades of Elsewhere have one long way through and no dead ends', () => {
  const r = explore(
    arcades.initial(),
    (s) => [arcades.lift(s), ...arcades.arches.map((_, i) => arcades.pass(s, i))],
    arcades.pack,
    arcades.complete,
  )
  assert.equal(r.stuck, 0)
  assert.ok(r.moves >= 70 && r.moves <= 80, `${r.moves} moves`)
  assert.ok(r.size > 3000, `${r.size} positions`)
  keeps(arcades, r.queue)
})

test('The mantis never makes a mistake, and every court can be won', () => {
  const chance = mantis.courts.map((_, court) => mantis.garden(court).value(mantis.whole(court), mantis.ours))
  assert.ok(chance[0] > 1e-3 && chance[0] < 0.02, `${chance[0]}`)
  assert.ok(chance[1] > 0 && chance[1] < 1e-4, `${chance[1]}`)
  assert.ok(chance[2] > 0 && chance[2] < 1e-7, `${chance[2]}`)
  // Somebody who knows all the values wins, and one wrong early cut loses.
  let s = mantis.initial()
  const seen = [s]
  while (!mantis.complete(s)) {
    const g = mantis.garden(s.court)
    const ways = g.cuts(s.stems, mantis.ours).map((i) => mantis.exchange(s, i))
    const good = ways.filter((e) => e.reply < 0 || g.value(e.next.stems, mantis.ours) > 0)
    assert.ok(good.length)
    if (s.stems === mantis.whole(s.court)) assert.equal(good.length, 1, `court ${s.court}`)
    const bad = ways.find((e) => !good.includes(e))
    if (bad) {
      let t = bad.next
      for (let i = 0; !mantis.lost(t); i++) {
        const cuts = mantis.garden(t.court).cuts(t.stems, mantis.ours)
        t = mantis.cut(t, cuts[(i * 7) % cuts.length])
        assert.equal(t.court, s.court, 'the mantis let one slip')
      }
      assert.equal(mantis.again(t).stems, mantis.whole(s.court))
    }
    s = good[0].next
    seen.push(s)
  }
  keeps(mantis, seen)
  assert.equal(mantis.restart(mantis.pack(seen.at(-2))), mantis.pack(mantis.again(seen.at(-2))))
})

test('The last evening of the Thousand Lamps has a single beginning', () => {
  const near = Uint32Array.from(lamps.near)
  const { aim, gongs } = lamps.evenings.at(-1)
  let found = 0
  for (let lit = 1; lit <= lamps.everything; lit++) {
    let burning = lit,
      empty = 0
    for (let g = 0; g < gongs && burning | empty; g++) {
      let once = 0,
        more = 0
      for (let k = burning; k; k &= k - 1) {
        const n = near[31 - Math.clz32(k & -k)]
        more |= once & n
        once |= n
      }
      const next = once & ~more & ~burning & ~empty
      empty = burning
      burning = next
    }
    if (burning === aim) found++
  }
  assert.equal(found, 1)
  let s = lamps.initial()
  for (const i of [0, 4, 9]) s = lamps.light(s, i)
  keeps(lamps, [s, { evening: 2, lit: lamps.everything }, { evening: 3, lit: 0 }])
  assert.equal(lamps.ring(s), s)
})

test('The Fourth Shore needs more pushes in every court, up to a hundred', () => {
  const pushes = []
  const beside = range(shore.cells).map((c) =>
    [0, 1, 2].flatMap((axis) => [1, -1].map((way) => shore.beside(c, axis, way))),
  )
  for (const [act, { start, lanterns, seals, walls }] of shore.acts.entries()) {
    assert.equal(lanterns.length, act + 2)
    // Two positions are the same if the traveller can walk from one to the other.
    // The search runs backwards from the end, where far fewer positions exist.
    const blocked = new Uint8Array(shore.cells),
      mark = new Uint32Array(shore.cells),
      queue = new Uint8Array(shore.cells)
    let stamp = 0
    // Marks everything within walking distance and returns its lowest cell.
    function flood(from) {
      stamp++
      let end = 1,
        low = from
      queue[0] = from
      mark[from] = stamp
      for (let i = 0; i < end; i++) {
        low = Math.min(low, queue[i])
        for (const n of beside[queue[i]])
          if (n >= 0 && !walls[n] && !blocked[n] && mark[n] !== stamp) {
            mark[n] = stamp
            queue[end++] = n
          }
      }
      return low
    }
    const name = (boxes, low) => boxes.toSorted((a, b) => a - b).reduce((k, c) => k * 125 + c, low)
    const stand = (boxes) => {
      blocked.fill(0)
      for (const c of boxes) blocked[c] = 1
    }
    stand(lanterns)
    const goal = name(lanterns, flood(start))
    stand(seals)
    const seen = new Set()
    let layer = [],
      depth = 0
    for (let from = 0; from < shore.cells; from++) {
      if (walls[from] || blocked[from]) continue
      const k = name(seals, flood(from))
      if (seen.has(k)) continue
      seen.add(k)
      layer.push({ boxes: seals, from })
    }
    while (layer.length && !seen.has(goal)) {
      const next = []
      for (const { boxes, from } of layer) {
        stand(boxes)
        flood(from)
        const room = mark.map((m) => Number(m === stamp))
        for (const [i, box] of boxes.entries())
          for (const [d, to] of beside[box].entries()) {
            const stood = to < 0 || !room[to] ? -1 : beside[to][d]
            if (stood < 0 || walls[stood] || blocked[stood]) continue
            const before = boxes.with(i, to)
            blocked[box] = 0
            blocked[to] = 1
            const k = name(before, flood(stood))
            blocked[box] = 1
            blocked[to] = 0
            if (seen.has(k)) continue
            seen.add(k)
            next.push({ boxes: before, from: stood })
          }
      }
      depth++
      layer = next
    }
    assert.ok(seen.has(goal), `court ${act}`)
    pushes.push(depth)
  }
  assert.deepEqual(pushes, [15, 61, 82, 100])
  let s = shore.initial()
  const states = [s]
  let seed = 3
  for (let i = 0; i < 300; i++) {
    seed = (seed * 48271) % 2147483647
    s = seed % 5 === 0 ? shore.turn(s, (seed >> 4) & 1) : shore.go(s, (seed >> 5) & 1, seed & 64 ? 1 : -1)
    states.push(s)
  }
  keeps(shore, states)
  for (const across of [0, 1]) assert.deepEqual(shore.turn(shore.turn(s, across), across), s)
})
