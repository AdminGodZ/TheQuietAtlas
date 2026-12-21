import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { game } from './isles.mjs'
import catalog from '../src/game/honours.json' with { type: 'json' }
import * as deep from '../src/levels/sunken-crown/rules.ts'
import * as green from '../src/levels/verdant-rift/rules.ts'
import * as summit from '../src/levels/diamond-phoenix/rules.ts'

const levels = ['sunken-crown', 'verdant-rift', 'diamond-phoenix']
const partial = [
  deep.pack(deep.select(deep.initial(), 7)),
  green.pack(green.invoke(green.initial(), 'seal-3')),
  summit.pack(summit.choose(summit.initial(), 1)),
]
test('The Uncharted has three ranks, medals, and independent checkpoints after a transfer', async (t) => {
  const a = await game(t, levels[0])
  const p = a.page
  const transfer = {
    game: 'the-quiet-atlas',
    version: 2,
    last: levels[0],
    volume: 33,
    still: true,
    entries: Object.fromEntries(
      Object.keys(catalog.badges).map((id, i) => [
        id,
        { state: i < 14 ? '' : partial[i - 14], completed: i < 14 },
      ]),
    ),
  }
  assert.ok(partial.every(Boolean))
  await p.goto(a.base)
  await p.waitForSelector('#home .loaded canvas')
  await p.click('#settings')
  await p.click('.progress summary')
  const file = (data) =>
    p
      .locator('input[type=file]')
      .setInputFiles({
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
  assert.match(await p.locator('.pagination').innerText(), /Chapter IV/)
  assert.equal(await p.locator('.tally').textContent(), '14 of 17 completed')
  assert.deepEqual(
    await p.locator('.row').evaluateAll((list) => list.map((b) => b.dataset.level)),
    levels,
  )
  for (const [i, id] of levels.entries()) {
    const medal = catalog.badges[id]
    const rank = catalog.ranks[medal.rank - 1].name
    if (i) await p.locator('.row.current').press('ArrowRight')
    await selected(id)
    assert.equal(await p.locator('.row.current .rank-name').textContent(), rank)
    assert.equal(
      await p.locator('.grade .rank').getAttribute('aria-label'),
      'Difficulty ' + (i + 8) + ' of 10, ' + rank,
    )
    assert.equal(await p.locator('.grade .rank-scale g').count(), 10)
    assert.equal(await p.locator('.grade .rank-scale g > path:nth-child(3)').count(), medal.rank)
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [390, 844],
      [732, 412],
      [844, 390],
      [880, 790],
      [1180, 743],
    ]) {
      await p.setViewportSize({ width, height })
      await a.frame()
      const { spill, clipped, available } = await p.evaluate(() => {
        const boundary = document.querySelector('.recto').getBoundingClientRect()
        const label = document.querySelector('.grade')
        const grade = label.getBoundingClientRect()
        const btn = document.querySelector('#enter')
        const at = btn.getBoundingClientRect()
        return {
          spill: grade.left < boundary.left || grade.right > boundary.right,
          clipped: label.scrollWidth > label.clientWidth + 1 || grade.bottom > at.top,
          available: btn.contains(
            document.elementFromPoint(at.x + at.width / 2, at.y + at.height / 2),
          ),
        }
      })
      assert.deepEqual(
        { spill, clipped, available },
        { spill: false, clipped: false, available: true },
        id + ' at ' + width + ' by ' + height,
      )
    }
    await p.locator('.grade').tap()
    await p.waitForSelector('#badge-case[open]')
    assert.equal(await p.locator('.token .earned').count(), 14)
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
