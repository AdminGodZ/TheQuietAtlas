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
      const small = await readFile(
        new URL(`../src/assets/previews/${id}-small-${layout}.webp`, import.meta.url),
      )
      assert.equal(small.readUIntLE(24, 3) + 1, 480)
      assert.ok(Math.abs((480 * height) / width - small.readUIntLE(27, 3) - 1) <= 1, id + ' keeps its shape')
      assert.ok(small[20] & 16 && small.length < 60_000, id + ' ' + small.length)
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

test('Browsing the atlas fetches only nearby previews and shares model data across selections', async (t) => {
  const { page, base } = await game(t, ids[0])
  const models = [], textures = [], photos = new Set()
  page.on('request', (req) => {
    const path = new URL(req.url()).pathname
    if (path.endsWith('.glb')) models.push(path)
    if (path.endsWith('.bin')) textures.push(path)
    if (path.endsWith('.webp') && !path.includes('-small-')) photos.add(ids.find((id) => path.includes(id)))
  })
  const photo = (id) => page.waitForRequest('**/' + id + '-wide-*.webp')
  const neighbours = Promise.all([photo(ids[1]), photo(ids.at(-1))])
  await page.goto(base + '#/atlas/' + ids[0])
  await page.waitForSelector('#atlas .loaded canvas')
  await neighbours
  assert.deepEqual(photos, new Set([ids[0], ids[1], ids.at(-1)]))
  assert.equal(models.length, 1)
  assert.ok(textures.length > 0)

  const hover = photo(ids[2])
  await page.locator(`.row[data-level="${ids[2]}"]`).hover()
  await hover
  await page.locator(`.row[data-level="${ids[1]}"]`).click()
  await page.waitForSelector(`.row.current[data-level="${ids[1]}"]`)
  await page.waitForSelector('#atlas .loaded canvas')
  assert.equal(models.length, 2)
  assert.equal(photos.size, 4)
  assert.equal(new Set(textures).size, textures.length, 'downloaded the same texture buffer twice')
})

test('Badges, ranks and every island have a picture at hand before anybody asks', async (t) => {
  const { page, base } = await game(t, ids[0])
  const arrived = new Set()
  page.on('requestfinished', (req) => arrived.add(req.url().split('/').pop()))
  await page.goto(base)
  await page.waitForSelector('#home .loaded')
  const small = () => [...arrived].filter((name) => name.includes('-small-wide-')).length
  for (let i = 0; i < 100 && small() < ids.length; i++) await page.waitForTimeout(50)
  assert.equal(small(), ids.length)
  // From here on, no other picture gets through.
  await page.route(/\.(svg|webp)$/, () => {})
  const complete = (selector) =>
    page.evaluate((selector) => {
      const images = [...document.querySelectorAll(selector)]
      return images.length && images.every((image) => image.complete && image.naturalWidth > 0)
    }, selector)
  await page.click('#badges')
  assert.ok(await complete('#badge-case .token img'))
  assert.ok(await complete('#badge-case .presentation img'))
  await page.getByRole('button', { name: 'Difficulty ranks' }).click()
  assert.ok(await complete('#badge-case .ladder img'))
  await page.keyboard.press('Escape')
  await page.click('#about')
  assert.ok(await complete('#about-game li img'))
  await page.keyboard.press('Escape')

  // The photograph of a far island cannot arrive, so its small copy stands in.
  await page.click('#begin')
  await page.getByRole('button', { name: 'Next page' }).click()
  await page.waitForSelector(`.row.current[data-level="${ids[4]}"]`)
  const picture = page.locator('.photograph.coming img')
  assert.match(await picture.evaluate((img) => getComputedStyle(img).backgroundImage), new RegExp(ids[4] + '-small-'))
})

test('Data saver leaves even adjacent and hovered photographs on demand', async (t) => {
  const { page, base, frame } = await game(t, ids[0])
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } })
  })
  const images = []
  page.on('request', (req) => {
    if (req.url().endsWith('.webp')) images.push(req.url())
  })
  await page.goto(base + '#/atlas/' + ids[0])
  await page.locator('.photograph img').evaluate((img) => img.decode())
  await page.locator(`.row[data-level="${ids[2]}"]`).hover()
  await page.waitForTimeout(250)
  await frame()
  assert.equal(images.length, 1)
  assert.ok(images[0].includes(ids[0]))
})
