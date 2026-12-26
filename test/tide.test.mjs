import assert from 'node:assert/strict'
import test from 'node:test'
import { webkit, chromium } from 'playwright'
import { serve } from './site.mjs'
import { answer } from './tide-search.mjs'
import { opening, views } from '../src/levels/velvet-tide/tour.ts'
import { commands, original, exchange, trace, pack } from '../src/levels/velvet-tide/rules.ts'
import { slot } from '../src/levels/velvet-tide/movement.ts'
import layout from '../src/levels/velvet-tide/layout.json' with { type: 'json' }

const { sin, cos } = Math
const { reader } = layout
const fourth = 'velvet-tide'
const card = (i) => [-slot(i), reader.at[1] + reader.height, reader.at[2] - reader.park - 0.113]
const go = [-reader.crank[0], reader.at[1] + reader.crank[1], reader.at[2] - reader.crank[2] - 0.091]
const { path, order } = answer()
function screen(pos, { width: w, height: h }, spec = opening) {
  const [x, y, z] = pos.map((n, i) => n - spec.target[i])
  const { yaw, pitch } = spec
  const home = Math.max(opening.height, (opening.width * h) / w)
  const span = Math.max(spec.height, (spec.width * h) / w)
  const lens = Math.max(Math.tan((12.5 * Math.PI) / 180), home / (2 * opening.distance))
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
        JSON.parse(localStorage.getItem('quiet-atlas.v2') || '{}').entries?.['velvet-tide']?.state ??
        '',
    )
  const input = async (label) => {
    await page.getByRole('button', { name: label, exact: true }).press('Enter')
    await frame()
  }
  const visit = url + '#/level/velvet-tide'
  const tap = async (pos, view) => {
    await page.touchscreen.tap(...screen(pos, page.viewportSize(), views[view]))
    await frame()
  }
  return { url, visit, page, frame, focus, ready, save, input, tap }
}

test('Fourth atlas page coexists with an unfinished winter visit', async (t) => {
  const { url, ready, page, focus, input, frame, save } = await session(t)
  await page.addInitScript(() => {
    if (localStorage.getItem('quiet-atlas.v2')) return
    localStorage.setItem(
      'quiet-atlas.v2',
      JSON.stringify({
        version: 2,
        still: true,
        last: 'winter-quarters',
        entries: {
          'still-water': { state: '', completed: true },
          'winter-quarters': { state: 'n10134', completed: false },
        },
      }),
    )
  })
  await page.goto(url + '#/atlas/winter-quarters')
  await page.waitForSelector('#atlas .loaded')
  await page.locator('.row.current').press('ArrowDown')
  await page.waitForURL(url + '#/atlas/' + fourth)
  await page.waitForSelector('#atlas .loaded')
  assert.equal(await page.locator('.row.current .name').textContent(), 'The Velvet Tide')
  assert.equal(await page.locator('.row').count(), 4)
  const canvas = await page.locator('canvas').elementHandle()
  await page.click('#enter')
  await ready()
  assert.ok(await canvas.evaluate((c) => c === document.getElementById('world-canvas')))
  for (const view of ['stage', 'quay', 'otter', 'wheel', 'loft', 'back', 'salon']) {
    await focus(view)
    await page.keyboard.press('Escape')
    await frame()
  }
  for (const label of [
    'House lights',
    'Silk pennants',
    'Flowering vines',
    'Paddle wheel',
    'Tower bell',
    'Floating lantern',
    'Ticket press',
    'River otters',
    'Piano keys',
    'Hand fan',
    'Prop drawer',
    'Cabinet doors',
    'Call bell',
  ]) {
    await input(label)
  }
  assert.equal(await save(), '')
  await input('Carving 1')
  await input('Carving 2')
  assert.equal(commands(await save()), exchange(original, 0, 1))
  await page.click('#home-button')
  await page.waitForSelector('#atlas .loaded')
  const data = await page.evaluate(() => JSON.parse(localStorage.getItem('quiet-atlas.v2')))
  assert.deepEqual(data.entries['winter-quarters'], { state: 'n10134', completed: false })
  assert.deepEqual(data.entries['still-water'], { state: '', completed: true })
  assert.match(await page.locator('#enter').innerText(), /continue/i)
  await page.locator('.row.current').press('ArrowUp')
  await page.waitForSelector('#atlas .loaded')
  assert.match(await page.locator('#enter').innerText(), /continue/i)
})
test('Muted touch play, tablet exchange, resuming and completing from the scene', async (t) => {
  const { page, ready, visit, frame, focus, tap, save } = await session(t)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(visit)
  await ready()
  await focus('back')
  let current = original
  for (const [j, [a, b]] of path.entries()) {
    if (j === 1) {
      await page.reload()
      await ready()
      assert.equal(commands(await save()), current)
      await focus('back')
    }
    if (j === 2) {
      await page.setViewportSize({ width: 844, height: 390 })
      await frame()
    }
    await tap(card(a), 'back')
    await tap(card(b), 'back')
    current = exchange(current, a, b)
    assert.equal(commands(await save()), current)
    assert.equal(await page.locator('#discovery').count(), 0)
  }
  assert.equal(current, order)
  await tap(go, 'back')
  await page.waitForSelector('#discovery', { timeout: 8500 })
  await page.click('#return')
  await page.waitForSelector('#atlas .loaded')
  assert.equal(await page.locator('.tally').textContent(), '1 of 27 completed')
  assert.match(await page.locator('#enter').innerText(), /replay/i)
  await page.click('#enter')
  await ready()
  assert.equal(await save(), '')
  assert.equal(await page.locator('#discovery').count(), 0)
})

test('A pointer can exchange pieces by dragging and reset after an unsuccessful performance', async (t) => {
  const { page, ready, visit, frame, focus, tap, save, input } = await session(t)
  await page.goto(visit)
  await ready()
  await focus('back')
  const at = (i) => screen(card(i), page.viewportSize(), views.back)
  await page.mouse.move(...at(0))
  await page.mouse.down()
  await page.mouse.move(...at(9), { steps: 6 })
  await page.mouse.up()
  await frame()
  assert.equal(commands(await save()), exchange(original, 0, 9))
  assert.ok(!trace(commands(await save())).complete)
  await tap(go, 'back')
  assert.equal(await page.locator('#discovery').count(), 0)
  await input('Brass return handle')
  assert.equal(await save(), '')
  await input('Carving 2')
  await input('Carving 2')
  assert.equal(await save(), '')
})

test('Motion, sound, both interruptible camera paths and reload during the final curtain', async (t) => {
  const { page, visit, ready, save, input, focus } = await session(t, webkit, true)
  await page.goto(visit)
  await ready()
  await page.click('#sound')
  await page.getByRole('button', { name: 'Mute sound' }).waitFor()
  for (const id of ['orbit', 'tour']) {
    await page.click('.trigger')
    await page.click('#' + id)
    await page.waitForSelector('#leave-tour')
    await page.waitForTimeout(443)
    await page.keyboard.press('Escape')
    await page.waitForSelector('#recenter')
  }
  assert.equal(await save(), '')
  for (const label of [
    'Tower bell',
    'River otters',
    'Ticket press',
    'Piano keys',
    'Hand fan',
    'Prop drawer',
    'Paddle wheel',
    'Floating lantern',
    'House lights',
  ])
    await input(label)
  await focus('back')
  await page.waitForTimeout(1093)
  for (const [a, b] of path) {
    await input('Carving ' + (a + 1))
    await input('Carving ' + (b + 1))
  }
  await input('Backstage crank')
  assert.equal(await save(), pack(order, true))
  await page.reload()
  await ready()
  await page.waitForSelector('#discovery', { timeout: 20000 })
  await page.click('#return')
  await page.waitForSelector('#atlas .loaded')
  assert.match(await page.locator('#enter').innerText(), /replay/i)
})

test('Chromium can play a cold link from a static subfolder without loading the other models', async (t) => {
  const { page, ready, visit, input } = await session(t, chromium)
  await page.setViewportSize({ width: 826, height: 551 })
  await page.goto(visit)
  await ready()
  for (const [a, b] of path) {
    await input('Carving ' + (a + 1))
    await input('Carving ' + (b + 1))
  }
  await input('Backstage crank')
  await page.waitForSelector('#discovery')
  const resources = await page.evaluate(() =>
    performance.getEntriesByType('resource').map((r) => r.name),
  )
  assert.ok(!resources.some((s) => /north-|boathouse-|title-/.test(s)))
  assert.ok(resources.some((s) => s.includes('theatre-')))
})
