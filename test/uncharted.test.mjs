import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { game, leaf } from './isles.mjs'
import catalog from '../src/game/honours.json' with { type: 'json' }
import * as deep from '../src/levels/sunken-crown/rules.ts'
import * as green from '../src/levels/verdant-rift/rules.ts'
import * as summit from '../src/levels/diamond-phoenix/rules.ts'

const levels = ['sunken-crown', 'verdant-rift', 'diamond-phoenix']
const finished = Object.keys(catalog.badges)
  .filter((id) => !levels.includes(id))
  .slice(0, 14)
const partial = [
  deep.pack(deep.select(deep.initial(), 7)),
  green.pack(green.invoke(green.initial(), 'seal-3')),
  summit.pack(summit.choose(summit.initial(), 1)),
]
test('The hardest three difficulties have their own medals and independent checkpoints after a transfer', async (t) => {
  const a = await game(t, levels[0])
  const p = a.page
  const transfer = {
    game: 'the-quiet-atlas',
    version: 2,
    last: levels[0],
    volume: 33,
    rest: true,
    still: true,
    entries: Object.fromEntries([
      ...finished.map((id) => [id, { state: '', completed: true }]),
      ...levels.map((id, i) => [id, { state: partial[i], completed: false }]),
    ]),
  }
  assert.ok(partial.every(Boolean))
  await p.goto(a.base)
  await p.waitForSelector('#home .loaded canvas')
  await p.click('#settings')
  await p.click('.progress summary')
  const file = (data) =>
    p.locator('input[type=file]').setInputFiles({
      name: 'islands.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    })
  for (const [j, id] of levels.entries()) {
    await file({ ...transfer, entries: { [id]: { state: partial[j] + '!', completed: false } } })
    await p.getByText(/not a compatible/).waitFor()
  }
  await file(transfer)
  await p.getByText('Load save', { exact: true }).click()
  await p.click('#dismiss')
  await p.click('#begin')
  const selected = async (id) => {
    await p.waitForSelector('.row.current[data-level="' + id + '"]')
    await p.waitForSelector('#atlas .loaded canvas')
    await a.frame()
  }
  await selected(levels[0])
  assert.equal(await p.locator('.tally').textContent(), '0 of 2 completed')
  assert.deepEqual(
    await p.locator('.row').evaluateAll((list) => list.map((b) => b.dataset.level)),
    ['sunken-crown', 'thousand-lamps'],
  )
  for (const id of levels) {
    const medal = catalog.badges[id]
    const rank = catalog.ranks[medal.rank - 1].name
    await leaf(p, id)
    await selected(id)
    assert.equal(await p.locator('#atlas h1').textContent(), rank)
    await p.locator('.grade').tap()
    await p.waitForSelector('#badge-case[open]')
    assert.equal(await p.locator('.token .earned').count(), 14)
    assert.equal(
      await p.locator('.showpiece .rank').getAttribute('aria-label'),
      'Difficulty ' + medal.rank + ' of 10, ' + rank,
    )
    assert.equal(await p.locator('.showpiece .rank-scale .lit').count(), medal.rank)
    assert.equal(await p.locator('.token[aria-pressed=true]').getAttribute('data-level'), id)
    assert.equal(await p.locator('.showpiece h3').innerText(), medal.title)
    assert.equal(await p.locator('.presentation .medallion.earned').count(), 0)
    await p.keyboard.press('Escape')
    await p.locator('#enter').tap()
    await a.load()
    assert.equal(await p.locator('#discovery').count(), 0)
    await p.locator('#home-button').tap()
    await selected(id)
    assert.match(await p.locator('#enter').innerText(), /continue/i)
  }
  await p.click('.back')
  await p.waitForSelector('#home .loaded')
  await p.click('#settings')
  await p.click('.progress summary')
  const exportFile = p.waitForEvent('download')
  await p.getByText('Download save').click()
  assert.deepEqual(JSON.parse(await readFile(await (await exportFile).path(), 'utf8')), transfer)
})
