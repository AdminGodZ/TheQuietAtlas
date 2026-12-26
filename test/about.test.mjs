import assert from 'node:assert/strict'
import test from 'node:test'
import { webkit } from 'playwright'
import { serve } from './site.mjs'
import atlas from '../src/game/honours.json' with { type: 'json' }

test('The title screen says what the game is and the overview leads to every difficulty', async (t) => {
  const url = await serve(t)
  const browser = await webkit.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(15000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => r.status() >= 400 && errors.push(r.url()))
  t.after(() => assert.deepEqual(errors, []))
  const photographs = () =>
    page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .map((entry) => entry.name.split('/').pop())
        .filter((name) => name.endsWith('.webp') && !name.includes('-small-')),
    )
  const about = page.locator('#about-game')
  const blurb = page.locator('#home .blurb')

  await page.goto(url)
  assert.match(await blurb.innerText(), /27 miniature islands/)
  await page.click('#about')
  await about.waitFor()
  const pages = about.locator('ul a')
  assert.deepEqual(
    await pages.locator('strong').allInnerTexts(),
    atlas.ranks.map(({ name }) => name),
  )
  await page.waitForLoadState('networkidle')
  const islands = Object.keys(atlas.badges)
  const large = (await photographs()).filter((name) => islands.some((id) => name.startsWith(id)))
  assert.ok(large.length && large.every((name) => name.startsWith('still-water-')), 'only the large one is full size')
  // Nothing may stick out sideways, and the text must clear the close button.
  for (const [width, height] of [
    [1440, 810],
    [844, 390],
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height })
    const size = width + ' × ' + height
    assert.ok(await about.evaluate((d) => d.scrollWidth <= d.clientWidth), size)
    assert.ok(await page.getByRole('button', { name: 'Close' }).isVisible(), size)
  }
  await page.keyboard.press('Escape')
  await about.waitFor({ state: 'detached' })

  await page.click('#about')
  await pages.nth(2).click()
  await page.waitForURL(url + '#/atlas/porcelain-spring')
  assert.equal(await about.count(), 0)
  assert.equal(await page.locator('#atlas h2').innerText(), 'The Porcelain Spring')

  // A returning player sees where they stopped and how far they are.
  await page.evaluate(() =>
    localStorage.setItem(
      'quiet-atlas.v2',
      JSON.stringify({
        last: 'still-water',
        entries: {
          'still-water': { state: '001010', completed: false },
          'blossom-line': { state: '', completed: true },
        },
      }),
    ),
  )
  await page.goto('about:blank')
  await page.goto(url)
  assert.equal(await blurb.innerText(), 'You left off on Still Water. 1 of 27 islands solved.')
  // With both buttons there, the menu is at its tallest.
  for (const [width, height] of [
    [1440, 810],
    [768, 1024],
    [390, 664],
    [320, 568],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height })
    const clashes = await page.evaluate(() => {
      const parts = [...document.querySelectorAll('#home h1, #home nav :is(a, button), .tools button')]
      const boxes = parts.map((part) => part.getBoundingClientRect())
      const outside = boxes.some((b) => b.x < 0 || b.y < 0 || b.right > innerWidth || b.bottom > innerHeight)
      const touching = boxes.some((a, i) =>
        boxes.some(
          (b, j) => j > i && a.right > b.x && b.right > a.x && a.bottom > b.y && b.bottom > a.y,
        ),
      )
      return { outside, touching }
    })
    assert.deepEqual(clashes, { outside: false, touching: false }, width + ' × ' + height)
  }
  await page.click('#about')
  assert.match(await pages.first().innerText(), /1 of 3 solved/)
})
