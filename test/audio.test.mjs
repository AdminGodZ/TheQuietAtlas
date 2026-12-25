import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import test from 'node:test'
import { game } from './isles.mjs'
import atlas from '../src/game/honours.json' with { type: 'json' }
import samples from '../src/assets/audio/samples.json' with { type: 'json' }
import { scores, harmony } from '../src/audio/scores.ts'
import { callers, ensemble, measure, resolution } from '../src/audio/performance.ts'

test('Every location has a distinct score with playable parts and field recordings', () => {
  const places = ['observatory', 'atlas', ...Object.keys(atlas.badges)]
  assert.deepEqual(Object.keys(scores).sort(), places.sort())
  const themes = new Set()
  const openings = new Set()
  const endings = new Set()
  const ensembles = {}
  for (const [id, score] of Object.entries(scores)) {
    assert.ok(score.seconds > 0 && score.beats > 0 && score.bars.length >= 8)
    assert.ok(score.entry > 0.3, id + ' starts before the previous room is silent')
    for (const [name, speed, amp, start = 0] of score.field) {
      assert.ok(samples.field[name][2] > samples.rate * 5)
      assert.ok(speed > 0 && amp > 0 && start >= 0 && start < 1)
    }

    // Inspect the actual notes the conductor sends, including the backing
    // parts. Distinct melody data alone can't catch a shared string bed.
    const group = new Set()
    const players = {
      play(name, pitch, at, duration, gain, pan) {
        assert.ok(samples.instruments[name]?.length, id + ' instrument ' + name)
        assert.ok(pitch >= 24 && pitch <= 96 && at >= 0 && duration > 0 && gain > 0)
        assert.ok(Math.abs(pan) <= 1)
        group.add(name)
      },
      clip(name, at, gain, pan, rate) {
        assert.ok(Math.abs(pan) <= 1)
        assert.ok(samples.effects[name]?.length && at >= 0 && gain > 0 && rate > 0)
      },
    }
    themes.add(JSON.stringify(score.bars))
    for (const [, ...line] of score.bars) {
      assert.ok(line.length && line.every((n) => n === -1 || n === 0 || (n >= 24 && n <= 96)))
    }
    const cycle = score.form.length * score.bars.length
    for (let i = 0; i < cycle; i++) {
      assert.equal(harmony(score, i).length, 4)
      measure(players, score, i, i * score.seconds)
      if (i === 1) {
        assert.ok(group.size, id)
        openings.add([...group].sort().join())
      }
    }
    ensembles[id] = new Set(group)
    resolution(players, score, 0)
    assert.deepEqual(ensemble(score).sort(), [...group].sort(), id + ' downloads another ensemble')
    endings.add(JSON.stringify(score.coda))
  }
  assert.equal(themes.size, places.length)
  assert.equal(
    openings.size,
    places.length,
    'each opening pair of bars has its own instrumentation',
  )
  assert.equal(endings.size, places.length)
  assert.deepEqual(
    [...ensembles['still-water']].filter((name) => ensembles.observatory.has(name)),
    [],
  )
  const islands = Object.keys(atlas.badges)
  assert.deepEqual(
    [...ensembles[islands[0]]].filter((name) => islands.every((id) => ensembles[id].has(name))),
    [],
  )
})

test('Every instrument outside the scores is one that its place has downloaded', async () => {
  const folder = new URL('../src/', import.meta.url)
  let found = 0
  for (const name of await readdir(folder, { recursive: true })) {
    if (!name.endsWith('.ts') || name.endsWith('scores.ts')) continue
    const place = name.match(/^levels\/([^/]+)/)?.[1]
    const known = new Set([...callers, ...(place ? ensemble(scores[place]) : [])])
    for (const [, played] of (await readFile(new URL(name, folder), 'utf8')).matchAll(/\.play\(\s*'(\w+)'/g)) {
      // A cue can share its name with an instrument, as the horn does.
      if (!samples.instruments[played]) continue
      found++
      assert.ok(known.has(played), name + ' plays the ' + played)
    }
  }
  assert.ok(found > 5)
})

test('High notes get progressively softer without shifting pitch or lowering the bass', () => {
  const notes = [48, 66, 72, 78, 84, 91]
  const heard = []
  resolution(
    { play: (_, pitch, _at, _duration, gain) => heard.push({ pitch, gain }) },
    { coda: notes.map((pitch) => ['piano', pitch, 0, 1, 1]) },
    0,
  )
  assert.deepEqual(heard.map((note) => note.pitch), notes)
  const gains = heard.map((note) => note.gain)
  assert.deepEqual(gains.slice(0, 2), [1, 1])
  assert.ok(gains[1] > gains[2] && gains[2] > gains[3] && gains[3] > gains[4])
  assert.deepEqual(gains.slice(4), [0.5, 0.5])
})

test('The live mix plays samples only after opt-in, and resumes without a second context or duplicate fetches', async (t) => {
  const { page, base } = await game(t, 'still-water')
  const requests = []
  page.on('request', (r) => {
    if (r.url().endsWith('.mp3')) requests.push(r.url())
  })
  const heard = () => requests.map((url) => url.split('/').pop().split('-')[0]).sort()
  const needed = (...places) => {
    const files = places.flatMap((id) => [...ensemble(scores[id]), ...scores[id].field.map(([name]) => name)])
    return [...new Set(['effects', ...callers, ...files])].map((name) => name.split('-')[0]).sort()
  }
  await page.addInitScript(() => {
    window.contexts = []
    // Follow each file into its decoded buffer, to know what a source plays.
    const read = Response.prototype.arrayBuffer
    Response.prototype.arrayBuffer = async function () {
      return Object.assign(await read.call(this), { from: this.url })
    }
    const decode = BaseAudioContext.prototype.decodeAudioData
    BaseAudioContext.prototype.decodeAudioData = async function (data) {
      const { from } = data
      return Object.assign(await decode.call(this, data), { from })
    }
    window.starts = { loops: 0, notes: 0, hits: 0 }
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      const file = this.buffer?.from
      if (file) window.starts[this.loop ? 'loops' : file.includes('/effects-') ? 'hits' : 'notes']++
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
      if (!window.meter) return false
      const frame = new Float32Array(meter.fftSize)
      meter.getFloatTimeDomainData(frame)
      return starts.notes > 0 && starts.loops > 0 && frame.some((v) => Math.abs(v) > 0.001)
    })
  await page.click('#sound')
  await playing()
  await page.waitForFunction((count) => performance.getEntriesByType('resource')
    .filter((entry) => entry.name.endsWith('.mp3')).length === count, needed('observatory').length)
  assert.deepEqual(heard(), needed('observatory'))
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
  assert.deepEqual(heard(), needed('observatory', 'atlas'))
  await page.click('#sound')
})
