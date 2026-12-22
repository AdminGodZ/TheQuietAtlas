import assert from 'node:assert/strict'
import test from 'node:test'
import { game } from './isles.mjs'
import atlas from '../src/game/honours.json' with { type: 'json' }
import samples from '../src/assets/audio/samples.json' with { type: 'json' }
import { scores, harmony } from '../src/audio/scores.ts'

test('Every location has a distinct score with playable parts and field recordings', () => {
  const places = ['observatory', 'atlas', ...Object.keys(atlas.badges)]
  assert.deepEqual(Object.keys(scores).sort(), places.sort())
  const themes = new Set()
  for (const score of Object.values(scores)) {
    assert.ok(score.seconds > 0 && score.bars.length >= 8)
    themes.add(JSON.stringify(score.bars))
    for (const name of score.voices) assert.ok(samples.instruments[name].length)
    for (const [name, speed, amp] of score.field) {
      assert.ok(samples.effects[name][0][2] > samples.rate * 5)
      assert.ok(speed > 0 && amp > 0)
    }
    if (score.drum) assert.ok(samples.effects[score.drum[0]])
    for (const slot of score.figure) assert.ok(Number.isInteger(slot) && slot >= -1 && slot <= 7)
    score.bars.forEach(([_, ...line], i) => {
      assert.equal(harmony(score, i).length, 4)
      assert.ok(line.length && line.every((n) => n === 0 || (n >= 24 && n <= 96)))
    })
  }
  assert.equal(themes.size, places.length)
})

test('The live mix plays samples only after opt-in, and resumes without a second context or duplicate fetches', async (t) => {
  const { page, base } = await game(t, 'still-water')
  const requests = []
  page.on('request', (r) => {
    if (r.url().endsWith('.mp3')) requests.push(r.url())
  })
  await page.addInitScript(() => {
    window.contexts = []
    window.starts = { loops: 0, notes: 0, hits: 0 }
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      const length = this.buffer?.duration
      if (length > 60) window.starts[this.loop ? 'loops' : length > 200 ? 'notes' : 'hits']++
      return start.apply(this, args)
    }
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args)
        window.contexts.push(this)
      }
      createDynamicsCompressor() {
        const node = super.createDynamicsCompressor()
        window.meter = this.createAnalyser()
        node.connect(window.meter)
        return node
      }
    }
  })
  await page.goto(base)
  await page.waitForSelector('#home .loaded')
  assert.deepEqual(requests, [])
  assert.equal(await page.evaluate(() => contexts.length), 0)
  const playing = () =>
    page.waitForFunction(() => {
      const frame = new Float32Array(meter.fftSize)
      meter.getFloatTimeDomainData(frame)
      return starts.notes > 0 && starts.loops > 0 && frame.some((v) => Math.abs(v) > 0.001)
    })
  await page.click('#sound')
  await playing()
  assert.equal(requests.length, 2)
  await page.click('#sound')
  await page.waitForFunction(() => contexts[0].state === 'suspended')
  const before = await page.evaluate(() => ({ ...starts }))
  await page.click('#sound')
  await page.waitForFunction(
    (prev) => starts.loops > prev.loops && starts.notes > prev.notes,
    before,
  )
  await playing()
  await page.click('#begin')
  await page.waitForSelector('#atlas .loaded')
  const pageStart = await page.evaluate(() => ({ ...starts }))
  await page.keyboard.press('ArrowRight')
  await page.waitForFunction((prev) => starts.hits > prev.hits, pageStart)
  await page.waitForSelector('#atlas .loaded')
  assert.equal(await page.evaluate(() => starts.loops), pageStart.loops)
  assert.equal(await page.evaluate(() => contexts.length), 1)
  assert.equal(requests.length, 2)
  await page.click('#sound')
})
