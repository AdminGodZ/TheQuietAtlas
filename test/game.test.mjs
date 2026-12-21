import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium, webkit } from 'playwright'

import { serve } from './site.mjs'
import { opening } from '../src/levels/still-water/tour.ts'
// Project points in metres through the opening camera independently of picking.
function lampCenter(i, width, height) {
  return project([(i - 2.5) * 1.86, 0.91, 3.29], width, height)
}
function project(point, width = 1366, height = 768, yaw = opening.yaw, pitch = opening.pitch) {
  const [x, y, z] = point.map((a, i) => a - opening.target[i])
  const span = Math.max(opening.height, (opening.width * height) / width)
  const lens = Math.max(Math.tan((12.5 * Math.PI) / 180), span / (2 * opening.distance))
  const along = Math.sin(yaw) * x + Math.cos(yaw) * z
  const depth = span / (2 * lens) - y * Math.sin(pitch) - along * Math.cos(pitch)
  const factor = height / (2 * lens * depth)
  return [
    width / 2 + factor * (x * Math.cos(yaw) - z * Math.sin(yaw)),
    height / 2 - factor * (y * Math.cos(pitch) - along * Math.sin(pitch)),
  ]
}
for (const engine of [chromium, webkit]) {
  test(engine.name(), async (t) => {
    const url = await serve(t)
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({
      viewport: { width: 1366, height: 768 },
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 400))
    })
    page.on('requestfailed', (request) => errors.push(request.url().slice(0, 100)))
    page.on('response', (response) => {
      if (response.status() >= 400) errors.push(response.status() + ' ' + response.url())
    })
    page.setDefaultTimeout(30000)
    const ready = (id) => page.locator('#' + id + ' .loaded canvas').waitFor()
    const click = (id) => page.locator('#' + id).click()
    const active = () => page.locator('#instruments [aria-pressed=true]').count()
    const menu = () =>
      page
        .locator('#enter')
        .innerText()
        .then((label) => label.toLowerCase())
    const frame = () =>
      page.evaluate(
        () =>
          new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
      )
    const canvas = page.locator('#world-canvas')
    const tap = async (i) => {
      const { width, height } = page.viewportSize()
      await page.touchscreen.tap(...lampCenter(i, width, height))
    }
    await page.goto(url)
    await ready('home')
    const requested = () =>
      page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name))
    const initial = await requested()
    assert.ok(initial.every((urlPath) => urlPath.startsWith(url)))
    assert.ok(initial.some((path) => path.includes('/title-')))
    assert.ok(!initial.some((path) => path.includes('/island-')))
    assert.ok(await canvas.evaluate((c) => !!c.getContext('webgl2')))
    assert.equal(await page.locator('img').count(), 0)
    await click('settings')
    await page.locator('#still').check()
    await page.locator('#audio').check()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Mute sound' }).waitFor()
    await click('sound')
    await click('credits')
    await click('dismiss')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowUp')
    await page.locator('#begin').press('Enter')
    await ready('atlas')
    assert.equal(await menu(), 'play')
    assert.equal(await page.locator('.index .row').count(), 4)
    assert.equal(await page.locator('#atlas h2').innerText(), 'Still Water')
    assert.ok((await requested()).some((path) => path.includes('/island-')))
    const previewCanvas = await canvas.elementHandle()
    const previewBefore = await canvas.screenshot()
    const rect = await canvas.boundingBox()
    await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2)
    await page.mouse.down()
    await page.mouse.move(rect.x + rect.width * 0.35, rect.y + rect.height * 0.55, { steps: 2 })
    await page.mouse.up()
    await frame()
    assert.ok(!previewBefore.equals(await canvas.screenshot()))
    assert.equal(await menu(), 'play')
    await click('enter')
    await ready('gameplay')
    assert.ok(await previewCanvas.evaluate((c) => c === document.querySelector('canvas')))
    assert.equal(page.url(), url + '#/level/still-water')
    await frame()
    assert.equal(await page.locator('#instruments [aria-pressed]').count(), 6)
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [768, 1024],
      [1024, 768],
      [1920, 800],
      [844, 390],
      [1366, 768],
    ]) {
      await page.setViewportSize({ width, height })
      await frame()
      const points = Array.from({ length: 6 }, (_, i) => lampCenter(i, width, height))
      const reachable = await canvas.evaluate(
        (c, points) =>
          points.map(([clientX, clientY]) => {
            c.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX, clientY }))
            return document.elementFromPoint(clientX, clientY) === c && c.style.cursor === 'pointer'
          }),
        points,
      )
      assert.ok(
        reachable.every(Boolean),
        'Missed a lantern at ' + width + ' × ' + height + ': ' + reachable,
      )
      if (width === 390) {
        await tap(1)
        assert.equal(await active(), 1)
        await tap(1)
      }
    }
    const drag = async (x, y, dx, dy) => {
      await page.mouse.move(x, y)
      await page.mouse.down({ button: 'right' })
      await page.mouse.move(x + dx, y + dy, { steps: 2 })
      await page.mouse.up({ button: 'right' })
      await frame()
    }
    const before = await canvas.screenshot()
    await drag(702, 331, -220, 65)
    assert.ok(!before.equals(await canvas.screenshot()), 'Orbit changes the view')
    assert.equal(await active(), 0)
    // Face the wheel and drag the physical hub without toggling any lanterns.
    await click('recenter')
    await frame()
    await drag(810, 450, -172, -14)
    const [hubX, hubY] = project(
      [4.626, 1.18, -0.641],
      1366,
      768,
      opening.yaw + 172 * 0.0066,
      opening.pitch - 14 * 0.005,
    )
    await page.mouse.move(hubX, hubY)
    assert.equal(await canvas.evaluate((c) => c.style.cursor), 'pointer')
    const wheelBefore = await canvas.screenshot()
    await page.mouse.down()
    await page.mouse.move(hubX + 43, hubY + 47)
    await page.mouse.up()
    await frame()
    assert.ok(!wheelBefore.equals(await canvas.screenshot()))
    await click('recenter')
    await frame()
    const asleep = await canvas.screenshot()
    await page.mouse.click(...project([1.973, 3.897, 1.471]))
    await frame()
    assert.ok(!asleep.equals(await canvas.screenshot()), 'The fox raises its head')
    assert.equal(await active(), 0)
    await page.mouse.click(...project([1.973, 3.897, 1.471]))
    await frame()
    for (const point of [
      [-2.282, 1.812, 1.844],
      [0, 1.626, 1.91],
      [6.537, 0.315, 2.287],
      [3.086, 5.646, 0],
      [2.282, 1.812, 1.844],
    ]) {
      const [x, y] = project(point)
      await page.mouse.move(x, y)
      assert.equal(await canvas.evaluate((c) => c.style.cursor), 'pointer', 'Picking at ' + x + ',' + y)
      await page.mouse.click(x, y)
    }
    await frame()
    assert.equal(await active(), 0)
    assert.ok(!before.equals(await canvas.screenshot()), 'Ambient objects respond independently')
    await tap(0)
    await page.keyboard.press('Escape')
    await ready('atlas')
    assert.equal(await menu(), 'continue')
    await page.locator('.back').click()
    await ready('home')
    await page.reload()
    await ready('home')
    await click('continue')
    await ready('gameplay')
    assert.equal(await active(), 1)
    await click('reset')
    assert.equal(await active(), 0)
    await frame()
    for (const i of [0, 2, 5]) await tap(i)
    assert.ok(await page.locator('#discovery').isVisible())
    await click('return')
    await ready('atlas')
    assert.equal(await menu(), 'replay')
    assert.equal(await page.locator('.tally').textContent(), '1 of 17 completed')
    await page.locator('.index .row[aria-current="true"]').click()
    await ready('gameplay')
    assert.equal(await active(), 0)
    assert.ok(await page.locator('#discovery').isHidden())
    await tap(1)
    await click('home-button')
    await ready('atlas')
    assert.equal(await menu(), 'continue')
    assert.equal(await page.locator('.tally').textContent(), '1 of 17 completed')
    assert.deepEqual(errors, [])
  })
}
