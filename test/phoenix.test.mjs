import test from 'node:test'
import assert from 'node:assert/strict'
import { createDecipheriv, scryptSync } from 'node:crypto'
import { Vector3 } from 'three'
import { withIsland } from '../art/diamond-phoenix/assembly.mjs'
import * as camera from '../src/levels/diamond-phoenix/tour.ts'
import map from '../src/levels/diamond-phoenix/layout.json' with { type: 'json' }
import * as rules from '../src/levels/diamond-phoenix/rules.ts'
import { flyways, route, site } from '../src/levels/diamond-phoenix/flyways.ts'
import { expedition } from './horizon.mjs'
import { useCamera, chromiumStart, checkTrip, screen } from './isles.mjs'
import { clearance } from './solids.mjs'
const id = 'diamond-phoenix'
const { initial, lead, hold, choose, recall, read, complete, pack, unpack, valid, solved } = rules

// One complete flight, found by a machine. It is sealed so that nobody who
// is only looking around in here has the island spoiled for them.
const sealed = [
  'GgRAs3pVymZEUAydzy/J8/F4VGfZmZbkmStx+zWb6hhkmUKp1tWw856ez1ppwfEI/Gz/ej1ti6+mOm0cBsscNLcxyEmp',
  'Wda56nFpJRSYITCKLrWCg25Z9kGziFhawJXrVzbWxTeapd7G8fEMI0/IeNSsVLlbSf7mW8MQhSk23+cF/UsXhZP7SeJ3',
  'CoKJDIl1Z0ahiUhHUwepwz53v2ILOyu9PvWgUhNEApzrETjbTgseypC6WX4atxymp5FYlgB2n2g2pyCriUhQGNYVFYe3',
  'ciwECPFONAOud/5b+qb0s/H3PNLxaJ7OSCY50w8XL+euJorZH9xDP6oxwO7r+mWrbGHeNEctQYEsXeBtRNlFmV5DRTv9',
  'HwvddwfjcDepDeTgj9BTn1NHPxpasOYfP0+rrunDUzMwqC0cNbhcYHRWFi+xjxkYHEuFTGGIzmySW/zDG9Hlbw7XOCWc',
  '6JVj/KioXQcF+lPeFY72y3HCZ8XWLbT24e9p19NJtQjIB1jq/JeU1MPsNR0uuVoS4kAuoLDRHh84CDE4QTAJTUhjA79x',
  'YcSoQA==',
].join('')
const key = scryptSync(JSON.stringify([map.birth, map.homes, map.wreaths]), 'the last island', 48)
const open = createDecipheriv('aes-256-ctr', key.subarray(0, 32), key.subarray(32))
const bytes = Buffer.concat([open.update(Buffer.from(sealed, 'base64')), open.final()])
const answer = Array.from({ length: bytes.length / 2 }, (_, i) => [
  bytes[2 * i],
  bytes[2 * i + 1] - 128,
])
const ringOf = (s, wreath) => rules.wreaths(s.act)[wreath]
// The nests a bird visits when it leads its wreath by so many places.
const stops = (ring, steps, from = 0) =>
  Array.from({ length: Math.abs(steps) + 1 }, (_, i) =>
    ring.at((from + Math.sign(steps) * i) % ring.length),
  )
const same = (s, saved = unpack(pack(s))) => assert.deepEqual(saved, s)
// Half way through the island, without telling how anybody gets there.
const at = (act) => ({ ...initial(), act, base: rules.dawn(act) })

// An independent flock. Every bird is an object that is moved along its ring.
const flockOf = (s) =>
  read(s).map((bird) => (bird < 0 ? null : { coat: Math.floor(bird / 3), plumes: (bird % 3) + 1 }))
const codes = (flock) => flock.map((b) => (b ? b.coat * 3 + b.plumes - 1 : -1))
function fly(flock, act, wreath, way) {
  const ring = map.wreaths[wreath].filter((i) => act === 2 || i !== map.cradle)
  const next = flock.slice()
  ring.forEach((from, i) => {
    const to = ring.at((i + way) % ring.length)
    const bird = { ...flock[from] }
    if (act && map.hoop[way > 0 ? 0 : 1] === from && map.hoop[way > 0 ? 1 : 0] === to)
      bird.plumes = way > 0 ? (bird.plumes % 3) + 1 : ((bird.plumes + 1) % 3) + 1
    next[to] = bird
  })
  return next
}
let seed = 71
const dice = (n) => {
  seed = (seed * 48271) % 2147483647
  return seed % n
}

test('Every pair of neighbouring nests hangs on exactly one garland', () => {
  assert.equal(map.nests.length, 25)
  assert.deepEqual(
    map.homes.toSorted().join(),
    map.birth.toSorted().join(),
    'a nest for every coat',
  )
  for (const act of [0, 1, 2]) {
    const pairs = rules
      .wreaths(act)
      .flatMap((ring) => ring.map((a, i) => [a, ring[(i + 1) % ring.length]].sort((x, y) => x - y)))
    assert.equal(new Set(pairs.map(String)).size, pairs.length)
    assert.equal(new Set(pairs.flat()).size, act < 2 ? 24 : 25)
  }
})
test('A lead moves one wreath as a whole, and the feathers retrace it exactly', () => {
  for (const act of [0, 1, 2]) {
    let s = at(act)
    let flock = flockOf(s)
    for (let turn = 0; turn < 900; turn++) {
      const wreath = dice(3),
        way = dice(2) ? 1 : -1
      const ring = ringOf(s, wreath)
      const from = dice(ring.length)
      const before = hold(hold(s, -1), ring[from])
      s = lead(before, ring.at((from + way) % ring.length))
      if (s.act !== act) {
        s = at(act)
        flock = flockOf(s)
        continue
      }
      flock = fly(flock, act, wreath, way)
      assert.deepEqual(read(s), codes(flock))
      assert.deepEqual(rules.between(before, s) && read(recall(s, -1)), read(before))
      assert.deepEqual(read(recall(recall(s, -1), 1)), read(s))
      assert.ok(s.line.length <= 58 && pack(s).length <= 80)
      same(s)
    }
  }
})
test('The sealed flight wakes the whole island, and no save on the way gives it away', () => {
  let s = initial()
  const seen = new Set()
  for (const [wreath, steps] of answer) {
    assert.ok(!complete(s))
    const [first, ...rest] = stops(ringOf(s, wreath), steps)
    s = hold(hold(s, -1), first)
    for (const next of rest) {
      const prior = s
      s = choose(s, next)
      assert.notEqual(s, prior)
      same(s)
      seen.add(s.act)
      if (s.act === prior.act) {
        assert.equal(s.held, next)
        assert.ok(!solved(pack(s, true)))
        for (const text of rules.controls(pack(s)).map((c) => c.description ?? ''))
          assert.doesNotMatch(text, /[A-Z]{2}/)
      }
    }
  }
  assert.ok(complete(s) && valid(pack(s)) && !solved(pack(s)) && solved(pack(s, true)))
  assert.equal(seen.size, 4)
  assert.equal(recall(s, -1).act, s.act)
  assert.equal(choose(s, 3), s)
})
test('A long journey is one memory, and starting over can be taken back', () => {
  const ring = map.wreaths[1]
  let s = hold(initial(), ring[2])
  for (const next of stops(ring, 5, 2).slice(1)) s = lead(s, next)
  assert.equal(s.line.length, 1)
  assert.deepEqual(read(recall(s, -1)), read(initial()))
  // Turning back on the way shortens the same memory.
  const back = lead(s, ring[6])
  assert.equal(back.line.length, 1)
  assert.notDeepEqual(read(back), read(s))
  // Another bird, another memory.
  const other = lead(hold(s, ring[0]), ring[1])
  assert.equal(other.line.length, 2)

  const fresh = unpack(rules.restart(pack(other)))
  assert.deepEqual(read(fresh), read(initial()))
  assert.deepEqual(read(recall(fresh, -1)), read(other))
  const late = lead(hold(at(2), 0), 1)
  const again = unpack(rules.restart(pack(late)))
  assert.equal(again.act, 2)
  assert.deepEqual(read(again), rules.dawn(2))
  assert.deepEqual(read(recall(again, -1)), read(late))
  assert.equal(rules.restart(''), '')
  assert.equal(rules.restart(pack(at(3), true)), '')
})
test('Broken saves are refused, and older ones are carried over', () => {
  const s = lead(hold(at(1), 4), 5)
  const text = pack(s)
  const swap = (i, c) => text.slice(0, i) + c + text.slice(i + 1)
  const two = { ...s, base: rules.dawn(0) }
  for (const bad of [
    'dw',
    'dw0',
    'dw4',
    'dw3',
    text + '!',
    text + '~',
    text.slice(0, -1),
    swap(2, '0'),
    swap(2, '3'),
    swap(4, 'z'),
    swap(5, '_'),
    swap(text.length - 1, '-'),
    pack({ ...s, cursor: 2 }),
    pack({ ...s, base: s.base.with(3, 5) }),
    pack({ ...s, base: s.base.with(24, 9) }),
    pack({ ...at(1), base: rules.dawn(2).with(24, -1) }),
    pack({ ...two, act: 0, base: rules.dawn(1), line: [], cursor: 0, held: -1, leading: false }),
  ])
    assert.ok(!valid(bad), bad)
  const { upgrade } = rules
  assert.equal(upgrade(text), text)
  assert.equal(upgrade(''), '')
  for (const old of ['dp0j', 'dp1055', 'dp2g55a0']) assert.equal(upgrade(old), '')
  assert.ok(solved(upgrade('dpm0' + '3k'.repeat(22) + '~')))
})
test('Neither luck nor greed gets anybody home', () => {
  const wishes = (s) => read(s).filter((_, i, birds) => rules.content(s.act, birds, i)).length
  let best = 0
  for (let game = 0; game < 60; game++) {
    let s = initial()
    for (let i = 0; i < 12; i++) {
      const ring = ringOf(s, dice(3))
      s = lead(hold(hold(s, -1), ring[0]), ring[1])
    }
    for (let climbing = true; climbing;) {
      climbing = false
      let top = s
      for (let wreath = 0; wreath < 3; wreath++)
        for (const way of [1, -1]) {
          let next = hold(hold(s, -1), ringOf(s, wreath)[0])
          for (const to of stops(ringOf(s, wreath), 6 * way).slice(1)) {
            next = lead(next, to)
            assert.equal(next.act, 0)
            if (wishes(next) > wishes(top)) top = next
          }
        }
      if (top !== s) {
        s = top
        climbing = true
      }
    }
    best = Math.max(best, wishes(s))
  }
  assert.ok(best >= 8 && best < 24, String(best))
})

const pos = (i, active = true) => {
  const [x, y, z] = map.nests[i]
  return [x, y + (active ? 0.914 : 0.087), z]
}
test('The flock can be led by touch in every orientation, with a rest and a second thought', async (t) => {
  const a = await expedition(t, id, camera)
  let s = initial()
  const tap = async (i) => {
    await a.touch(pos(i))
    s = choose(s, i)
    assert.equal(await a.state(), pack(s))
  }
  for (const [j, [width, height]] of [
    [1232, 792],
    [390, 844],
    [844, 390],
  ].entries()) {
    await a.resize(width, height)
    for (let nest = 0; nest < 25; nest++)
      if (nest !== map.cradle) {
        await tap(nest)
        await tap(nest)
      }
    for (const [wreath, steps] of answer.slice(4 * j, 4 * j + 4)) {
      const [first, ...rest] = stops(ringOf(s, wreath), steps)
      for (const nest of [first, ...rest, rest.at(-1)]) await tap(nest)
    }
    await a.touch(map.undo)
    s = recall(s, -1)
    assert.equal(await a.state(), pack(s))
    await a.resume()
    assert.equal(await a.state(), pack(s))
    await a.touch(map.redo)
    s = recall(s, 1)
    assert.equal(await a.state(), pack(s))
  }
  // Starting over by mistake costs nothing.
  await a.page.click('#reset')
  await a.frame()
  assert.equal(await a.state(), rules.restart(pack(s)))
  await a.touch(map.undo)
  s = recall(unpack(rules.restart(pack(s))), -1)
  assert.equal(await a.state(), pack(s))
})
test('The whole island is won by dragging and by keyboard, and the badge is awarded once', async (t) => {
  const a = await expedition(t, id, camera)
  const { mouse } = a.page
  let s = initial()
  for (const [i, [wreath, steps]] of answer.entries()) {
    const { act } = s
    const [first, ...rest] = stops(ringOf(s, wreath), steps)
    if (act < 2) {
      s = hold(hold(s, -1), first)
      await mouse.move(...a.aim(pos(first)))
      await mouse.down()
      for (const next of rest) {
        await mouse.move(...a.aim(pos(next)), { steps: 5 })
        s = lead(s, next)
        if (s.act !== act) break
      }
      await mouse.up()
      s = hold(s, -1)
    } else
      for (const next of [first, ...rest, rest.at(-1)]) {
        await a.press(rules.label(next))
        s = choose(s, next)
        if (complete(s)) break
      }
    if (!complete(s)) assert.equal(await a.state(), pack(s), 'lead ' + i)
    if (i % 60 === 31) await a.resume()
  }
  assert.ok(complete(s))
  await a.win()
})
test('A drag that leads nowhere changes nothing, and landmarks leave the flock alone', async (t) => {
  const a = await expedition(t, id, camera)
  const { mouse } = a.page
  await a.inspect('peak')
  await a.inspect('aerie')
  const ring = map.wreaths[0]
  for (const end of [null, 24, ring[1]]) {
    await mouse.move(...a.aim(pos(ring[0])))
    await mouse.down()
    if (end === 24) await mouse.move(...a.aim([4, 0.4, 19]), { steps: 6 })
    else if (end !== null) await mouse.move(...a.aim(pos(end)), { steps: 6 })
    else await a.page.locator('canvas').dispatchEvent('blur')
    await mouse.up()
    await a.frame()
    const moved = hold(lead(hold(initial(), ring[0]), ring[1]), -1)
    assert.equal(await a.state(), end === ring[1] ? pack(moved) : '')
  }
})
test('Every landmark answers, and a saved flight comes back in full motion', async (t) => {
  const a = await useCamera(t, id, camera.views, 'phoenix')
  for (const item of [
    'Wind chime',
    'Waterfall',
    'Diamond phoenix',
    'Crystal plumage',
    'Sun wheel',
    'Snow petals',
  ])
    await a.press(item)
  assert.equal(await a.state(), '')
  let s = initial()
  for (const i of map.wreaths[2].slice(0, 5)) {
    await a.press(rules.label(i))
    s = choose(s, i)
    assert.equal(await a.state(), pack(s))
  }
  await a.reload()
  await a.press('Returning feather')
  assert.equal(await a.state(), pack(recall(s, -1)))
  // A hand is faster than twelve pairs of wings, but no nest is left out.
  s = recall(s, -1)
  const path = map.wreaths[1].slice(0, 6)
  const { opening } = camera
  const spots = path.map((i) => screen(pos(i), a.page.viewportSize(), opening, opening.playView))
  await a.page.waitForTimeout(1300)
  await a.page.mouse.move(...spots[0])
  await a.page.mouse.down()
  for (const spot of spots) await a.page.mouse.move(...spot, { steps: 2 })
  await a.page.mouse.up()
  s = hold(path.slice(1).reduce(lead, hold(s, path[0])), -1)
  assert.equal(await a.state(), pack(s))
})

const noPoint = () => new Vector3()
// Bodies answer for the nest they are in, whichever nest they were born in.
const seats = (root) => {
  const flock = root.getObjectsByProperty('name', 'Fledgling')
  return map.nests.map((_, i) => flock.find((bird) => bird.userData.action === 'nest-' + i))
}
test('The plumes and coat of every bird match its nest through leads, undo and redo', async () => {
  await withIsland(
    (root, scene) => {
      const check = (s) => {
        scene.animate(0, 0)
        for (const [i, bird] of seats(root).entries()) {
          const code = read(s)[i]
          assert.equal(bird.visible, code !== rules.nobody)
          if (!bird.visible) continue
          assert.ok(bird.position.distanceTo(site[i]) < 0.5)
          const crests = [1, 2, 3].filter((n) => bird.getObjectByName('Tuft' + n).visible)
          assert.deepEqual(crests, [rules.plumesOf(code)])
          const layers = bird.getObjectsByProperty('name', 'ChickDown')
          assert.ok(layers.length > 0)
          for (const layer of layers)
            assert.equal(
              layer.material.color.getHex(),
              [0xff792b, 0x12befa, 0xef3eb1, 0xe3f4ff][rules.coatOf(code)],
            )
        }
        assert.equal(root.getObjectByName('Royal egg').visible, s.act < 2)
      }
      for (const act of [0, 1, 2]) {
        let s = at(act)
        scene.open(pack(s))
        check(s)
        const go = (k) => {
          scene.hit(k, noPoint())
          s = k.startsWith('nest')
            ? choose(s, Number(k.slice(5)))
            : recall(s, k === 'undo' ? -1 : 1)
          check(s)
        }
        for (const ring of rules.wreaths(act))
          for (const i of [...ring.slice(-2), ...ring.slice(0, 4), ring[3]]) go('nest-' + i)
        for (const k of ['undo', 'undo', 'redo', 'undo', 'undo', 'redo']) go(k)
      }
    },
    true,
    () => {},
  )
})
test('Birds fly along the garlands and land in the nest where the rules put them', () => {
  const p = new Vector3()
  for (const [wreath, ring] of map.wreaths.entries())
    for (const [i, nest] of ring.entries())
      assert.ok(flyways[wreath](i, p).distanceTo(site[nest]) < 1e-9)
  for (const act of [0, 1, 2])
    for (let wreath = 0; wreath < 3; wreath++)
      for (const steps of [1, -1, 4, -7, 10])
        for (const from of rules.wreaths(act)[wreath]) {
          const s = {
            ...at(act),
            base: rules.dawn(act).map((b, i) => (i === from ? 0 : b < 0 ? b : 3)),
          }
          const path = route(act, { wreath, steps }, from)
          const birds = rules.turn(s.base, act, { wreath, steps })
          assert.equal(rules.coatOf(birds[path.to]), 0)
          assert.equal((path.rounds(1) + 3) % 3, birds[path.to])
          assert.ok(path.fly(0, p).distanceTo(site[from]) < 1e-6)
          assert.ok(path.fly(1, p).distanceTo(site[path.to]) < 1e-6)
        }
})
test('The flock clears cups, hoop and architecture on every garland, both ways', async () => {
  await withIsland(
    (root, scene) => {
      checkTrip(camera, scene.constrainCamera)
      let i = 0
      const hit = (k) => scene.hit(k, noPoint())
      for (const act of [0, 2]) {
        scene.open(pack(at(act)))
        scene.animate(i / 12, 0)
        const check = clearance(root, 'Fledgling Firebird Clock Chime'.split(' '), {
          include: (m) => m.userData.authored,
          dynamic: true,
        })
        const run = (n) => {
          for (let j = 0; j < n; j++) {
            scene.animate(++i / 16, 1 / 16)
            check()
          }
        }
        for (const [wreath, ring] of rules.wreaths(act).entries()) {
          if (wreath === 1) for (const k of ['wheel', 'call', 'bells', 'quill']) hit(k)
          for (const nest of [ring[0], ring[1], ring[2], ring[2]]) hit('nest-' + nest)
          run(16)
          hit('undo')
          run(16)
        }
      }
    },
    false,
    () => {},
  )
})
test('All four streams and both articulated wings clear the stonework, even at the end of the train', async () => {
  await withIsland(
    (root, scene) => {
      const clear = clearance(root, ['Firebird', 'Falling water'], {
        include: (m) =>
          m.userData.studioWater || (m.userData.authored && m.material?.name !== 'Icefall'),
        deform: true,
      })
      for (let k = 0; k < 27; k++) {
        if (k % 9 === 1) scene.hit('quill', noPoint())
        scene.animate(k * 0.217, 0.217)
        clear()
      }
    },
    false,
    () => {},
  )
})
test('Chromium renders a full-body view, the crest and the eyrie', async (t) =>
  chromiumStart(t, id, ['Phoenix in flight', 'The crest', 'The eyrie', 'Crystal plumage']))
