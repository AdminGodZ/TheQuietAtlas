import test from 'node:test'
import assert from 'node:assert/strict'
import { webkit, chromium } from 'playwright'
import {
  Carriers,
  step,
  railway,
  heights,
  slots,
  shelfZ,
} from '../src/levels/blossom-line/mechanics.ts'
import { opening, shots } from '../src/levels/blossom-line/tour.ts'
import { leaf } from './isles.mjs'
import { serve } from './site.mjs'

async function session(t, engine = webkit, reduce = true) {
  const site = await serve(t)
  const browser = await engine.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    hasTouch: true,
    reducedMotion: reduce ? 'reduce' : 'no-preference',
  })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 340))
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  t.after(() => assert.deepEqual(errors, []))
  page.setDefaultTimeout(55000)
  const frame = () =>
    page.evaluate(
      () =>
        new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    )
  const focus = async (id) => {
    await page.click('.trigger')
    await page.click('[data-view="' + id + '"]')
    await frame()
  }
  const ready = () => page.waitForSelector('#gameplay .loaded canvas')
  const pressed = () => page.locator('#instruments [aria-pressed=true]').count()
  const choices = page.locator('#instruments [aria-pressed]')
  return { page, frame, site, focus, ready, pressed, choices, link: site + '#/level/blossom-line' }
}

// Project physical centers independently of the game's raycaster. This also
// exercises the camera's portrait fitting and the positions of the fixed HUD.
function pick(i, viewport, close) {
  const { width: w, height: h } = viewport
  const target = close ? [5.514, 3.359, 3.23] : opening.target
  const yaw = close ? 0.037 : opening.yaw,
    pitch = close ? 0.22 : opening.pitch
  const x = railway.right + 1.22 + slots[i] - target[0]
  const y = railway.shelf + heights[i] / 2 - target[1]
  const z = shelfZ - target[2]
  const home = Math.max(opening.height, (opening.width * h) / w)
  const span = close ? Math.max(8.414, (8.793 * h) / w) : home
  const lens = Math.max(Math.tan((12.5 * Math.PI) / 180), home / 60)
  const along = x * Math.sin(yaw) + z * Math.cos(yaw)
  const distance = span / (2 * lens) - y * Math.sin(pitch) - along * Math.cos(pitch)
  const factor = h / (2 * lens * distance)
  return [
    w / 2 + factor * (x * Math.cos(yaw) - z * Math.sin(yaw)),
    h / 2 - factor * (y * Math.cos(pitch) - along * Math.sin(pitch)),
  ]
}

// Discover the valid state by running the model. No hardcoded walkthrough.
function completion() {
  const answers = []
  for (let i = 0; i < 8; i++) {
    const m = new Carriers()
    m.reset(i)
    for (let n = 0; n < 120; n++) m.advance(step)
    if (m.locked) answers.push(i)
  }
  assert.equal(answers.length, 1)
  return slots.map((_, i) => i).filter((i) => answers[0] & (1 << i))
}

test('The second island opens from the atlas, supports touch, and keeps separate progress', async (t) => {
  const { page, frame, site, link, focus, ready, pressed, choices } = await session(t)
  await page.goto(site + '#/atlas/still-water')
  await page.waitForSelector('#atlas .loaded canvas')
  await page.locator('.row.current').press('ArrowRight')
  await page.waitForURL(site + '#/atlas/blossom-line')
  await page.waitForSelector('#atlas .loaded canvas')
  assert.equal(await page.locator('#atlas h2').innerText(), 'The Blossom Line')
  const preview = await page.locator('#world-canvas').elementHandle()
  await page.click('#enter')
  await ready()
  assert.equal(page.url(), link)
  assert.ok(await preview.evaluate((c) => c === document.querySelector('#world-canvas')))
  await page.click('.trigger')
  assert.equal(await page.locator('#tour').count(), 0)
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('.trigger').getAttribute('aria-expanded'), 'false')
  for (const id of Object.keys(shots)) {
    await focus(id)
    await page.keyboard.press('Escape')
    assert.equal(page.url(), link)
  }
  await frame()
  assert.equal(await pressed(), 0)
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
    [320, 568],
    [844, 390],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height })
    await page.click('#recenter')
    await frame()
    for (const close of [false, true]) {
      if (close) await focus('platform')
      for (const i of slots.keys()) {
        await page.touchscreen.tap(...pick(i, { width, height }, close))
        await frame()
        assert.equal(
          await pressed(),
          1,
          'Picking at ' + width + ' by ' + height + ' in ' + (close ? 'detail' : 'overview'),
        )
        assert.equal(await choices.nth(i).getAttribute('aria-pressed'), 'true')
        await choices.nth(i).press('Enter')
        await frame()
        assert.equal(await pressed(), 0)
      }
    }
  }
  // Rotate a device with a detail view already active, without recentering.
  for (const [width, height] of [
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await frame()
    await page.touchscreen.tap(...pick(0, page.viewportSize(), true))
    assert.equal(await pressed(), 1)
    await choices.first().press('Enter')
    await frame()
  }
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.click('#recenter')
  await frame()
  const [x, y] = pick(0, page.viewportSize(), false)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 45, y - 52, { steps: 5 })
  await page.mouse.up()
  assert.equal(await pressed(), 1, 'One gesture makes exactly one change')
  await page.click('#home-button')
  await page.waitForSelector('#atlas .loaded')
  assert.match(await page.locator('#enter').innerText(), /continue/i)
  await page.reload()
  await page.waitForSelector('#atlas .loaded')
  await page.click('#enter')
  await ready()
  assert.equal(await pressed(), 1)
  await page.click('#reset')
  assert.equal(await pressed(), 0)
  await focus('platform')
  for (const i of completion()) {
    await page.touchscreen.tap(...pick(i, page.viewportSize(), true))
    await frame()
  }
  await page.waitForSelector('#discovery')
  await page.click('#return')
  await page.waitForSelector('#atlas .loaded')
  assert.match(await page.locator('#enter').innerText(), /replay/i)
  assert.equal(await page.locator('.tally').textContent(), '1 of 3 completed')
  await page.click('#enter')
  await ready()
  assert.equal(await pressed(), 0)
  assert.equal(await page.locator('#discovery').count(), 0)
  await page.goto(site + '#/level/still-water')
  await page.waitForSelector('#gameplay .loaded')
  assert.equal(await page.locator('#instruments .switch').count(), 6)
  await page.locator('#instruments .switch').first().press('Enter')
  await page.goto(link)
  await page.waitForSelector('#gameplay .loaded .mount canvas')
  await page.locator('.trigger').waitFor()
  assert.equal(await pressed(), 0)
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('quiet-atlas.v2')).entries)
  assert.ok(saved['blossom-line'].completed && saved['still-water'].state)
})

test('Live motion, sound, interruptible camera, queued input and return', async (t) => {
  const { page, frame, ready, link, choices, pressed } = await session(t, webkit, false)
  await page.goto(link)
  await ready()
  await page.click('#sound')
  await page.getByRole('button', { name: 'Mute sound' }).waitFor()
  for (const exit of ['keyboard', 'pointer']) {
    await page.click('.trigger')
    await page.click(exit === 'pointer' ? '#orbit' : '#tour')
    await page.waitForSelector('#leave-tour')
    await frame()
    if (exit === 'keyboard') await page.keyboard.press('Escape')
    else await page.click('#leave-tour')
    await page.waitForSelector('#recenter')
    assert.equal(await pressed(), 0)
    assert.equal(page.url(), link)
  }
  await page.click('#sound')
  await page.waitForTimeout(540)
  await page.click('#sound')
  for (const label of [
    'Rotary phone',
    'Service lamp',
    'Sluice wheel',
    'Destination drum',
    'Glass wind bell',
    'Waterwheel',
    'Moored wherry',
    'Rooftop garden',
    'Red panda',
  ]) {
    await page.getByRole('button', { name: label, exact: true }).press('Enter')
    await frame()
  }
  for (const index of completion()) await choices.nth(index).press('Enter')
  assert.equal(await page.locator('#discovery').count(), 0)
  await page.waitForSelector('#discovery', { timeout: 43000 })
  await page.click('#return')
  await page.waitForSelector('#atlas .loaded')
  assert.match(await page.locator('#enter').innerText(), /replay/i)
})

test('The second island loads directly in Chromium on a static subpath', async (t) => {
  const { page, ready, link, frame, pressed, choices } = await session(t, chromium)
  await page.setViewportSize({ width: 820, height: 528 })
  await page.goto(link)
  await ready()
  await frame()
  await page.touchscreen.tap(...pick(0, page.viewportSize(), false))
  assert.equal(await pressed(), 1)
  await choices.first().press('Enter')
  assert.equal(await pressed(), 0)
  for (const i of completion()) await choices.nth(i).press('Enter')
  await page.waitForSelector('#discovery')
  assert.ok(
    !(await page.evaluate(() =>
      performance.getEntriesByType('resource').some((r) => r.name.includes('/title-')),
    )),
  )
})

test('Historical saves and the existing completion seal survive a stop at the fifth island', async (t) => {
  const { page, site, link, ready, frame, focus, pressed } = await session(t)
  const save = {
    version: 2,
    game: 'the-quiet-atlas',
    volume: 32,
    still: true,
    last: 'blossom-line',
    entries: {
      'blossom-line': { state: 'b1', completed: true },
      'winter-quarters': { state: 'n10134', completed: false },
      'velvet-tide': { state: '', completed: true },
    },
  }
  await page.addInitScript((value) => {
    if (!localStorage.getItem('quiet-atlas.v2'))
      localStorage.setItem('quiet-atlas.v2', JSON.stringify(value))
  }, save)
  await page.goto(link)
  await ready()
  assert.equal(await pressed(), 1)
  const resources = async () =>
    page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .map((r) => r.name)
        .filter((p) => p.endsWith('.glb')),
    )
  assert.equal((await resources()).length, 1)
  assert.match((await resources())[0], /railway-/)
  for (const view of ['mill', 'jetty', 'sleeper']) {
    await focus(view)
    await page.click('#recenter')
    await frame()
  }
  await page.click('#home-button')
  await page.waitForSelector('#atlas .loaded')
  await leaf(page, 'porcelain-spring')
  await page.waitForURL(site + '#/atlas/porcelain-spring')
  await page.waitForSelector('#atlas .loaded')
  await page.click('#enter')
  await ready()
  await page.click('#home-button')
  await page.waitForSelector('#atlas .loaded')
  await page.locator('.row.current').press('Home')
  await page.waitForURL(site + '#/atlas/still-water')
  await page.locator('.row.current').press('ArrowRight')
  await page.waitForURL(site + '#/atlas/blossom-line')
  await page.waitForSelector('#atlas .loaded')
  assert.match(await page.locator('#enter').innerText(), /continue/i)
  await page.click('#enter')
  await ready()
  assert.equal(await pressed(), 1)
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('quiet-atlas.v2')))
  for (const id of Object.keys(save.entries)) assert.deepEqual(after.entries[id], save.entries[id])
  assert.equal(after.volume, save.volume)
})
