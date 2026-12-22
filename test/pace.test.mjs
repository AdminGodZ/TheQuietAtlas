import test from 'node:test'
import assert from 'node:assert/strict'
import { pacing } from '../src/world/pace.ts'

const target = 1000 / 60
// Frames wait for the screen, so a span is a whole number of refreshes.
const screen = (ms, refresh = target) => Math.max(1, Math.ceil(ms / refresh - 0.02)) * refresh
function play(pace, cost, frames = 1500) {
  let changes = 0
  for (let i = 0; i < frames; i++) if (pace.frame(cost(pace.scale), target)) changes++
  return changes
}

test('a fast machine always draws every pixel', () => {
  const pace = pacing()
  assert.equal(
    play(pace, (s) => screen(3 + 9 * s * s)),
    0,
  )
  assert.equal(pace.scale, 1)
})

test('a slow graphics card gives up only as many pixels as it needs', () => {
  const pace = pacing()
  const cost = (s) => screen(3 + 27 * s * s)
  play(pace, cost)
  assert.ok(pace.scale < 1 && pace.scale > 0.7, String(pace.scale))
  assert.ok(cost(pace.scale) < target * 1.34)
})

test('the picture never drops below its lowest resolution', () => {
  const pace = pacing()
  play(pace, (s) => 20 + 200 * s * s)
  assert.ok(pace.scale >= 0.59)
})

test('a browser held to 30 frames keeps its full resolution', () => {
  const pace = pacing()
  assert.equal(
    play(pace, () => 1000 / 30),
    3,
  )
  assert.equal(pace.scale, 1)
})

test('an occasional hitch or a pause changes nothing', () => {
  const pace = pacing()
  let i = 0
  assert.equal(
    play(pace, () => (++i % 9 === 0 ? 70 : i % 200 === 0 ? 5000 : target)),
    0,
  )
})

test('the next island may win back resolution', () => {
  const pace = pacing()
  play(pace, (s) => 3 + 27 * s * s)
  const low = pace.scale
  pace.restart()
  assert.ok(pace.scale > low)
  play(pace, () => target)
  assert.ok(pace.scale > low)
})

test('a scene that grows heavy later is still kept steady', () => {
  const pace = pacing()
  play(pace, () => target)
  const cost = (s) => screen(3 + 22 * s * s)
  play(pace, cost)
  assert.ok(pace.scale < 1)
  assert.equal(cost(pace.scale), target)
  assert.equal(play(pace, cost), 0)
})
