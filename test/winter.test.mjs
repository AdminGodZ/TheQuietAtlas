import layout from '../src/levels/winter-quarters/layout.json' with { type: 'json' }
import assert from 'node:assert/strict'
import test from 'node:test'
import { webkit, chromium } from 'playwright'
import { serve } from './site.mjs'
import { shortest } from './navigation.mjs'
import { unpack, notation, start, stroke, detents } from '../src/levels/winter-quarters/rules.ts'
import { opening } from '../src/levels/winter-quarters/tour.ts'

const path = shortest()
const viewpoints = {
  camp: { target: [-4.616, 2.315, 4.284], width: 8.136, height: 6.675, pitch: 0.526, yaw: 0.296 },
  hand: { target: [6.093, 2.08, 3.038], width: 7.502, height: 6.696, pitch: 0.867, yaw: 0.222 },
}
const { sin, cos } = Math
function localToWorld([x, y, z], a, [u, v, w]) {
  return [x + cos(a) * u + sin(a) * w, y + v, z - sin(a) * u + cos(a) * w]
}
function center(i) {
  const palm = layout.palm
  const x = palm.offsets[i],
    d = palm.lengths[i] * palm.inlay,
    y = palm.switchY + 0.013
  return localToWorld(
    palm.at,
    palm.heading,
    localToWorld([x, palm.pivotHeight, palm.pivotZ], x * palm.splay, [
      0,
      cos(palm.pitch) * y - sin(palm.pitch) * d,
      sin(palm.pitch) * y + cos(palm.pitch) * d,
    ]),
  )
}
const field = localToWorld([-4.87, 1.299, 4.024], 0.311, [1.386, 1.542, 1.412])
function screen(pos, { width: w, height: h }, spec = opening) {
  const [x, y, z] = pos.map((n, i) => n - spec.target[i])
  const { yaw, pitch } = spec
  const home = Math.max(opening.height, (opening.width * h) / w)
  const span = Math.max(spec.height, (spec.width * h) / w)
  const lens = Math.max(Math.tan((12.5 * Math.PI) / 180), home / 60)
  const forward = x * sin(yaw) + z * cos(yaw)
  const depth = span / (2 * lens) - y * sin(pitch) - forward * cos(pitch)
  const k = h / (2 * lens * depth)
  return [
    w / 2 + k * (x * cos(yaw) - z * sin(yaw)),
    h / 2 - k * (y * cos(pitch) - forward * sin(pitch)),
  ]
}

async function session(t, browserType = webkit, motion = false) {
  const url = await serve(t)
  const browser = await browserType.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 1296, height: 810 },
    hasTouch: true,
    reducedMotion: motion ? 'no-preference' : 'reduce',
  })
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
  })
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 210)))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  t.after(() => assert.deepEqual(errors, []))
  page.setDefaultTimeout(65000)
  const frame = () =>
    page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
    )
  const focus = async (view) => {
    await page.click('.trigger')
    await page.click('[data-view="' + view + '"]')
    await frame()
  }
  const ready = () => page.waitForSelector('#gameplay .loaded canvas')
  const save = () =>
    page.evaluate(
      () =>
        JSON.parse(localStorage.getItem('quiet-atlas.v2') || '{}').entries?.['winter-quarters']
          ?.state ?? '',
    )
  const input = async (label) => {
    await page.getByRole('button', { name: label, exact: true }).press('Enter')
    await frame()
  }
  const visit = url + '#/level/winter-quarters'
  const tap = async (pos, view) => {
    await page.touchscreen.tap(...screen(pos, page.viewportSize(), viewpoints[view]))
    await frame()
  }
  return { url, visit, page, frame, focus, ready, save, input, tap }
}

test('Winter Quarters is reachable from the atlas with its own live preview', async (t) => {
  const { page, frame, ready, visit, url, input, save } = await session(t)
  await page.goto(url + '#/atlas/paper-harbour')
  await page.waitForSelector('#atlas .loaded')
  // The last island of one difficulty leads on to the first of the next.
  await page.locator('.row.current').press('ArrowDown')
  await page.waitForURL(url + '#/atlas/winter-quarters')
  await page.waitForSelector('#atlas .loaded')
  assert.equal(await page.locator('#atlas h2').innerText(), 'Winter Quarters')
  const canvas = await page.locator('#world-canvas').elementHandle()
  await page.click('#enter')
  await ready()
  assert.ok(await canvas.evaluate((c) => c === document.getElementById('world-canvas')))
  assert.equal(page.url(), visit)
  for (const view of ['refuge', 'river', 'camp', 'works', 'hand']) {
    await page.click('.trigger')
    await page.click('[data-view=' + view + ']')
    await frame()
    await page.keyboard.press('Escape')
    await frame()
    assert.equal(page.url(), visit)
  }
  assert.equal(await save(), '')
  for (const id of [
    'Survey telescope',
    'Storm lantern',
    'Brass eyepiece',
    'Tent flaps',
    'Kettle',
    'Sledge',
    'Supply chest',
    'Ice floe',
    'Hanging talisman',
  ]) {
    await input(id)
  }
  assert.equal(await save(), '')
  await page.click('#reset')
  await page.goto(url + '#/level/still-water')
  await page.waitForSelector('.switch')
  await page.locator('.switch').nth(1).press('Enter')
  await page.goto(url + '#/level/blossom-line')
  await page.waitForSelector('.views')
  await page.locator('.switch').first().press('Enter')
  await page.goto(visit)
  await page.waitForSelector('#gameplay .loaded')
  await page.waitForSelector('#instruments button', { state: 'attached' })
  await input(notation[0] + ' plate')
  const entries = await page.evaluate(
    () => JSON.parse(localStorage.getItem('quiet-atlas.v2')).entries,
  )
  for (const name of ['still-water', 'blossom-line', 'winter-quarters']) {
    assert.ok(entries[name]?.state && !entries[name].completed)
  }
})
test('Touch targets remain accessible in the overview and close views after rotation', async (t) => {
  const { page, frame, ready, visit, focus, save, input, tap } = await session(t)
  await page.goto(visit)
  await ready()
  for (const [width, height] of [
    [1296, 810],
    [320, 568],
    [390, 844],
    [844, 390],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height })
    await page.click('#recenter')
    await frame()
    await tap(field)
    assert.ok(unpack(await save()).open, 'Overview interaction at ' + width + ' by ' + height)
    await page.click('#reset')
    await frame()
    for (const id of [undefined, 'hand']) {
      if (id) await focus(id)
      for (let i = 0; i < 4; i++) {
        await tap(center(i), id)
        const { settings } = unpack(await save())
        assert.ok(
          settings.every((v, k) => v === stroke(start, i)[k]),
          'Physical interaction at ' + width + ' by ' + height + ' in ' + (id || 'overview'),
        )
        await input('Thumb latch')
        assert.equal(await save(), '')
      }
    }
    await focus('camp')
    await tap(field, 'camp')
    assert.ok(unpack(await save()).open)
    await page.click('#reset')
    await frame()
  }
})
test('A blind playthrough can recover, resume a partial attempt, finish muted and replay', async (t) => {
  const { page, frame, ready, visit, focus, save, tap } = await session(t)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(visit)
  await ready()
  await focus('camp')
  await tap(field, 'camp')
  await focus('hand')
  for (let j = 0; j < detents; j++) await tap(center(0), 'hand')
  assert.equal(await page.locator('#discovery').count(), 0)
  assert.deepEqual(unpack(await save()).settings, start)
  for (const i of path.slice(0, 2)) await tap(center(i), 'hand')
  await page.click('#home-button')
  await page.waitForSelector('#atlas .loaded')
  assert.match(await page.locator('#enter').innerText(), /continue/i)
  await page.reload()
  await page.waitForSelector('#atlas .loaded')
  await page.click('#enter')
  await ready()
  assert.ok(unpack(await save()).open)
  assert.deepEqual(
    unpack(await save()).settings,
    path.slice(0, 2).reduce((state, key) => stroke(state, key), start),
  )
  await focus('hand')
  for (const i of path.slice(2)) await tap(center(i), 'hand')
  await page.waitForSelector('#discovery')
  await page.click('#return')
  await page.waitForSelector('#atlas .loaded')
  assert.match(await page.locator('#enter').innerText(), /replay/i)
  await page.setViewportSize({ width: 1366, height: 768 })
  await frame()
  assert.equal(await page.locator('.tally').textContent(), '1 of 3 completed')
  await page.click('#enter')
  await ready()
  assert.equal(await save(), '')
  assert.equal(await page.locator('#discovery').count(), 0)
})
test('Older completions remain earned. The new puzzle starts fresh and responds to reverse drags', async (t) => {
  const { page, url, ready, focus, frame, save, tap, input } = await session(t)
  await page.addInitScript(() => {
    if (sessionStorage.initialized) return
    sessionStorage.initialized = 'yes'
    localStorage.setItem(
      'quiet-atlas.v2',
      JSON.stringify({
        version: 2,
        still: true,
        entries: {
          'winter-quarters': { state: 'w113023~', completed: false },
          'still-water': { state: '', completed: true },
        },
      }),
    )
  })
  await page.goto(url + '#/atlas/winter-quarters')
  await page.waitForSelector('#atlas .loaded')
  assert.match(await page.locator('#enter').innerText(), /replay/i)
  await page.click('#enter')
  await ready()
  await input('Field instrument')
  assert.ok(unpack(await save()).open)
  await input('Carved lid')
  assert.equal(await save(), '')
  await focus('hand')
  const [x, y] = screen(center(1), page.viewportSize(), viewpoints.hand)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x - 43, y, { steps: 7 })
  await page.mouse.up()
  await frame()
  assert.deepEqual(unpack(await save()).settings, stroke(start, 1, -1))
  await tap(center(1), 'hand')
  assert.equal(await save(), '')
  const entries = await page.evaluate(
    () => JSON.parse(localStorage.getItem('quiet-atlas.v2')).entries,
  )
  assert.ok(entries['winter-quarters'].completed && entries['still-water'].completed)
})
test('Winter audio, continuous motion, cinematic exit and reloading during the ending', async (t) => {
  const { page, ready, visit, focus, save, input } = await session(t, webkit, true)
  await page.goto(visit)
  await ready()
  await page.click('#sound')
  await page.getByRole('button', { name: 'Mute sound' }).waitFor()
  await page.click('.trigger')
  await page.click('#orbit')
  await page.getByRole('button', { name: 'End slow orbit' }).waitFor()
  await page.keyboard.press('Escape')
  await page.waitForSelector('#recenter')
  assert.equal(await save(), '')
  await page.click('.trigger')
  await page.click('#tour')
  await page.waitForSelector('#leave-tour')
  await page.waitForTimeout(780)
  await page.keyboard.press('Escape')
  await page.waitForSelector('#recenter')
  assert.equal(await save(), '')
  await focus('works')
  await page.waitForTimeout(1090)
  for (const label of [
    'Flywheel',
    'Survey gauge',
    'Barn owl',
    'Watch fire',
    'Snowy branches',
    'Bridge ropes',
    'Field instrument',
  ])
    await input(label)
  await page.waitForTimeout(4220)
  await page.click('#sound')
  await page.waitForTimeout(575)
  await page.click('#sound')
  await focus('hand')
  await page.waitForTimeout(1080)
  for (const i of path) await input(notation[i] + ' plate')
  assert.equal(await page.locator('#discovery').count(), 0)
  await page.reload()
  await ready()
  await page.waitForSelector('#discovery', { timeout: 15000 })
  await page.click('#return')
  await page.waitForSelector('#atlas .loaded')
  assert.match(await page.locator('#enter').innerText(), /replay/i)
})
test('Chromium can load and complete the third level directly from a static subpath', async (t) => {
  const { page, ready, visit, input } = await session(t, chromium)
  await page.setViewportSize({ width: 824, height: 540 })
  await page.goto(visit)
  await ready()
  for (const i of path) await input(notation[i] + ' plate')
  await page.waitForSelector('#discovery')
  assert.ok(
    !(await page.evaluate(() =>
      performance.getEntriesByType('resource').some((r) => r.name.includes('/title-')),
    )),
  )
})
