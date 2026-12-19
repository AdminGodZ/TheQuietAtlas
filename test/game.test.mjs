import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium, webkit } from 'playwright'

const url = new URL('../dist/index.html', import.meta.url).href

for (const engine of [chromium, webkit]) {
  test(engine.name(), async (t) => {
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 100)))
    page.on('requestfailed', (request) => errors.push(request.url().slice(0, 100)))
    page.setDefaultTimeout(3500)
    const click = (id) => page.locator('#' + id).click()
    const lamps = page.locator('.lamp')
    const active = () => page.locator('.lamp[aria-pressed=true]').count()
    const menu = () =>
      page
        .locator('#begin')
        .innerText()
        .then((label) => label.toLowerCase())

    await page.goto(url)
    assert.equal(await menu(), 'begin')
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
    assert.equal(await lamps.count(), 6)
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
      const reachable = await lamps.evaluateAll((items) =>
        items.map((el) => {
          const rect = el.getBoundingClientRect()
          const x = rect.x + rect.width / 2,
            y = rect.y + rect.height / 2
          return el.contains(document.elementFromPoint(x, y))
        }),
      )
      assert.ok(reachable.every(Boolean), 'Lantern unreachable at ' + width + ' × ' + height)
    }
    await lamps.nth(1).click()
    await lamps.nth(1).click()
    assert.equal(await active(), 0)
    await lamps.first().click()
    await page.keyboard.press('Escape')
    assert.equal(await menu(), 'resume')
    await page.reload()
    assert.equal(await menu(), 'resume')
    await click('begin')
    assert.equal(await active(), 1)
    await click('reset')
    assert.equal(await active(), 0)
    for (const index of [0, 2, 5]) await lamps.nth(index).click()
    assert.ok(await page.locator('#discovery').isVisible())
    await click('return')
    assert.equal(await menu(), 'replay')
    await click('begin')
    assert.equal(await active(), 0)
    assert.ok(await page.locator('#discovery').isHidden())
    assert.deepEqual(errors, [])
  })
}
