import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { game, leaf } from './isles.mjs'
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
test('Islands from Extreme to Nightmare stand under their own difficulty with their own medal and keep their own saves', async (t) => {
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
  assert.equal(await page.locator('.tally').textContent(), '1 of 3 completed')
  assert.deepEqual(
    await page.locator('.index .row').evaluateAll((rows) => rows.map((row) => row.dataset.level)),
    ['ember-archive', 'cloudbreak-quay', 'arcades-of-elsewhere'],
  )
  const selected = page.locator('.row.current')
  for (const [id, grade] of stops) {
    await leaf(page, id)
    await selection(id)
    assert.equal(await page.locator('#atlas h1').textContent(), grade)
    assert.match(
      await selected.locator('.medallion').getAttribute('src'),
      new RegExp('/' + id + '-'),
    )
    assert.match(await page.locator('#enter').innerText(), /continue/i)
    await page.locator('#enter').tap()
    await load()
    assert.equal(await page.locator('#discovery').count(), 0)
    await page.locator('#home-button').tap()
    await selection(id)
  }
  await leaf(page, profile.last)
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
