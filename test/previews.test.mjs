import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { game, leaf } from './isles.mjs'
import atlas from '../src/game/honours.json' with { type: 'json' }

const ids = Object.keys(atlas.badges)
const photographed = (path) => ids.find((id) => new RegExp(`/${id}-(?!small-)[^/]+\\.webp$`).test(path))
const drawn = (path) => path.match(/\/(\d+-(?:left|right|mark-\d))-[^/]+\.webp$/)?.[1]

// The extended header of a WebP file holds the transparency flag and the size.
async function picture(name) {
  const file = await readFile(new URL('../src/assets/' + name + '.webp', import.meta.url))
  assert.equal(file.toString('latin1', 0, 4) + file.toString('latin1', 8, 12), 'RIFFWEBP')
  const extended = file.toString('latin1', 12, 16) === 'VP8X'
  return {
    file,
    clear: extended && !!(file[20] & 16),
    width: extended ? file.readUIntLE(24, 3) + 1 : file.readUInt16LE(26) & 0x3fff,
    height: extended ? file.readUIntLE(27, 3) + 1 : file.readUInt16LE(28) & 0x3fff,
  }
}

test('Every island has a detailed photograph and a small copy of it', async () => {
  const seen = new Set()
  for (const id of ids) {
    const { file, clear, width, height } = await picture('previews/' + id)
    assert.ok(clear, id + ' lets the paper show through')
    assert.ok(width >= 1000 && height >= 650, `${id} ${width} × ${height}`)
    seen.add(file.toString('base64'))
    const small = await picture(`previews/${id}-small`)
    assert.equal(small.width, 480)
    assert.ok(Math.abs((480 * height) / width - small.height) <= 1, id + ' keeps its shape')
    assert.ok(small.clear && small.file.length < 60_000, id + ' ' + small.file.length)
  }
  assert.equal(seen.size, ids.length)
})

test('Every difficulty has two pages drawn for it alone, and they stay light', async () => {
  const seen = new Set()
  let weight = 0
  for (const rank of atlas.ranks.keys())
    for (const side of ['left', 'right']) {
      const { file, width, height } = await picture(`pages/${rank + 1}-${side}`)
      assert.deepEqual([width, height], [1440, 1800])
      weight += file.length
      seen.add(file.toString('base64'))
    }
  assert.equal(seen.size, 20)
  assert.ok(weight < 4_500_000, weight + ' bytes')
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
  await p.waitForFunction((id) => {
    const image = document.querySelector('.photograph img')
    return image.complete && image.naturalWidth > 0 && image.currentSrc.includes(id)
  }, ids[3])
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
  const models = [],
    textures = [],
    photos = new Set()
  page.on('request', (req) => {
    const path = new URL(req.url()).pathname
    if (path.endsWith('.glb')) models.push(path)
    if (path.endsWith('.bin')) textures.push(path)
    if (photographed(path)) photos.add(photographed(path))
  })
  const photo = (id) => page.waitForRequest((req) => photographed(new URL(req.url()).pathname) === id)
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
  // A bookmark fetches the island that it opens.
  const ahead = photo(ids[6])
  await page.locator('.bookmark[data-rank="3"]').hover()
  await ahead
  await page.locator(`.row[data-level="${ids[1]}"]`).click()
  await page.waitForSelector(`.row.current[data-level="${ids[1]}"]`)
  await page.waitForSelector('#atlas .loaded canvas')
  assert.equal(models.length, 2)
  assert.equal(photos.size, 5)
  assert.equal(new Set(textures).size, textures.length, 'downloaded the same texture buffer twice')
})

test('Badges, ranks, pages and every island have a picture at hand before anybody asks', async (t) => {
  const { page, base } = await game(t, ids[0])
  const arrived = new Set()
  page.on('requestfinished', (req) => arrived.add(req.url()))
  const wait = async (count, wanted, what) => {
    const found = () => [...arrived].filter(wanted).length
    for (let i = 0; i < 100 && found() < count; i++) await page.waitForTimeout(50)
    assert.equal(found(), count, what)
  }
  await page.goto(base)
  await page.waitForSelector('#home .loaded')
  await wait(ids.length, (url) => url.includes('-small-'), 'small photographs')
  await wait(5, drawn, 'the two pages the atlas opens on, with three marks')
  // From here on, no photograph of another island gets through.
  await page.route(
    (url) => ids.slice(1).some((id) => url.pathname.includes('/' + id)) || url.pathname.endsWith('.svg'),
    () => {},
  )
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

  await page.click('#begin')
  await page.waitForSelector('#atlas .bookmark')
  assert.ok(await complete('#atlas .page > img'))
  // The bookmarks lead anywhere, so all other pages follow.
  await wait(20 + ids.length, drawn, 'all pages')
  // The photograph of a far island cannot arrive, so its small copy stands in.
  await leaf(page, ids[14])
  assert.ok(await complete('#atlas .page > img'))
  const far = page.locator('.photograph.coming img')
  assert.match(
    await far.evaluate((img) => getComputedStyle(img).backgroundImage),
    new RegExp(ids[14] + '-small-'),
  )
})

test('Data saver leaves other pages and even adjacent and hovered photographs on demand', async (t) => {
  const { page, base, frame } = await game(t, ids[0])
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } })
  })
  const images = []
  page.on('request', (req) => {
    if (req.url().endsWith('.webp')) images.push(new URL(req.url()).pathname)
  })
  await page.goto(base + '#/atlas/' + ids[0])
  await page.locator('.photograph img').evaluate((img) => img.decode())
  await page.locator(`.row[data-level="${ids[2]}"]`).hover()
  await page.waitForTimeout(250)
  await page.locator('.bookmark[data-rank="4"]').hover()
  await page.waitForTimeout(250)
  await frame()
  assert.deepEqual(images.map(photographed).filter(Boolean), [ids[0]])
  assert.deepEqual(images.map(drawn).filter(Boolean).sort(), [
    '1-left',
    '1-mark-1',
    '1-mark-2',
    '1-mark-3',
    '1-right',
  ])
  assert.equal(images.length, 6)
})
