import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { game } from './isles.mjs'
import atlas from '../src/game/honours.json' with { type: 'json' }

const ids = Object.keys(atlas.badges)

test('Every island has a detailed photograph for both shapes of the book', async () => {
  const seen = new Set()
  for (const id of ids)
    for (const layout of ['wide', 'tall']) {
      const file = await readFile(new URL(`../src/assets/previews/${id}-${layout}.webp`, import.meta.url))
      assert.equal(file.toString('latin1', 0, 4) + file.toString('latin1', 8, 12), 'RIFFWEBP')
      // The extended header holds the transparency flag and the size.
      assert.equal(file.toString('latin1', 12, 16), 'VP8X', id)
      assert.ok(file[20] & 16, id + ' lets the paper show through')
      const width = file.readUIntLE(24, 3) + 1,
        height = file.readUIntLE(27, 3) + 1
      assert.ok(width >= 1000 && height >= 650, `${id} ${layout} ${width} × ${height}`)
      seen.add(file.toString('base64'))
    }
  assert.equal(seen.size, ids.length * 2)
})

test('A chosen island appears at once, and islands passed over on the way are never loaded', async (t) => {
  const a = await game(t, ids[0]),
    p = a.page
  await p.goto(a.base + '#/atlas/' + ids[0])
  await p.waitForSelector('#atlas .loaded canvas')
  // Hold back the models. The photographs must not depend on them.
  const models = []
  let release
  const held = new Promise((done) => (release = done))
  await p.route('**/*.glb', async (route) => {
    models.push(route.request().url())
    await held
    await route.continue()
  })
  await p.locator('.row.current').focus()
  for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowDown')
  await p.waitForSelector(`.row.current[data-level="${ids[3]}"]`)
  await p.waitForFunction(
    (id) => {
      const image = document.querySelector('.photograph img')
      return image.complete && image.naturalWidth > 0 && image.currentSrc.includes(id)
    },
    ids[3],
  )
  assert.equal(await p.locator('.viewport.loaded').count(), 0)
  assert.equal(await p.locator('.waiting').count(), 0)
  assert.ok(await p.locator('.photograph img').isVisible())
  release()
  await p.waitForSelector('#atlas .loaded canvas')
  assert.equal(models.length, 1)
  await p.waitForFunction(
    () => getComputedStyle(document.querySelector('.photograph')).visibility === 'hidden',
  )
})
