import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { game } from './isles.mjs'
import * as cloud from '../src/levels/cloudbreak-quay/rules.ts'
import * as rain from '../src/levels/rain-bell/rules.ts'
import * as sphinx from '../src/levels/saffron-sphinx/rules.ts'
import * as fjord from '../src/levels/ivory-fjord/rules.ts'
import * as finale from '../src/levels/last-meridian/rules.ts'

const stops = [
  ['cloudbreak-quay', 'Extreme', cloud.pack(cloud.board(cloud.initial(), 0))],
  ['rain-bell', 'Insane', rain.pack(rain.adjust(rain.initial(), 4))],
  ['saffron-sphinx', 'Insane', sphinx.pack(sphinx.walk(sphinx.initial(), 1))],
  ['ivory-fjord', 'Nightmare', fjord.pack(fjord.flag(fjord.listen(fjord.initial(), 2), 11, true))],
  ['last-meridian', 'Nightmare', finale.pack(finale.eclipse(finale.toll(finale.initial(), 5)))],
]
test('The third chapter shows a named rank and distinct medal for each island, keeps its own saves, and wraps at the ends of the book', async (t) => {
  const { base, page, frame, load } = await game(t, stops[0][0])
  const done = { state: '', completed: true }
  const profile = {
    game: 'the-quiet-atlas',
    version: 2,
    volume: 46,
    rest: true,
    still: true,
    last: stops[0][0],
    entries: {
      'winter-quarters': done,
      'ember-archive': done,
      ...Object.fromEntries(stops.map(([id, , state], i) => [id, { state, completed: i === 2 }])),
    },
  }
  await page.goto(base)
  await page.waitForSelector('#home .loaded')
  await page.click('#settings')
  await page.click('.progress summary')
  async function upload(data) {
    await page.locator('input[type=file]').setInputFiles({
      name: 'expedition.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    })
  }
  for (const [id, , code] of stops) {
    assert.ok(code)
    await upload({ ...profile, entries: { [id]: { state: code + '?', completed: false } } })
    await page.getByText(/not a compatible/).waitFor()
  }
  await upload(profile)
  await page.getByText('Load save', { exact: true }).click()
  await page.click('#dismiss')
  await page.click('#begin')
  const selection = async (id) => {
    await page.waitForSelector('.row.current[data-level="' + id + '"]')
    await page.waitForSelector('#atlas .loaded canvas')
    await frame()
  }
  await selection(profile.last)
  assert.equal(await page.locator('.tally').textContent(), '3 of 27 completed')
  assert.match(await page.locator('.pagination').innerText(), /Chapter III/)
  assert.deepEqual(
    await page.locator('.index .row').evaluateAll((rows) => rows.map((row) => row.dataset.level)),
    stops.map(([id]) => id),
  )
  const selected = page.locator('.row.current')
  for (const [i, [id, grade]] of stops.entries()) {
    if (i !== 0) await selected.press('ArrowRight')
    await selection(id)
    assert.equal(await page.locator('.degree').textContent(), grade)
    assert.equal(await selected.locator('.rank-name').textContent(), grade)
    assert.match(
      await selected.locator('.medallion').getAttribute('src'),
      new RegExp('/' + id + '-'),
    )
    assert.equal(await page.locator('.grade .rank-scale i').count(), 10)
    assert.match(await page.locator('#enter').innerText(), /continue/i)
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [844, 390],
      [390, 844],
      [880, 790],
      [1280, 821],
    ]) {
      await page.setViewportSize({ width, height })
      await frame()
      const layout = await page.evaluate(() => {
        const list = document.querySelector('.index')
        const page = document.querySelector('.recto').getBoundingClientRect()
        const grade = document.querySelector('.grade').getBoundingClientRect()
        const blockers = Array.from(document.querySelectorAll('#enter,.index .row,.turn'))
          .filter((el) => {
            const r = el.getBoundingClientRect()
            if (!r.width) return false
            const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
            return (
              !el.contains(hit) ||
              r.left < 0 ||
              r.right > innerWidth + 1 ||
              r.bottom > innerHeight + 1 ||
              r.top < 0
            )
          })
          .map((el) => el.getAttribute('aria-label') || el.dataset.level || el.id)
        return {
          blockers,
          scroll: list.scrollHeight > list.clientHeight + 1,
          clipped: Array.from(list.querySelectorAll('.name')).some(
            (el) => el.scrollWidth > el.clientWidth + 1,
          ),
          spill: grade.left < page.left || grade.right > page.right,
        }
      })
      assert.deepEqual(
        layout,
        { blockers: [], scroll: false, clipped: false, spill: false },
        id + ' at ' + width + ' x ' + height,
      )
    }
    await page.locator('#enter').tap()
    await load()
    assert.equal(await page.locator('#discovery').count(), 0)
    await page.locator('#home-button').tap()
    await selection(id)
  }
  await selected.press('Home')
  await selection('still-water')
  await selected.press('End')
  await selection('mantis-court')
  await selected.press('ArrowRight')
  await selection('still-water')
  await selected.press('ArrowLeft')
  await selection('mantis-court')
  for (const id of ['arcades-of-elsewhere', 'diamond-phoenix']) {
    await page.getByRole('button', { name: 'Previous page' }).tap()
    await selection(id)
  }
  await page.getByRole('button', { name: 'Previous page' }).tap()
  await selection('last-meridian')
  await page.getByRole('button', { name: 'Previous page' }).tap()
  await selection('ember-archive')
  await page.getByRole('button', { name: 'Next page' }).tap()
  await selection(profile.last)
  await page.click('.back')
  await page.waitForSelector('#home .loaded')
  await page.click('#settings')
  await page.click('.progress summary')
  const event = page.waitForEvent('download')
  await page.getByText('Download save').click()
  const save = JSON.parse(await readFile(await (await event).path(), 'utf8'))
  assert.deepEqual(save, profile)
})
