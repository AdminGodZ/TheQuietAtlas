import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { game } from './isles.mjs'
import * as hollow from '../src/levels/mooncap-hollow/rules.ts'
import * as sun from '../src/levels/sunloom/rules.ts'
import * as deep from '../src/levels/sounding-deep/rules.ts'
import * as ember from '../src/levels/ember-archive/rules.ts'

const second = ['porcelain-spring', 'mooncap-hollow', 'sunloom', 'sounding-deep', 'ember-archive']
const third = ['cloudbreak-quay', 'rain-bell', 'saffron-sphinx', 'ivory-fjord', 'last-meridian']
const progress = (state) => ({ state, completed: false })
const done = { state: '', completed: true }
const partial = {
  'mooncap-hollow': progress(hollow.pack(hollow.swap(hollow.initial(), 0, 1))),
  sunloom: progress(sun.pack(sun.fold(sun.initial(), 0))),
  'sounding-deep': progress(deep.pack(deep.pull(deep.initial(), 1))),
  'ember-archive': progress(ember.pack(ember.open(ember.initial(), 0))),
}
const file = {
  game: 'the-quiet-atlas',
  version: 2,
  still: true,
  volume: 38,
  rest: false,
  last: second.at(-1),
  entries: { 'still-water': done, 'porcelain-spring': done, ...partial },
}
test('The original chapters share an atlas, transfer progress and remain touchable on small screens', async (t) => {
  const { page, base, frame, load } = await game(t, second.at(-1))
  await page.goto(base)
  await page.waitForSelector('#home .loaded canvas')
  await page.click('#settings')
  await page.click('.progress summary')
  const upload = (data) =>
    page.locator('input[type=file]').setInputFiles({
      name: 'chapter.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    })
  for (const [key, value] of Object.entries(partial)) {
    assert.ok(value.state)
    await upload({ ...file, entries: { [key]: progress(value.state + '?') } })
    await page.getByText(/not a compatible/).waitFor()
  }
  await upload(file)
  await page.getByText('Load save', { exact: true }).click()
  await page.click('#dismiss')
  await page.click('#begin')
  const current = () => page.locator('.row.current').getAttribute('data-level')
  async function selected(id) {
    await page.waitForSelector('.row.current[data-level="' + id + '"]')
    await page.waitForSelector('#atlas .loaded canvas')
    await frame()
    assert.equal(await current(), id)
  }
  await selected(file.last)
  assert.equal(await page.locator('.tally').innerText(), '2 of 27 completed')
  assert.deepEqual(
    await page.locator('.index .row').evaluateAll((list) => list.map((b) => b.dataset.level)),
    second,
  )
  assert.equal(
    await page
      .locator('.row .entry small')
      .allTextContents()
      .then((v) => v.filter((x) => x === 'In progress').length),
    4,
  )
  const resize = async (width, height) => {
    await page.setViewportSize({ width, height })
    await frame()
    const issues = await page.evaluate(() => {
      const index = document.querySelector('.index')
      const flags = []
      for (const el of document.querySelectorAll(
        '.index .row,.index .turn,.pagination .turn,#enter',
      )) {
        const q = el.getBoundingClientRect()
        if (q.width === 0) continue
        const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2)
        if (
          !el.contains(hit) ||
          q.top < 0 ||
          q.left < 0 ||
          q.right > innerWidth + 1 ||
          q.bottom > innerHeight + 1
        )
          flags.push(el.dataset.level || el.id || el.ariaLabel)
      }
      if (index.scrollHeight > index.clientHeight + 1) flags.push('scrolled list')
      const name = index.querySelector('.current .name')
      if (name.scrollWidth > name.clientWidth + 1) flags.push('clipped label')
      return flags
    })
    assert.deepEqual(issues, [], width + ' × ' + height)
    assert.equal(await page.locator('.pagination .turn:visible').count(), 2)
    assert.equal(await page.locator('.index .row:visible').count(), width > height ? 5 : 1)
  }
  for (const [width, height] of [
    [1300, 812],
    [880, 790],
    [844, 390],
    [568, 320],
    [375, 812],
    [320, 568],
  ])
    await resize(width, height)
  await page.getByRole('button', { name: 'Next page' }).tap()
  await selected('cloudbreak-quay')
  await page.getByRole('button', { name: 'Next page' }).tap()
  await selected('sunken-crown')
  await page.getByRole('button', { name: 'Next page' }).tap()
  await selected('paper-harbour')
  await page.getByRole('button', { name: 'Next page' }).tap()
  await selected('hare-hill')
  await page.getByRole('button', { name: 'Next page' }).tap()
  await selected('still-water')
  await page.getByRole('button', { name: 'Next page' }).tap()
  await selected(second[0])
  await resize(320, 568)
  assert.match(await page.locator('#enter').innerText(), /replay/i)
  for (const id of second.slice(1)) {
    await page.getByRole('button', { name: 'Next level' }).tap()
    await selected(id)
    assert.match(await page.locator('#enter').innerText(), /continue/i)
    await page.locator('#enter').tap()
    await load()
    assert.equal(await page.locator('#discovery').count(), 0)
    await page.locator('#home-button').tap()
    await selected(id)
  }
  await page.setViewportSize({ width: 1112, height: 782 })
  await page.locator('.row.current').press('ArrowRight')
  await selected('cloudbreak-quay')
  await page.locator('.row.current').press('ArrowLeft')
  await selected(file.last)
  await page.click('.back')
  await page.waitForSelector('#home .loaded')
  await page.click('#settings')
  await page.click('.progress summary')
  const event = page.waitForEvent('download')
  await page.getByText('Download save').click()
  const save = JSON.parse(await readFile(await (await event).path(), 'utf8'))
  assert.deepEqual(save, file)
})

test('A new island link in a tab with an atlas history returns to that island', async (t) => {
  const { page, base, load } = await game(t, 'sunloom')
  for (const [previous, target] of [
    ['atlas/mooncap-hollow', 'sunloom'],
    ['atlas', 'ember-archive'],
  ]) {
    await page.goto(base + '#/' + previous)
    await page.waitForSelector('#atlas .loaded')
    await page.goto(base + '#/level/' + target)
    await load()
    if (target === 'sunloom') await page.click('#home-button')
    else await page.keyboard.press('Escape')
    await page.waitForSelector('#atlas .loaded')
    assert.equal(await page.locator('#atlas .row.current').getAttribute('data-level'), target)
  }
})

test('Wave crests never print a ring on the atlas page', async (t) => {
  const islands = [
    'still-water',
    'blossom-line',
    'winter-quarters',
    'velvet-tide',
    ...second,
    ...third,
    'sunken-crown',
    'verdant-rift',
    'diamond-phoenix',
  ]
  const { page, base } = await game(t, islands[0], {
    motion: true,
    viewport: { width: 390, height: 844 },
  })
  await page.goto(base + '#/atlas/' + islands[0])
  for (const [index, id] of islands.entries()) {
    if (index > 0) await page.locator('.row.current').press('ArrowRight')
    await page.waitForSelector('.row.current[data-level="' + id + '"]')
    const canvas = page.locator('#atlas .loaded canvas')
    await canvas.waitFor()
    const samples = await canvas.evaluate(async (c) => {
      const gl = c.getContext('webgl2')
      const w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight
      const row = new Uint8Array(w * 4)
      // On a phone, the front of some islands extends down to the margin.
      // The strip just left of the shoreline is bare paper on every page.
      const width = Math.floor(w * 0.045),
        height = Math.floor(h * 0.2)
      const strip = new Uint8Array(width * height * 4)
      const samples = []
      for (let frame = 0; frame < 18 && samples.length < 3; frame++) {
        await new Promise(requestAnimationFrame)
        // WebGL clears the buffer between presentations. Ignore display
        // refreshes where the 30 Hz miniature hasn't drawn a fresh frame.
        gl.readPixels(0, Math.floor(h / 2), w, 1, gl.RGBA, gl.UNSIGNED_BYTE, row)
        let center = 0
        for (let i = 3; i < row.length; i += 4) if (row[i] > 128) center++
        if (center < w * 0.1) continue
        gl.readPixels(
          Math.floor(w * 0.04),
          Math.floor(h * 0.2),
          width,
          height,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          strip,
        )
        let specks = 0
        for (let i = 3; i < strip.length; i += 4) if (strip[i] > 32) specks++
        samples.push(specks / (strip.length / 4))
      }
      return samples
    })
    assert.equal(samples.length, 3, id + ' has a live preview')
    // Allow a few petals or leaves to drift across the margin.
    assert.ok(Math.max(...samples) < 0.025, id + ' ink outside the island ' + samples)
  }
})
