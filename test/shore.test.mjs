import { test } from 'node:test'
import assert from 'node:assert/strict'
import { acts, along, cells, turn, views } from '../src/levels/fourth-shore/rules.ts'
import { chord, cut, layers, pass, sliceAt } from '../src/levels/fourth-shore/space.ts'
import { grown, lit } from '../src/levels/fourth-shore/places.ts'
import { swing } from '../src/levels/fourth-shore/swing.ts'

const near = (a, b, text, far = 1e-6) => assert.ok(Math.abs(a - b) < far, `${text}: ${a} and ${b}`)
const reach = [0.5, 0.5, 0.5]
const middle = (c) => [0, 1, 2].map((axis) => along(c, axis) + 0.5)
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
