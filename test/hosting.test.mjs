import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { webkit } from 'playwright'
import { serve, isLocalAsset } from './site.mjs'

const legacy = { lamps: '001010', volume: 71, still: true }

async function pageFor(t) {
  const browser = await webkit.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 844, height: 600 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  t.after(() => assert.deepEqual(errors, []))
  return page
}

test('A static host can load the puzzle directly without the title scene or a rewrite', async (t) => {
  const url = await serve(t, '/')
  const page = await pageFor(t)
  const paths = new Set()
  page.on('request', (r) => paths.add(r.url()))
  await page.goto(url + '#/level/still-water')
  await page.waitForSelector('#gameplay .loaded')
  assert.ok(![...paths].some((path) => path.includes('/title-')))
  await page.reload()
  await page.waitForSelector('#gameplay .loaded')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#atlas .loaded')
  await page.goto(url + '#/level/missing')
  await page.waitForURL(url + '#/atlas')
  await page.waitForSelector('#atlas .loaded')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#home .loaded')
  assert.ok([...paths].every((p) => isLocalAsset(p, url)))
})

test('Previous saves on this origin, file transfer and invalid imports', async (t) => {
  const url = await serve(t)
  const page = await pageFor(t)
  await page.goto(url)
  await page.evaluate((value) => localStorage.setItem('quiet-atlas.v1', JSON.stringify(value)), legacy)
  await page.reload()
  await page.click('#continue')
  await page.waitForSelector('#gameplay .loaded')
  const pressed = () => page.locator('#instruments [aria-pressed=true]').count()
  assert.equal(await pressed(), 2)
  await page.click('#home-button')
  await page.click('.back')
  await page.click('#settings')
  assert.equal(await page.locator('#volume').inputValue(), '71')
  assert.ok(await page.locator('#rest').isChecked(), 'an older save keeps the default')
  await page.click('.progress summary')
  const saved = page.waitForEvent('download')
  await page.getByText('Download save').click()
  const backup = await readFile(await (await saved).path())
  assert.equal(JSON.parse(backup).entries['still-water'].state, legacy.lamps)
  const upload = async (buffer) =>
    page
      .locator('input[type=file]')
      .setInputFiles({ name: 'progress.json', mimeType: 'application/json', buffer })
  await upload(Buffer.from('{"lamps": "nonsense"}'))
  await page.getByText(/not a compatible/).waitFor()
  await upload(Buffer.from(JSON.stringify({ ...legacy, lamps: '101001' })))
  await page.getByText('Cancel').click()
  assert.equal(await page.locator('#continue').count(), 1)
  await upload(Buffer.from(JSON.stringify({ ...legacy, lamps: '101001' })))
  await page.getByText('Load save', { exact: true }).click()
  await page.click('#dismiss')
  await page.click('#begin')
  await page.getByText('Replay', { exact: true }).waitFor()
  await page.click('.back')
  await page.click('#settings')
  await page.click('.progress summary')
  await upload(backup)
  await page.getByText('Load save', { exact: true }).click()
  await page.click('#dismiss')
  await page.click('#continue')
  await page.waitForSelector('#gameplay .loaded')
  assert.equal(await pressed(), 2)
})

test('Rapid route changes cannot attach a stale scene', async (t) => {
  const url = await serve(t)
  const page = await pageFor(t)
  let release
  const gate = new Promise((resolve) => {
    release = resolve
  })
  await page.route('**/island-*.js', async (route) => {
    await gate
    await route.continue()
  })
  await page.goto(url)
  await page.waitForSelector('#home .loaded')
  const loading = page.waitForRequest('**/island-*.js')
  await page.click('#begin')
  await loading
  await page.click('.back')
  release()
  await page.waitForSelector('#home .loaded')
  await page.click('#begin')
  await page.waitForSelector('#atlas .loaded')
  await page.click('#enter')
  await page.waitForSelector('#gameplay .loaded')
  await page.goBack()
  await page.waitForSelector('#atlas .loaded')
  await page.goBack()
  await page.waitForSelector('#home .loaded')
  assert.equal(await page.locator('canvas').count(), 1)
})

test('Unavailable WebGL and blocked storage leave a usable menu', async (t) => {
  const url = await serve(t)
  const page = await pageFor(t)
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Blocked')
      },
    })
  })
  await page.goto(url)
  await page.getByText(/needs WebGL/).waitFor()
  await page.click('#settings')
  await page.getByText(/could not store/).waitFor()
  await page.click('#dismiss')
  await page.click('#begin')
  await page.getByText(/needs WebGL/).waitFor()
  await page.click('.back')
  await page.waitForSelector('#home')
})

test('A missing shared texture can be retried without downloading the island twice', async (t) => {
  const base = await serve(t)
  const page = await pageFor(t)
  const models = []
  page.on('request', (req) => {
    if (req.url().endsWith('.glb')) models.push(req.url())
  })
  await page.route('**/*.bin', (route) => route.fulfill({ status: 503 }))
  await page.goto(base + '#/level/still-water')
  await page.waitForSelector('.viewport .unavailable')
  await page.unroute('**/*.bin')
  await page.getByRole('button', { name: 'Try again' }).click()
  await page.waitForSelector('#gameplay .loaded canvas')
  assert.equal(models.length, 1)
})

test('A page from before an update of the site starts over instead of asking for code that is gone', async (t) => {
  const base = await serve(t)
  const page = await pageFor(t)
  await page.goto(base)
  await page.waitForSelector('#home .loaded')
  await page.route('**/island-*.js', (route) => route.fulfill({ status: 404 }))
  await page.goto(base + '#/level/still-water')
  await page.waitForSelector('.viewport .unavailable')
  await page.unroute('**/island-*.js')
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Try again' }).click()])
  await page.waitForSelector('#gameplay .loaded canvas')
})
