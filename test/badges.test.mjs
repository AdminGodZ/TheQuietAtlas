import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { game } from './isles.mjs'
import { ranks, award, difficulty } from '../src/game/honours.ts'
import atlas from '../src/game/honours.json' with { type: 'json' }
import { pattern } from '../src/levels/still-water/rules.ts'

const names = [
  'Easy',
  'Normal',
  'Hard',
  'Very Hard',
  'Extreme',
  'Insane',
  'Nightmare',
  'Hell',
  'Near Impossible',
  'Impossible',
]
const ids = Object.keys(atlas.badges)
test('Ten ordered ranks and an original piece of enamel for each of seventeen islands', async () => {
  assert.equal(ids.length, 17)
  assert.deepEqual(
    ranks.map((r) => r.name),
    names,
  )
  const designs = new Set(),
    objects = new Set()
  for (const [i, id] of ids.entries()) {
    const { rank, title } = award({ id })
    assert.equal(rank, i < 14 ? Math.floor(i / 2) + 1 : i - 6)
    assert.equal(difficulty({ id }), names[rank - 1])
    const art = await readFile(
      new URL('../src/assets/badges/' + id + '.svg', import.meta.url),
      'utf8',
    )
    assert.match(art, /viewBox="-130 -132 260 268"/)
    assert.ok(art.includes('<title>' + title + ' · ' + names[rank - 1] + '</title>'))
    assert.ok(!/undefined|NaN|https?:\/\/(?!www.w3.org\/)/.test(art))
    designs.add(art.split('<g clip-path="url(#face)">')[1].split('</svg>')[0])
    objects.add(title)
  }
  assert.equal(designs.size, ids.length)
  assert.equal(objects.size, ids.length)
})

test('A real completion grants a badge once, it remains in the book and it survives a replay and reload', async (t) => {
  const a = await game(t, ids[0]),
    p = a.page
  await a.visit()
  await p.setViewportSize({ width: 568, height: 320 })
  const solve = async () => {
    for (const [i, set] of pattern.entries())
      if (set) await p.locator('#instruments .switch').nth(i).press('Enter')
    await p.waitForSelector('#discovery')
    await p.waitForSelector('#discovery .medallion.earned')
  }
  await solve()
  assert.match(await p.locator('.award-name').innerText(), /New badge/)
  await p.locator('#view-badges').tap()
  await p.waitForSelector('#badge-case[open]')
  assert.match(await p.locator('.total').innerText(), /^1 of /)
  await p.keyboard.press('Escape')
  await p.locator('#return').tap()
  await p.waitForSelector('#atlas .loaded')
  await p.locator('.stamp').tap()
  await p.waitForSelector('#badge-case[open]')
  assert.equal(await p.locator('.presentation .earned').count(), 1)
  await p.getByRole('button', { name: 'Close badges' }).click()
  await p.locator('#enter').tap()
  await a.load()
  await solve()
  assert.doesNotMatch(await p.locator('.award-name').innerText(), /New badge/)
  await p.click('#reset')
  await a.reload()
  await p.click('#home-button')
  await p.waitForSelector('#atlas .loaded')
  assert.equal(await p.locator('.current .earned').count(), 1)
  assert.equal(await p.locator('.stamp .earned').count(), 1)
})

test('Earlier saves automatically display earned pins, and visiting a locked medal changes no progress', async (t) => {
  const a = await game(t, ids[0]),
    p = a.page
  const saved = {
    game: 'the-quiet-atlas',
    version: 2,
    last: ids[2],
    volume: 20,
    still: true,
    entries: {
      [ids[0]]: { completed: true, state: '' },
      [ids[2]]: { completed: true, state: '' },
      [ids[4]]: { completed: true, state: '' },
      [ids[12]]: { completed: true, state: '' },
    },
  }
  await p.addInitScript(
    (profile) => localStorage.setItem('quiet-atlas.v2', JSON.stringify(profile)),
    saved,
  )
  await p.goto(a.base)
  await p.waitForSelector('#home .loaded canvas')
  await p.click('#badges')
  await p.waitForSelector('#badge-case[open]')
  const visibleIds = await p.locator('.token').evaluateAll((list) => list.map((b) => b.dataset.level))
  assert.deepEqual(visibleIds, ids.slice(0, visibleIds.length))
  assert.equal(await p.locator('.token .earned').count(), 4)
  assert.equal(await p.locator('.token[aria-pressed=true]').getAttribute('data-level'), saved.last)
  await p.getByRole('button', { name: 'Difficulty ranks' }).click()
  const ranks = await p.locator('.ladder li').allTextContents()
  assert.equal(ranks.length, 10)
  for (const [i, name] of names.entries()) assert.ok(ranks[i].includes(name))
  await p.getByRole('button', { name: 'Collection', exact: true }).click()
  await p.setViewportSize({ width: 320, height: 568 })
  await p.locator('.token').last().tap()
  const last = visibleIds.at(-1)
  assert.equal(await p.locator('.presentation .earned').count(), 0)
  assert.match(await p.locator('.earned-state').textContent(), /Complete this level/)
  await p.locator('.token').last().press('ArrowRight')
  assert.equal(await p.locator('.token[aria-pressed=true]').getAttribute('data-level'), ids[0])
  await p.keyboard.press('End')
  assert.equal(await p.locator('.token[aria-pressed=true]').getAttribute('data-level'), last)
  await p.locator('.find').tap()
  await p.waitForSelector('#atlas .loaded')
  assert.equal(await p.locator('.row.current').getAttribute('data-level'), last)
  await p.click('#badge-book')
  await p.waitForSelector('#badge-case[open]')
  await p
    .locator('#badge-case img')
    .evaluateAll((pics) => Promise.all(pics.map((img) => img.decode())))
  assert.equal(await p.locator('.token .earned').count(), 4)
  await p.keyboard.press('Escape')
  assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('quiet-atlas.v2'))), saved)
})
