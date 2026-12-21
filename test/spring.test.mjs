import assert from 'node:assert/strict'
import test from 'node:test'
import { webkit, chromium } from 'playwright'
import { serve } from './site.mjs'
import { finish } from './spring-search.mjs'
import { opening, views } from '../src/levels/porcelain-spring/tour.ts'
import { turn, pack, start } from '../src/levels/porcelain-spring/rules.ts'
import site from '../src/levels/porcelain-spring/layout.json' with { type: 'json' }

const { sin, cos } = Math
const fifth = 'porcelain-spring'
const { mill } = site
const keyPoint = (i) => [
  -(Math.floor(i / 2) - 1) * mill.spacing - (i % 2 ? 1 : -1) * 0.366,
  mill.at[1] + mill.controlY,
  mill.at[2] - mill.faceZ - 0.013,
]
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
        JSON.parse(localStorage.getItem('quiet-atlas.v2') || '{}').entries?.['porcelain-spring']
          ?.state ?? '',
    )
  const input = async (label) => {
    await page.getByRole('button', { name: label, exact: true }).press('Enter')
    await frame()
  }
  const visit = url + '#/level/porcelain-spring'
  const tap = async (pos, view) => {
    await page.touchscreen.tap(...screen(pos, page.viewportSize(), views[view]))
    await frame()
  }
  return { url, visit, page, frame, focus, ready, save, input, tap }
}

test('A fifth island, previous chapters, unfinished games and return navigation coexist', async (t) => {
  const { page, frame, url, ready, focus, input, save } = await session(t)
  await page.addInitScript(() => {
    if (localStorage.getItem('quiet-atlas.v2')) return
    localStorage.setItem(
      'quiet-atlas.v2',
      JSON.stringify({
        volume: 41,
        still: true,
        last: 'velvet-tide',
        version: 2,
        game: 'the-quiet-atlas',
        entries: {
          'still-water': { state: '', completed: true },
          'winter-quarters': { state: 'n10134', completed: false },
        },
      }),
    )
  })
  await page.setViewportSize({ width: 850, height: 390 })
  await page.goto(url + '#/atlas/velvet-tide')
  await page.waitForSelector('#atlas .loaded')
  const viewable = () =>
    page.evaluate(() => {
      const index = document.querySelector('.index').getBoundingClientRect()
      const nav = document.querySelector('.pagination').getBoundingClientRect()
      return Array.from(document.querySelectorAll('.row')).every((o) => {
        const rect = o.getBoundingClientRect()
        return rect.top >= index.top - 1 && rect.bottom <= Math.min(index.bottom, nav.top) + 1
      })
    })
  assert.ok(await viewable())
  await page.locator('.row.current').press('ArrowRight')
  await page.waitForURL(url + '#/atlas/' + fifth)
  await page.waitForSelector('#atlas .loaded')
  assert.equal(await page.locator('.row.current .name').textContent(), 'The Porcelain Spring')
  await page.getByRole('button', { name: 'Previous page' }).click()
  await page.waitForURL(url + '#/atlas/velvet-tide')
  await page.getByRole('button', { name: 'Next page' }).click()
  await page.waitForURL(url + '#/atlas/' + fifth)
  await page.waitForSelector('.loaded canvas')
  await page.click('#enter')
  await ready()
  await page.setViewportSize({ width: 1196, height: 746 })
  for (const key of ['springs', 'cascade', 'rooms', 'grove', 'works', 'roof']) {
    await focus(key)
    await page.keyboard.press('Escape')
    await frame()
  }
  for (const label of [
    'Paper screens',
    'Capybaras',
    'Floating yuzu',
    'Bamboo fountain',
    'Cedar bucket',
    'Paper lanterns',
    'Citrus garden',
    'Flowering shrubs',
    'Tangerine tree',
    'Cabinet drawer',
    'Stoneware kettle',
    'Hanging scroll',
    'Porch bell',
    'Chimes',
    'Porcelain finial',
  ]) {
    await input(label)
  }
  assert.equal(await save(), '')
  const i = finish().path[0]
  await input('Rocker ' + (Math.floor(i / 2) + 1) + ', ' + (i % 2 ? 'right' : 'left'))
  assert.equal(await save(), pack(turn(start, i)))
  await input('Brass return handle')
  assert.equal(await save(), '')
  await page.click('#home-button')
  await page.waitForSelector('#atlas .loaded')
  const profile = await page.evaluate(() => JSON.parse(localStorage.getItem('quiet-atlas.v2')))
  assert.equal(profile.entries['winter-quarters'].state, 'n10134')
  assert.equal(profile.entries['still-water'].completed, true)
  assert.equal(profile.volume, 41)
  assert.equal(await page.locator('.tally').textContent(), '1 of 11 completed')
})

test('Every action in a full playthrough works by tapping the rendered model in portrait and landscape', async (t) => {
  const { page, visit, ready, focus, save, tap, url, frame } = await session(t)
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto(visit)
  await ready()
  await focus('works')
  const { path } = finish()
  let state = start
  for (const [step, i] of path.entries()) {
    if (step === 3) {
      await page.reload()
      await ready()
      assert.equal(await save(), pack(state))
      await focus('works')
    }
    if (step === 5) {
      await page.setViewportSize({ width: 844, height: 390 })
      await frame()
    }
    if (step === 7) {
      await page.setViewportSize({ width: 1312, height: 820 })
      await frame()
    }
    await tap(keyPoint(i), 'works')
    state = turn(state, i)
    if (step !== path.length - 1) assert.equal(await save(), pack(state))
  }
  await page.waitForSelector('#discovery')
  await page.click('#return')
  await page.waitForURL(url + '#/atlas/' + fifth)
  assert.equal(await page.locator('.tally').textContent(), '1 of 11 completed')
  assert.equal(
    await page
      .locator('#enter')
      .innerText()
      .then((s) => s.toLowerCase()),
    'replay',
  )
  await page.click('#enter')
  await ready()
  assert.equal(await save(), '')
})

test('With motion and sound, an actual full run, interruption, and finish persist only the awarded level', async (t) => {
  const { page, visit, ready, focus, save, tap } = await session(t, webkit, true)
  await page.goto(visit)
  await ready()
  await page.click('#sound')
  for (const item of ['orbit', 'tour']) {
    await page.click('.trigger')
    await page.click('#' + item)
    await page.waitForSelector('#leave-tour')
    await page.waitForTimeout(416)
    await page.click('#leave-tour')
    assert.equal(await save(), '')
  }
  await focus('works')
  await page.waitForTimeout(2028)
  let state = start
  for (const i of finish().path) {
    await tap(keyPoint(i), 'works')
    const next = turn(state, i)
    const amount = Math.max(...state.map((v, j) => v - next[j]))
    await page.waitForTimeout(521 + 144 * amount)
    assert.equal(await save(), pack(next))
    state = next
  }
  await page.reload()
  await ready()
  await page.waitForSelector('#discovery', { timeout: 22000 })
  assert.equal(await save(), '')
  await page.reload()
  await ready()
  assert.equal(await page.locator('#discovery').count(), 0)
})

test('Chromium renders the new chapter, controls and views without shader errors', async (t) => {
  const { page, ready, visit, focus, save, input } = await session(t, chromium)
  await page.goto(visit)
  await ready()
  await focus('grove')
  await input('Bamboo fountain')
  await input('Floating yuzu')
  await focus('works')
  assert.equal(await save(), '')
})
