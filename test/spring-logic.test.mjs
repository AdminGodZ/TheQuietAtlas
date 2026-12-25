import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import * as spring from '../src/levels/porcelain-spring/rules.ts'
import { close, drift, exact, eyes, spots } from '../src/levels/porcelain-spring/gaze.ts'
import { opening, orbit, tour } from '../src/levels/porcelain-spring/tour.ts'

const {
  initial,
  pack,
  unpack,
  valid,
  solved,
  upgrade,
  fits,
  find,
  slide,
  turn,
  homes,
  paintings,
  slots,
  steps,
} = spring
// Everything a player can set up, for one painting.
function* setups(found) {
  for (let a = 0; a < slots; a++)
    for (let b = 0; b < slots; b++)
      for (let n = 0; n < steps ** 3; n++)
        yield {
          found,
          screens: [a, b],
          lanterns: [n % steps, Math.floor(n / steps) % steps, Math.floor(n / steps ** 2)],
        }
}
const place = ({ target, yaw, pitch }, far = opening.distance) =>
  new Vector3().setFromSphericalCoords(far, Math.PI / 2 - pitch, yaw).add(new Vector3(...target))

test('Every setup of the screens and lanterns survives a save, and nothing else does', () => {
  const seen = new Set()
  for (const found of [0, 1, 2, 3])
    for (const s of setups(found)) {
      const text = pack(s)
      seen.add(text)
      assert.deepEqual(unpack(text), s)
      assert.equal(valid(text), text !== '')
      assert.equal(solved(text), false)
      assert.equal(solved(pack(s, true)), found === paintings.length)
    }
  assert.equal(seen.size, 4 * slots ** 2 * steps ** 3)
  for (const wrong of [
    'bp',
    'bp000000',
    'bp400000',
    'bp050000',
    'bp000008',
    'bp300000',
    'bp000001!',
    'bp00000a',
  ])
    assert.equal(valid(wrong), wrong === 'bp000000', wrong)
})

test('Each painting needs its own setup, and none is right by accident', () => {
  assert.equal(fits(initial()), false)
  let previous
  for (const [found] of paintings.entries()) {
    const right = [...setups(found)].filter(fits)
    // Pieces that carry no stroke of a picture may stand anywhere.
    const free = [
      ...homes(found).screens.map((h) => (h === null ? slots : 1)),
      ...homes(found).lanterns.map((h) => (h === null ? steps : 1)),
    ]
    assert.equal(
      right.length,
      free.reduce((a, b) => a * b, 1),
    )
    assert.ok(right.length / (slots ** 2 * steps ** 3) < 0.017)
    // What was right for one picture is wrong for the next.
    if (previous) assert.ok(previous.every((s) => !fits({ ...s, found })))
    previous = right
    for (const s of right.slice(0, 40)) {
      const next = find(s)
      assert.equal(next.found, found + 1)
      assert.deepEqual([next.screens, next.lanterns], [s.screens, s.lanterns])
    }
  }
  const lost = initial()
  assert.equal(find(lost), lost)
})

test('Screens stop at the ends of their rails and lanterns turn all the way round', () => {
  let s = initial()
  assert.equal(slide(s, 0, s.screens[0]), s)
  assert.equal(slide(s, 0, 99).screens[0], slots - 1)
  assert.equal(slide(s, 1, -3).screens[1], 0)
  assert.equal(slide(s, 5, 1), s)
  for (let i = 0; i < steps; i++) s = turn(s, 1)
  assert.deepEqual(s, initial())
  assert.deepEqual(turn(turn(s, 2, -1), 2), s)
  const won = { ...s, found: paintings.length }
  assert.equal(turn(won, 0), won)
  assert.equal(slide(won, 0, 1), won)
})

test('Turning the island is enough to reach every spot, also with the arrow keys', () => {
  // One press of a key, as the view handles it.
  const across = 15 * 0.0066,
    up = 17 * 0.005
  const nearest = (from, to, press) => from + Math.round((to - from) / press) * press
  for (const [i, spot] of spots.entries()) {
    assert.ok(drift(eyes[i], i) < 1e-6)
    assert.ok(drift(place(spot), i) < 1e-6)
    for (const from of [opening, ...spots.slice(0, i)]) {
      assert.ok(drift(place(from), i) > 2 * close, 'a spot must not be in sight already')
      const pose = {
        ...spot,
        yaw: nearest(from.yaw, spot.yaw, across),
        pitch: nearest(from.pitch, spot.pitch, up),
      }
      assert.ok(drift(place(pose), i) < exact * 0.85, 'spot ' + i)
    }
    // Four degrees to the side is not good enough. A little zoom does no harm.
    assert.ok(drift(place({ ...spot, yaw: spot.yaw + 0.07 / Math.cos(spot.pitch) }), i) > exact)
    assert.ok(drift(place({ ...spot, pitch: spot.pitch + 0.07 }), i) > exact)
    assert.ok(drift(place(spot, 38), i) < exact)
    assert.ok(drift(place(spot, 28), i) > exact)
  }
  assert.equal(drift(eyes[0], paintings.length), Infinity)
})

test('No tour gives a painting away', () => {
  for (const aspect of [0.46, 1, 1.6, 2.2]) {
    const far = ({ width, height }) =>
      (opening.distance * Math.max(height, width / aspect)) /
      Math.max(opening.height, opening.width / aspect)
    for (const [path, long] of [
      [tour, 38.4],
      [orbit, 12],
    ])
      for (let t = 0; t < long; t += 0.05) {
        const eye = place(path(t), far(path(t)))
        for (const i of paintings.keys()) assert.ok(drift(eye, i) > exact * 1.5, `${i} at ${t}`)
      }
  }
})

test('Games from the old workshop start over and keep nothing broken', () => {
  for (const old of ['p1234', 'p0237~', 'p0237!', 'pabcd']) {
    assert.equal(upgrade(old), '')
    assert.equal(valid(old), false)
  }
  for (const s of [initial(), { ...initial(), found: 2 }]) assert.equal(upgrade(pack(s)), pack(s))
  const list = spring.controls(pack(turn(initial(), 0)))
  assert.equal(new Set(list.map((c) => c.id)).size, list.length)
  assert.equal(new Set(list.map((c) => c.label)).size, list.length)
  assert.equal(
    list.find((c) => c.id === 'globe-0').description,
    `Turned to ${((initial().lanterns[0] + 1) % steps) + 1} of ${steps}`,
  )
})
