import test from 'node:test'
import assert from 'node:assert/strict'
import { game } from './isles.mjs'

test('The observatory responds to touch with motion reduced and the menu fits after rotation', async (t) => {
  const { base, page, tap, frame } = await game(t, 'still-water', {
    viewport: { width: 1440, height: 900 },
  })
  await page.goto(base)
  const canvas = page.locator('#home .loaded canvas')
  await canvas.waitFor()
  await page.evaluate(() => document.fonts.ready)
  const plate = page.getByRole('link', { name: 'Open atlas' })
  await plate.waitFor()
  // The globe and the brass telescope are independent of the camera.
  // Only a player's gesture should change the image with motion reduced.
  for (const [x, y] of [
    [944, 240],
    [715, 403],
  ]) {
    await page.mouse.move(x, y)
    assert.equal(await canvas.evaluate((c) => c.style.cursor), 'pointer')
    const before = await canvas.screenshot()
    await tap([x, y])
    const after = await canvas.screenshot()
    assert.ok(!before.equals(after))
    await frame()
    assert.ok(after.equals(await canvas.screenshot()))
  }

  await page.evaluate(() =>
    localStorage.setItem('quiet-atlas.v1', JSON.stringify({ lamps: '001010', still: true })),
  )
  await page.reload()
  await canvas.waitFor()
  await page.getByRole('link', { name: 'Continue' }).waitFor()
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [568, 320],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height })
    await frame()
    const hidden = await page
      .locator('#home nav :is(a,button), .tools button')
      .evaluateAll((items) =>
        items
          .filter((item) => {
            const b = item.getBoundingClientRect()
            return (
              b.left < 0 ||
              b.right > innerWidth ||
              b.top < 0 ||
              b.bottom > innerHeight ||
              !item.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
            )
          })
          .map((item) => item.id),
      )
    assert.deepEqual(hidden, [], width + ' × ' + height)
  }
  await plate.tap()
  await page.waitForSelector('#atlas .loaded')
})
