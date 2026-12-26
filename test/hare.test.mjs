import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { game, screen, board, chromiumStart, useCamera, checkTrip } from './isles.mjs'
import { withIsland } from '../art/hare-hill/assembly.mjs'
import { ground, spots } from '../src/levels/hare-hill/ground.ts'
import * as camera from '../src/levels/hare-hill/tour.ts'
import * as r from '../src/levels/hare-hill/rules.ts'
import site from '../src/levels/hare-hill/layout.json' with { type: 'json' }

const id = 'hare-hill'
// Five nights that lead to the top, found the way a very patient player would: every hare
// tries all nights that hold more hedges open than the ones before.
const nights = (() => {
  const bit = (stone, t) => 1n << BigInt(t * r.stones.length + stone)
  const size = (x) => x.toString(2).replaceAll('0', '').length
  let fronts = [{ open: 0n, runs: [] }]
  for (;;) {
    const all = new Map()
    for (const { open, runs } of fronts) {
      let layer = new Map([['', { at: r.burrow, held: 0n, run: [r.burrow] }]])
      for (let t = 0; t < r.beats; t++) {
        const later = new Map()
        for (const { at, held, run } of layer.values())
          for (const { to, hedge } of [{ to: at, hedge: -1 }, ...r.next[at]]) {
            if (hedge >= 0 && !(open & bit(hedge, t))) continue
            if (to === r.summit) return [...runs, [...run, to]]
            const stone = r.stones.indexOf(to)
            const now = stone < 0 ? held : held | bit(stone, t + 1)
            if (!later.has(to + ':' + now))
              later.set(to + ':' + now, { at: to, held: now, run: [...run, to] })
          }
        layer = later
      }
      for (const { held, run } of layer.values())
        if (!all.has(open | held)) all.set(open | held, { open: open | held, runs: [...runs, run] })
    }
    fronts = []
    for (const one of [...all.values()].sort((a, b) => size(b.open) - size(a.open)))
      if (!fronts.some(({ open }) => (one.open & open) === one.open)) fronts.push(one)
  }
})()
// The same nights as single leaps. Between two of them the next hare wakes up.
const leaps = nights.flatMap((run, i) => [...(i ? [-1] : []), ...run.slice(1)])
const leap = (s, to) => (to < 0 ? r.dawn(s) : r.hop(s, to))
const after = (count) => leaps.slice(0, count).reduce(leap, r.initial())

test('Every hare stands where the rules say, and the scene saves each leap as it is made', async () => {
  assert.equal(nights.length, r.hares)
  let saved = ''
  await withIsland(
    (root, stage) => {
      checkTrip(camera, stage.constrainCamera)
      const things = new Map()
      root.traverse((o) => things.set(o.userData.action, o))
      for (const { id } of r.controls(''))
        if (!/^(wait|run|back|recall-0)$/.test(id)) assert.ok(things.has(id), id + ' cannot be touched')
      const at = (name) => things.get(name).parent.getWorldPosition(new Vector3())
      const home = r.next.map((_, i) => things.get('place-' + i).getWorldPosition(new Vector3()))
      home.forEach((p, i) => {
        assert.ok(Math.abs(p.x - spots[i][0]) < 1e-6 && Math.abs(p.z - spots[i][1]) < 1e-6)
        // Nobody can stand on two places at once.
        for (const q of home.slice(0, i)) assert.ok(p.distanceTo(q) > 1.9)
      })
      let s = r.initial()
      for (const to of leaps) {
        stage.hit(to < 0 ? 'dawn' : 'place-' + to, new Vector3())
        stage.animate(0, 0)
        root.updateMatrixWorld(true)
        s = leap(s, to)
        if (r.complete(s)) break
        assert.equal(saved, r.pack(s))
        const crowd = s.map((run, i) => {
          const p = at((i === s.length - 1 ? 'hare-' : 'ghost-') + i)
          const place = run[Math.min(r.beat(s), run.length - 1)]
          assert.ok(Math.hypot(p.x - home[place].x, p.z - home[place].z) < 0.95, `hare ${i} at ${place}`)
          assert.ok(p.y > ground(p.x, p.z) - 0.05)
          return p
        })
        for (const [i, p] of crowd.entries())
          for (const q of crowd.slice(0, i)) assert.ok(p.distanceTo(q) > 0.4, 'two hares in one place')
      }
      assert.ok(r.complete(r.unpack(saved)))
    },
    true,
    (state) => (saved = state),
  )
})

const inPlay = () => camera.opening.playView
const locate = (a, at, view) => {
  const size = a.page.viewportSize()
  return screen(at, size, camera.opening, view ? camera.views[view] : board(camera.opening, size))
}
const top = (i) => {
  const [x, z] = spots[i]
  return [x, ground(x, z) + (r.stones.includes(i) ? 0.8 : 0) + 0.3, z]
}
async function resume(a, count) {
  await a.page.evaluate(
    ([id, state]) => {
      const book = JSON.parse(localStorage.getItem('quiet-atlas.v2') || '{}')
      const entries = { ...book.entries, [id]: { state, completed: false } }
      localStorage.setItem('quiet-atlas.v2', JSON.stringify({ last: id, ...book, entries }))
    },
    [id, r.pack(after(count))],
  )
  await a.reload()
}

test('Five nights can be played with a finger, on a laptop and on a phone held either way', async (t) => {
  const a = await game(t, id)
  await a.visit()
  const sizes = [
    [1240, 770],
    [390, 844],
    [844, 390],
    [1024, 768],
    [390, 844],
  ]
  let s = r.initial()
  for (const to of leaps) {
    if (r.beat(s) === 0) {
      const [width, height] = sizes[s.length - 1]
      await a.page.setViewportSize({ width, height })
      await a.reload()
    }
    // Any touch on the hill begins the next night.
    await a.tap(locate(a, top(to < 0 ? r.burrow : to)))
    s = leap(s, to)
    if (!r.complete(s)) assert.equal(await a.state(), r.pack(s))
  }
  assert.ok(r.complete(s))
  await a.win()
})

test('The moon turns the hour back, a touch calls hares home, and a resting finger lets them run again', async (t) => {
  const a = await game(t, id)
  await a.visit()
  // The moon is far away: it is seen in one direction from wherever the camera stands.
  const moon = (hour) => {
    const { target, width, height, yaw, pitch } = inPlay(),
      { opening } = camera
    const size = a.page.viewportSize(),
      shape = size.width / size.height
    const far =
      (opening.distance * Math.max(height, width / shape)) / Math.max(opening.height, opening.width / shape)
    const f = (hour / r.beats) * 2 - 1,
      rad = Math.PI / 180
    const across = f * site.moon.across * rad,
      up = (site.moon.low + site.moon.high * Math.cos((f * Math.PI) / 2)) * rad
    const eye = new Vector3()
      .setFromSphericalCoords(far, Math.PI / 2 - pitch, yaw)
      .add(new Vector3(...target))
    const way = new Vector3(Math.sin(across) * Math.cos(up), Math.sin(up), -Math.cos(across) * Math.cos(up))
    return locate(a, eye.addScaledVector(way, 60).toArray())
  }
  const drag = async (from, to) => {
    await a.page.mouse.move(...moon(from))
    await a.page.mouse.down()
    await a.page.mouse.move(...moon(to), { steps: 6 })
    await a.page.mouse.up()
    await a.frame()
  }
  // A few beats into the second night.
  const s = after(r.beats + 1 + 5)
  await resume(a, r.beats + 1 + 5)
  await drag(5, 9)
  assert.equal(await a.state(), r.pack(s), 'looking ahead changes nothing')
  // The moon stays where it was left. From there the hand can go anywhere, still only looking.
  await drag(9, 2)
  assert.equal(await a.state(), r.pack(s), 'looking back changes nothing either')
  // A touch beside the moon moves it by one beat, and so do the two buttons.
  await a.tap(moon(2 + 1.75))
  await a.tap(moon(3 + 1.75))
  await a.tap(moon(4 - 1.75))
  await a.press('Look one beat later')
  await a.press('Look one beat later')
  await a.press('Look one beat later')
  await a.press('Look one beat earlier')
  assert.equal(await a.state(), r.pack(s), 'stepping changes nothing')
  // Now it is back at the real hour. Only from there it turns back time.
  await drag(5, 2)
  assert.equal(await a.state(), r.pack([s[0], s[1].slice(0, 3)]))
  await drag(2, 0)
  // An empty nest, seen from close by. One touch calls both hares home.
  await a.inspect('burrow')
  const [x, z] = site.nests[0]
  const nest = locate(a, [x, site.burrow.floor + 0.15, z], 'burrow')
  await a.tap(nest)
  assert.equal(await a.state(), r.pack(r.initial()))
  // Both still know their way. A finger that rests on them lets them run it again, and the
  // second one waits where it had been called back.
  await a.page.click('#recenter')
  const rest = async ([x, y], [dx, dy] = [0, 0]) => {
    await a.page.mouse.move(x, y)
    await a.page.mouse.down()
    await a.page.waitForTimeout(600)
    if (dx || dy) await a.page.mouse.move(x + dx, y + dy, { steps: 4 })
    await a.page.mouse.up()
    await a.frame()
  }
  const door = locate(a, top(r.burrow))
  await rest(door)
  assert.equal(await a.state(), r.pack([s[0]]))
  await a.tap(door)
  await rest(door)
  const again = [s[0], [...s[1], ...Array(r.beats - 5).fill(s[1].at(-1))]]
  assert.equal(await a.state(), r.pack(again))
  // At nightfall the ghosts sit beside the hare that is awake. Whoever lets go of one sends it
  // home, but a finger that slides away changes nothing.
  await a.tap(door)
  const [bx, bz] = spots[r.burrow]
  const ghost = locate(a, [bx + 0.65, ground(bx + 0.65, bz - 0.22) + 0.45, bz - 0.22])
  await rest(ghost, [30, 40])
  assert.equal(await a.state(), r.pack([...again, [r.burrow]]))
  await rest(ghost)
  assert.equal(await a.state(), r.pack(r.initial()))
  // The last hare wastes its night. A touch on the moon gives it another one.
  const late = leaps.length - nights.at(-1).length + 1
  await resume(a, late)
  for (let i = 0; i < r.beats; i++) await a.press('Wait here')
  await a.press('Begin the night again')
  assert.equal(await a.state(), r.pack(after(late)))
})

test('A visit by keyboard with everything in motion, and a reload while the sun comes up', async (t) => {
  const a = await useCamera(t, id, camera.views, 'hill')
  for (const label of [
    'Tall stone',
    'Old stones',
    'Sleeping hares',
    'Dew pond',
    'Barn owl',
    'Rowing boat',
    'Watch the night go by',
  ])
    await a.press(label)
  assert.equal(await a.state(), '')
  // The last beats of the third night, the turn of the night and the first leaps of the fourth.
  const from = 3 * r.beats
  await resume(a, from)
  let s = after(from)
  const step = async (to) => {
    const label =
      to < 0 ? 'Begin the night again' : to === r.run(s).at(-1) ? 'Wait here' : 'To the ' + r.name(to)
    await a.press(label.replace(/^(To the )(.)/, (_, to, c) => to + c.toLowerCase()))
    s = leap(s, to)
    assert.equal(await a.state(), r.pack(s))
  }
  for (const to of leaps.slice(from, from + 6)) await step(to)
  await a.press('Take back one beat')
  assert.equal(await a.state(), r.pack(r.back(s)))
  await resume(a, leaps.length - 2)
  s = after(leaps.length - 2)
  for (const to of leaps.slice(-2)) await step(to)
  await a.page.waitForTimeout(1500)
  assert.equal(await a.page.locator('#discovery').count(), 0)
  await a.reload()
  await a.win()
})

test('The night sky, the ghosts and the grass are drawn on Chromium too', async (t) => {
  const a = await chromiumStart(t, id, ['Tall stone', 'Dew pond', 'Barn owl', 'Watch the night go by'])
  await resume(a, leaps.length - 1)
  await a.tap(locate(a, top(r.summit)))
  // Without motion the morning is there at once, and the save is empty again for the next visit.
  await a.page.waitForSelector('#discovery')
})
