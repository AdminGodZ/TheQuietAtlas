import test from 'node:test'
import assert from 'node:assert/strict'
import { game } from './isles.mjs'
import atlas from '../src/game/honours.json' with { type: 'json' }

const ids = Object.keys(atlas.badges)
const names = atlas.ranks.map(({ name }) => name)
const spread = (rank) => ids.filter((id) => atlas.badges[id].rank === rank)

// The pages themselves need no live island, so leave those on the shelf.
async function open(t, at, solved = []) {
  const a = await game(t, ids[0], { viewport: { width: 1440, height: 900 } })
  await a.page.route(/\.(glb|bin)$/, () => {})
  await a.page.addInitScript((solved) => {
    const entries = Object.fromEntries(solved.map((id) => [id, { state: '', completed: true }]))
    localStorage.setItem('quiet-atlas.v2', JSON.stringify({ entries }))
  }, solved)
  await a.page.goto(a.base + '#/atlas/' + at)
  await a.page.waitForSelector('.row.current')
  return a.page
}
const current = (page) => page.locator('.row.current').getAttribute('data-level')

test('A bookmark for each difficulty opens its own two pages, with its islands and nothing else', async (t) => {
  const page = await open(t, ids[0], ['still-water', 'mooncap-hollow'])
  assert.deepEqual(await page.locator('.bookmark').evaluateAll((list) => list.map((b) => b.ariaLabel)), names)
  const drawings = new Set()
  // Backwards, so that every bookmark is pressed while it lies somewhere else.
  for (const rank of [...names.keys()].map((i) => i + 1).reverse()) {
    const islands = spread(rank)
    await page.getByRole('button', { name: names[rank - 1], exact: true }).click()
    await page.waitForSelector(`.sheets[data-rank="${rank}"]`)
    assert.equal(await current(page), islands[0])
    assert.equal(await page.locator('#atlas h1').innerText(), names[rank - 1])
    const list = await page.locator('.row').evaluateAll((rows) => rows.map((r) => r.dataset.level))
    assert.deepEqual(list, islands)
    const done = islands.filter((id) => ['still-water', 'mooncap-hollow'].includes(id)).length
    assert.equal(await page.locator('.tally').innerText(), `${done} of ${islands.length} completed`)
    // The bookmarks of the pages that are turned lie on the left.
    assert.equal(await page.locator('.bookmark.turned').count(), rank - 1)
    assert.equal(await page.locator('.bookmark[aria-current=page]').getAttribute('data-rank'), '' + rank)
    for (const [i, id] of islands.entries()) {
      if (i) await page.locator(`.row[data-level="${id}"]`).click()
      await page.waitForSelector(`.row.current[data-level="${id}"]`)
      const shown = await page.locator('.mark').evaluateAll((marks) => marks.map((m) => m.matches('.shown')))
      assert.deepEqual(
        shown,
        islands.map((other) => other === id),
        id,
      )
      assert.match(await page.locator('.grade').innerText(), new RegExp(`^Level ${ids.indexOf(id) + 1}, `))
    }
    for (const src of await page.locator('.page > .art').evaluateAll((art) => art.map((a) => a.src)))
      drawings.add(src)
  }
  assert.equal(drawings.size, 20)
  // On the Easy pages a bud opens for each solved island.
  const sprigs = await page.locator('.sprig').evaluateAll((list) => list.map((s) => /flower/.test(s.src)))
  assert.deepEqual(sprigs, [true, false, false])
})

test('Arrow keys run through the whole book by difficulty and wrap at its ends', async (t) => {
  const page = await open(t, ids[0])
  const press = async (key, id) => {
    await page.locator('.row.current').press(key)
    await page.waitForSelector(`.row.current[data-level="${id}"]`)
    assert.equal(await page.evaluate(() => document.activeElement.dataset.level), id)
  }
  for (const id of [...ids.slice(1), ids[0]]) await press('ArrowRight', id)
  await press('ArrowLeft', ids.at(-1))
  await press('Home', ids[0])
  await press('End', ids.at(-1))
  await press('PageDown', ids[0])
  await press('PageDown', spread(2)[0])
  await press('ArrowDown', spread(2)[1])
  await press('PageUp', ids[0])
  await press('PageUp', spread(10)[0])
})

test('Every page keeps its names, medals and buttons clear of each other in all window sizes', async (t) => {
  const page = await open(t, ids[0])
  for (const [width, height] of [
    [1024, 640],
    [1024, 768],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [2560, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    for (const name of names) {
      await page.getByRole('button', { name, exact: true }).click()
      await page.waitForFunction((name) => document.querySelector('#atlas h1').innerText === name, name)
      const flaws = await page.evaluate(() => {
        const flaws = []
        const box = (el) => el.getBoundingClientRect()
        const inside = (a, b) =>
          a.x >= b.x && a.y >= b.y && a.right <= b.right + 1 && a.bottom <= b.bottom + 1
        const touch = (a, b) => a.right > b.x && b.right > a.x && a.bottom > b.y && b.bottom > a.y
        // Text only fills a part of its own line.
        const ink = (el) => {
          const range = document.createRange()
          range.selectNodeContents(el)
          // Letters leave some of the height of their line free.
          const { x, y, width, height } = range.getBoundingClientRect()
          return new DOMRect(x, y + height * 0.15, width, height * 0.7)
        }
        const reach = (el, at = box(el)) =>
          el.contains(document.elementFromPoint(at.x + at.width / 2, at.y + at.height / 2))
        const [verso, recto] = [...document.querySelectorAll('.page')].map(box)
        const rows = [...document.querySelectorAll('.row')]
        const texts = [
          ...document.querySelectorAll('#atlas h1, .tally'),
          ...rows.flatMap((row) => [...row.querySelectorAll('.name, small')]),
        ]
        const pins = rows.map((row) => row.querySelector('.pin'))
        for (const el of [...texts, ...pins])
          if (!inside(el.matches('.pin') ? box(el) : ink(el), verso))
            flaws.push('off the page: ' + el.textContent)
        for (const [i, a] of texts.entries())
          for (const b of [...texts.slice(i + 1), ...pins])
            if (touch(ink(a), box(b).width && b.matches('.pin') ? box(b) : ink(b)))
              flaws.push(a.textContent + ' touches ' + (b.textContent || b.alt || 'a medal'))
        for (const row of rows)
          for (const part of [row.querySelector('.pin'), row.querySelector('.name')])
            if (
              !row.contains(
                document.elementFromPoint(
                  box(part).x + box(part).width / 2,
                  box(part).y + box(part).height / 2,
                ),
              )
            )
              flaws.push('out of reach: ' + row.dataset.level)
        const caption = [...document.querySelectorAll('.caption > *')]
        for (const [i, el] of caption.entries()) {
          if (!inside(ink(el), recto)) flaws.push('off the page: ' + el.textContent)
          if (i && touch(ink(caption[i - 1]), box(el))) flaws.push(el.textContent + ' is too high')
        }
        for (const el of document.querySelectorAll('.grade, #enter, .bookmark, .tools button'))
          if (!reach(el)) flaws.push('out of reach: ' + (el.ariaLabel || el.textContent))
        for (const el of [...texts, document.querySelector('.grade')])
          if (parseFloat(getComputedStyle(el).fontSize) < 12) flaws.push('too small: ' + el.textContent)
        return flaws
      })
      assert.deepEqual(flaws, [], `${name} at ${width} × ${height}`)
    }
  }
})
