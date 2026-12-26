import assert from 'node:assert/strict'
import { webkit, chromium } from 'playwright'
import { serve, isLocalAsset } from './site.mjs'
import { Vector3 } from 'three'
import { award, difficulty } from '../src/game/honours.ts'
import { boardView } from '../src/world/board.ts'

// Independent perspective projection for physical touch tests. Picking
// stays in the game's raycaster, with the real lens and view frustum.
export function screen(pos, viewport, opening, spec) {
  const { width: w, height: h } = viewport
  const [x, y, z] = pos.map((n, i) => n - spec.target[i])
  const home = Math.max(opening.height, (opening.width * h) / w)
  const span = Math.max(spec.height, (spec.width * h) / w)
  const lens = Math.max(Math.tan((12.5 * Math.PI) / 180), home / (2 * opening.distance))
  const { yaw: a, pitch: b } = spec
  const forward = x * Math.sin(a) + z * Math.cos(a)
  const k = h / (span - 2 * lens * (y * Math.sin(b) + forward * Math.cos(b)))
  return [
    w / 2 + k * (x * Math.cos(a) - z * Math.sin(a)),
    h / 2 - k * (y * Math.cos(b) - forward * Math.sin(b)),
  ]
}
// Leafs to an island in the atlas the way a player does: first the bookmark of
// its difficulty, then the island itself.
export async function leaf(page, id) {
  const bookmark = page.locator(`.bookmark[data-rank="${award({ id }).rank}"]`)
  if (!(await bookmark.getAttribute('aria-current'))) await bookmark.click()
  const row = page.locator(`.row[data-level="${id}"]`)
  await row.waitFor()
  if ((await row.getAttribute('aria-current')) !== 'true') await row.click()
  await page.waitForSelector(`.row.current[data-level="${id}"]`)
}
// The view an island opens with for play, which can depend on how a phone is held.
export const board = (opening, { width, height }) =>
  boardView(opening, width / height, height) ?? opening
export async function game(
  t,
  level,
  { motion = false, engine = webkit, viewport = { width: 1232, height: 792 } } = {},
) {
  // Close the page before its server. It may still be fetching photographs.
  let browser
  t.after(() => browser?.close())
  const base = await serve(t)
  browser = await engine.launch()
  const page = await browser.newPage({
    viewport,
    reducedMotion: motion ? 'no-preference' : 'reduce',
    hasTouch: true,
  })
  const errors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 270))
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (!isLocalAsset(r.url(), base) && !r.url().startsWith('data:'))
      errors.push(r.url().slice(0, 180))
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  t.after(() => assert.deepEqual(errors, []))
  page.setDefaultTimeout(75000)
  const load = async () => page.waitForSelector('#gameplay .loaded canvas')
  const frame = () =>
    page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
    )
  const inspect = async (id) => {
    await page.click('.trigger')
    await page.click('[data-view="' + id + '"]')
    await frame()
  }
  const state = () =>
    page.evaluate(
      (k) => JSON.parse(localStorage.getItem('quiet-atlas.v2') || '{}').entries?.[k]?.state ?? '',
      level,
    )
  const press = async (label) => {
    await page.getByRole('button', { name: label, exact: true }).press('Enter')
    await frame()
  }
  const url = base + '#/level/' + level
  const visit = async () => {
    await page.goto(url)
    await load()
  }
  const tap = async (pos) => {
    await page.touchscreen.tap(...pos)
    await frame()
  }
  const reload = async () => {
    await page.reload()
    await load()
    await frame()
  }
  const win = async () => {
    await page.waitForSelector('#discovery')
    const earned = page.locator('#discovery .medallion.earned')
    assert.equal(
      await earned.getAttribute('alt'),
      award({ id: level }).title + ', ' + difficulty({ id: level }) + ', earned',
    )
    await earned.evaluate((img) => img.decode())
    await page.click('#return')
    await page.waitForSelector('#atlas .loaded')
    assert.equal(await page.locator('.row.current').getAttribute('data-level'), level)
    assert.match(await page.locator('#enter').innerText(), /replay/i)
    await page.click('#enter')
    await load()
    assert.equal(await state(), '')
    assert.equal(await page.locator('#discovery').count(), 0)
  }
  return { base, url, page, visit, load, frame, inspect, tap, press, state, reload, win }
}
export async function useCamera(t, level, views, model) {
  const s = await game(t, level, { motion: true })
  await s.visit()
  const { page } = s
  const resources = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .map((r) => r.name)
      .filter((n) => n.endsWith('.glb')),
  )
  assert.equal(resources.length, 1)
  assert.match(resources[0], new RegExp('/' + model + '-'))
  await page.click('#sound')
  for (const cmd of ['orbit', 'tour']) {
    await page.click('.trigger')
    await page.click('#' + cmd)
    await page.waitForSelector('#leave-tour')
    await page.waitForTimeout(213)
    if (cmd === 'orbit') await page.keyboard.press('Escape')
    else await page.click('#leave-tour')
    await page.waitForSelector('#recenter')
  }
  for (const id of Object.keys(views)) {
    await s.inspect(id)
    await page.keyboard.press('Escape')
    await s.frame()
  }
  assert.equal(await s.state(), '')
  return s
}
export async function chromiumStart(t, level, items) {
  const s = await game(t, level, { engine: chromium, viewport: { width: 894, height: 584 } })
  await s.visit()
  for (const name of items) await s.press(name)
  assert.equal(await s.state(), '')
  return s
}

export function checkTrip({ opening, views, tour, orbit }, guard) {
  for (const aspect of [0.461, 1, 1.6, 2.16]) {
    function check(view, id = '') {
      const { yaw, pitch, width, height } = view
      const target = new Vector3(...view.target),
        distance =
          (opening.distance * Math.max(height, width / aspect)) /
          Math.max(opening.height, opening.width / aspect)
      const p = new Vector3().setFromSphericalCoords(distance, Math.PI / 2 - pitch, yaw).add(target)
      const original = p.clone()
      guard?.(p, target, id)
      assert.ok(p.y > 0.144)
      assert.ok(
        original.distanceTo(p) < 0.05,
        'unexpected camera correction in ' + id + ' at ' + target.toArray(),
      )
    }
    for (const [id, view] of Object.entries(views)) check(view, id)
    for (let k = 0; k < 384; k++) check(tour(0.1 * k))
    for (let k = 0; k <= 120; k++) check(orbit(0.1 * k))
  }
  assert.equal(tour(38.4), undefined)
  for (const k of ['width', 'height', 'pitch', 'yaw'])
    assert.ok(Math.abs(orbit(0)[k] - orbit(12)[k]) < 1e-8)
}
