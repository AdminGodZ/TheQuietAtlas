import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { game } from './isles.mjs'
import * as hollow from '../src/levels/mooncap-hollow/rules.ts'
import * as sun from '../src/levels/sunloom/rules.ts'
import * as deep from '../src/levels/sounding-deep/rules.ts'
import * as ember from '../src/levels/ember-archive/rules.ts'

const second = ['porcelain-spring', 'mooncap-hollow', 'sunloom', 'sounding-deep', 'ember-archive']
const progress = (state) => ({ state, completed: false })
const done = { state: '', completed: true }
const start = hollow.initial()
const partial = {
  'mooncap-hollow': progress(
    hollow.pack(
      hollow.adjust(
        start,
        start.findIndex((mask, i) => hollow.rotatable(i) && hollow.rotate(mask, 1) !== mask),
        1,
      ),
    ),
  ),
  sunloom: progress(sun.pack(sun.toggle(sun.initial(), 0))),
  'sounding-deep': progress(deep.pack(deep.shift(deep.initial(), 0, 1))),
  'ember-archive': progress(ember.pack(ember.change(ember.initial(), 0, 1))),
}
const file = {
  game: 'the-quiet-atlas',
  version: 2,
  still: true,
  volume: 38,
  last: second.at(-1),
  entries: { 'still-water': done, 'porcelain-spring': done, ...partial },
}
test('Both chapters share an atlas, transfer progress and remain touchable on small screens', async (t) => {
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
  assert.equal(await page.locator('.tally').innerText(), '2 of 9 completed')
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
  await selected('still-water')
  await page.locator('.row.current').press('End')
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
