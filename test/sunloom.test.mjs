import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { withIsland } from '../art/sunloom/assembly.mjs'
import { clearance } from './solids.mjs'
import { game, screen, chromiumStart, useCamera, checkTrip } from './isles.mjs'
import * as camera from '../src/levels/sunloom/tour.ts'
import {
  cells,
  complete,
  controls,
  fold,
  foldable,
  goal,
  initial,
  layers,
  pack,
  place,
  post,
  region,
  sew,
  sewn,
  solved,
  square,
  unpack,
  unpick,
  upgrade,
  valid,
} from '../src/levels/sunloom/rules.ts'
import { bend, drape, home, lines, slide } from '../src/levels/sunloom/folding.ts'
import { pose } from '../src/levels/sunloom/sewing.ts'
import layout from '../src/levels/sunloom/layout.json' with { type: 'json' }
const id = 'sunloom'
const { silk } = layout

// Every way to fold the silk and every square that can come under the needle.
const seams = new Map()
let ways = 0
;(function explore(folds) {
  const [x0, y0, x1, y1] = region(folds)
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const at = y * cells + x
      const list = layers({ folds, at }).sort((a, b) => a - b)
      ways++
      const key = list.join()
      if (!seams.has(key)) seams.set(key, { folds, at, list })
    }
  for (let f = 0; f < 20; f++) if (foldable(folds, f)) explore([...folds, f])
})([])
const fitting = [...seams.values()].filter(({ list }) => list.every((i) => goal[i]))
const answers = []
for (const [i, a] of fitting.entries())
  for (const [j, b] of fitting.entries()) {
    if (j < i) continue
    const left = goal.flatMap((on, k) => (on && !a.list.includes(k) && !b.list.includes(k) ? [k] : []))
    if (left.length > 8) continue
    for (const [k, c] of fitting.entries())
      if (k > j && left.every((n) => c.list.includes(n))) answers.push([a, b, c])
  }
// The buttons to press for one seam, starting from whatever is folded now.
function moves(s, { folds, at }) {
  const list = []
  let same = 0
  while (same < s.folds.length && s.folds[same] === folds[same]) same++
  if (same < s.folds.length) list.push(['fold', s.folds[same]])
  for (const f of folds.slice(same)) list.push(['fold', f])
  return [...list, ['place', at], ['sew']]
}
const apply = (s, [kind, n]) => (kind === 'fold' ? fold(s, n) : kind === 'place' ? place(s, n) : sew(s))

test('Exactly three seams give the old sail its suns, among thousands of ways to fold', () => {
  assert.ok(ways > 8000, ways + ' ways')
  assert.equal(seams.size, 585)
  assert.equal(answers.length, 1)
  // There are many large seams that fit the pattern but lead nowhere.
  assert.ok(fitting.filter(({ list }) => list.length >= 6).length >= 40)
  // Nobody gets there with a single fold less.
  assert.ok(answers[0].every(({ folds }) => folds.length === 3))
})

test('Folds, seams and saves survive every step, and every seam can be undone', () => {
  let s = initial()
  assert.equal(pack(s), '')
  for (const seam of answers[0])
    for (const move of moves(s, seam)) {
      const next = apply(s, move)
      assert.notEqual(next, s, move.join(' '))
      s = next
      const text = pack(s, true)
      assert.ok(valid(text), text)
      assert.deepEqual(unpack(text), s)
      assert.equal(solved(text), complete(s))
    }
  assert.ok(complete(s))
  // The finished sail stays as it is.
  assert.equal(fold(s, s.folds[0]), s)
  assert.equal(unpick(s, 0), s)
  assert.equal(sew(s), s)
  // A pulled thread leaves the other seams alone.
  let t = initial()
  for (const move of [
    ...moves(t, answers[0][0]),
    ['place', answers[0][0].at],
    ['place', answers[0][0].at],
    ['sew'],
  ])
    t = apply(t, move)
  assert.ok(t.seams[0] && t.seams[1])
  t = unpick(t, 0)
  assert.equal(t.seams[0], null)
  assert.ok(sewn(t).includes(1) && !sewn(t).includes(0))
  assert.deepEqual(unpack(pack(t)), t)
  // An open crease takes everything after it along.
  const folded = [2, 3, 9].reduce(fold, initial())
  assert.equal(folded.folds.length, 3)
  assert.deepEqual(fold(folded, 3).folds, [2])
  assert.equal(fold(folded, 0), folded)
  for (const text of [
    'su',
    'su----',
    'su----___',
    'su2--0___',
    'su2---__',
    'su22--___',
    'sud---___',
    pack(folded) + '!',
    pack(folded).slice(0, -1),
  ])
    assert.ok(!valid(text), text)
  // The old mill said nothing about folded silk.
  assert.equal(upgrade('sl0'), '')
  assert.equal(upgrade('sl0123456~'), '')
  assert.equal(upgrade(pack(folded)), pack(folded))
  const list = controls(pack(folded))
  assert.equal(list.filter((c) => c.id.startsWith('peg-') && c.pressed).length, 3)
  assert.match(list.find((c) => c.id === 'cell-28').description, /^8 layers/)
})

test('The silk never stretches, and its layers never pass through each other', () => {
  const at = (folds, angles, i, j) => bend(lines[i], lines[j], folds, angles, new Vector3())
  const { cell, layer } = silk
  for (const folds of [
    [2, 3, 9],
    [5, 12, 0],
    [8, 7, 2],
    [0, 9, 4],
  ])
    for (let n = 1; n <= folds.length; n++)
      for (const angle of [0.4, 1.6, 2.7, Math.PI]) {
        const now = folds.slice(0, n)
        const angles = now.map((_, k) => (k < n - 1 ? Math.PI : angle))
        const p = lines.map((_, j) => lines.map((_, i) => at(now, angles, i, j)))
        lines.forEach((z, j) =>
          lines.forEach((x, i) => {
            assert.ok(p[j][i].y > -1e-9)
            const flat = (lines[i + 1]?.u - x.u) * cell
            // The extra rows of a crease are only as long as the fold is thick.
            if (flat > 0) assert.ok(Math.abs(p[j][i].distanceTo(p[j][i + 1]) - flat) < 1e-9)
          }),
        )
        if (angle < Math.PI) continue
        // Points that share a place lie on different layers.
        const heights = new Map()
        lines.forEach((z, j) =>
          lines.forEach((x, i) => {
            if (x.s !== 0.5 || z.s !== 0.5 || !(x.u % 1) || !(z.u % 1)) return
            const q = p[j][i]
            const key = Math.round(q.x * 1000) + ' ' + Math.round(q.z * 1000)
            const list = heights.get(key) ?? []
            assert.ok(
              list.every((y) => Math.abs(y - q.y) > 0.9 * layer),
              key,
            )
            heights.set(key, [...list, q.y])
          }),
        )
      }
  // Whatever is chosen comes to lie under the needle.
  for (const k of [0, 14, 35]) {
    const p = slide(k, new Vector3()).add(home)
    assert.ok(Math.abs(p.x + ((k % cells) + 0.5) * cell - silk.needle[0]) < 1e-9)
    assert.ok(Math.abs(p.z + (Math.floor(k / cells) + 0.5) * cell - silk.needle[1]) < 1e-9)
  }
  assert.ok(drape(new Vector3(-8, silk.table, 0)).y > 2)
})

test('The eccentric drives a rigid link through a full turn', () => {
  const d = layout.machine
  for (let i = 0; i <= 360; i++) {
    const { pinZ, y, needle, tilt } = pose((i * Math.PI) / 180)
    assert.ok(Math.abs(Math.hypot(pinZ, y - d.wheel[1]) - d.eccentric) < 1e-9)
    assert.ok(Math.abs(Math.cos(tilt) * d.rod + needle - y) < 1e-9)
    assert.ok(Math.abs(Math.sin(tilt) * d.rod + d.guide[2] - pinZ) < 1e-9)
  }
})

const within = (m, name) => !!m && (m.name === name || within(m.parent, name))

test('Silk, boat, machine, shop and quay stay clear of each other', async () => {
  await withIsland(
    (root, scene) => {
      checkTrip(camera, scene.constrainCamera)
      const works =
        'Flywheel Pinion Rod Bobbin CatBody KitBody Bell Cotton SewDrawer Dress Scissor0 Scissor1 Faucet Skiff'
      const include = (m) => m.userData.authored || m.name === 'Silk'
      // The needle may only touch the silk while it sews.
      const idle = clearance(root, (works + ' Silk Needle').split(' '), { include })
      const sewing = clearance(root, (works + ' Silk').split(' '), {
        include: (m) => include(m) && !within(m, 'Needle'),
      })
      const empty = clearance(root, (works + ' Needle').split(' '), { include: (m) => m.userData.authored })
      let time = 0
      const run = (seconds, check = idle) => {
        for (let i = 0; i < seconds * 15; i++) {
          scene.animate((time += 1 / 15), 1 / 15)
          if (i % 2) check()
        }
      }
      const press = (key, seconds, check) => {
        scene.hit(key, new Vector3())
        run(seconds, check)
      }
      press('wheel', 1.6, empty)
      for (const at of [0, 5, 30, 35]) press('cell-' + at, 0.8)
      press('cell-35', 0.8)
      for (const [folds, at] of [
        [[2, 3, 9], 34],
        [[5, 6, 1], 12],
        [[0, 9, 4], 25],
      ]) {
        for (const f of folds) press('peg-' + f, 0.9)
        press('cell-' + at, 0.8)
        press('wheel', 1.8, sewing)
        press('peg-' + folds[0], 2.7)
      }
      for (const key of ['faucet', 'bell', 'drawer', 'dress', 'scissors', 'ball', 'cat', 'sail'])
        press(key, 0.4)
    },
    false,
    () => {},
  )
})

const spot = (i) => [
  home.x + ((i % cells) + 0.5) * silk.cell,
  home.y + 0.04,
  home.z + (Math.floor(i / cells) + 0.5) * silk.cell,
]
const peg = (f) => {
  const along = ((f % 5) + 1) * silk.cell
  return f < 5
    ? [home.x + along, silk.pegs.front[0], silk.pegs.front[1] + 0.21]
    : [silk.pegs.side[0], silk.pegs.side[1] + 0.21, home.z + along]
}
const needle = [silk.needle[0], 5.2, silk.needle[1]]
const reel = (i) => [layout.spools[i][0], layout.spools[i][1] + 0.5, layout.spools[i][2]]

test('A muted touch playthrough with a wrong seam, resuming and rotating a phone', async (t) => {
  const a = await game(t, id)
  await a.visit()
  await a.inspect('needle')
  const tap = (at) => a.tap(screen(at, a.page.viewportSize(), camera.opening, camera.views.needle))
  let s = initial()
  const go = async (move) => {
    const [kind, n] = move
    await tap(kind === 'fold' ? peg(n % 10) : kind === 'place' ? spot(n) : needle)
    s = apply(s, move)
    if (!complete(s)) assert.equal(await a.state(), pack(s), move.join(' '))
  }
  // Sew a sun where none belongs, and pull the thread out again.
  await go(['place', 14])
  await go(['sew'])
  await tap(reel(0))
  s = unpick(s, 0)
  assert.equal(await a.state(), pack(s))
  let steps = 0
  for (const seam of answers[0])
    for (const move of moves(s, { ...seam, folds: seam.folds })) {
      steps++
      if (steps === 3 || steps === 7 || steps === 11) {
        await a.page.setViewportSize(
          steps === 3
            ? { width: 375, height: 812 }
            : steps === 7
              ? { width: 844, height: 390 }
              : { width: 1260, height: 812 },
        )
        await a.frame()
      }
      if (steps === 5) {
        await a.reload()
        await a.inspect('needle')
        assert.equal(await a.state(), pack(s))
      }
      await go(move)
    }
  await a.win()
})

test('The silk can be folded and opened by hand', async (t) => {
  const a = await game(t, id)
  await a.visit()
  await a.inspect('needle')
  const at = (x, y) =>
    screen(
      [home.x + x * silk.cell, home.y + 0.04, home.z + y * silk.cell],
      a.page.viewportSize(),
      camera.opening,
      camera.views.needle,
    )
  const drag = async (from, to) => {
    await a.page.mouse.move(...at(...from))
    await a.page.mouse.down()
    await a.page.mouse.move(...at((from[0] + to[0]) / 2, (from[1] + to[1]) / 2), { steps: 4 })
    await a.page.mouse.move(...at(...to), { steps: 4 })
    await a.page.mouse.up()
    await a.frame()
  }
  // From the left hem over to the right one, then the front third to the back.
  await drag([0.2, 3], [5.8, 3])
  assert.equal(await a.state(), pack(fold(initial(), 2)))
  await drag([4.5, 5.8], [4.5, 2.2])
  const both = fold(fold(initial(), 2), 8)
  assert.equal(await a.state(), pack(both))
  // Pulling the last flap back opens it. A short tug changes nothing.
  await drag([4.5, 2.5], [4.5, 5])
  assert.equal(await a.state(), pack(fold(initial(), 2)))
  await drag([4.5, 2.5], [4.5, 2.8])
  assert.equal(await a.state(), pack(fold(initial(), 2)))
})

test('The coda survives a reload after keyboard play with motion and sound', async (t) => {
  const a = await useCamera(t, id, camera.views, 'sunloom')
  for (const key of [
    'Harbour cats',
    'Ball of wool',
    'Brass tap',
    'Town bell',
    'Sewing treadle',
    'Sewing drawer',
    'Dress form',
    'Tailor scissors',
    'Sea birds',
    'Old sail',
  ])
    await a.press(key)
  assert.equal(await a.state(), '')
  let s = initial()
  await a.page.waitForTimeout(1500)
  for (const seam of answers[0])
    for (const move of moves(s, seam)) {
      const [kind, n] = move
      await a.press(kind === 'fold' ? post(n % 10) : kind === 'place' ? square(n) : 'Handwheel')
      const next = apply(s, move)
      await a.page.waitForFunction(
        ([k, text]) => JSON.parse(localStorage.getItem('quiet-atlas.v2')).entries[k].state === text,
        [id, pack(next)],
      )
      await a.page.waitForTimeout(
        kind === 'fold' ? 650 * Math.max(1, Math.abs(next.folds.length - s.folds.length)) + 700 : 900,
      )
      s = next
    }
  await a.reload()
  await a.win()
})
test('Sunloom cloth and fountain shaders in Chromium', async (t) =>
  chromiumStart(t, id, ['Fitting room', 'Brass tap', 'Lanterns', 'Dress form', 'Old sail']))
