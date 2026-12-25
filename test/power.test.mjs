import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { game } from './isles.mjs'
import atlas from '../src/game/honours.json' with { type: 'json' }

const ids = Object.keys(atlas.badges)

// Hand out the animation frames of the page one by one, with any time on them.
// It stands in for screens of every speed, and for minutes of waiting.
async function metronome(page) {
  await page.addInitScript(() => {
    const native = window.requestAnimationFrame.bind(window)
    const waiting = new Map()
    let manual = false,
      clock = 0,
      next = 1e6
    window.requestAnimationFrame = (f) => {
      if (!manual) return native(f)
      waiting.set(++next, f)
      return next
    }
    const cancel = window.cancelAnimationFrame.bind(window)
    window.cancelAnimationFrame = (id) => (waiting.delete(id) ? undefined : cancel(id))
    let drawn = 0
    const { drawElements, drawArrays, bindFramebuffer } = WebGL2RenderingContext.prototype
    const target = new WeakMap()
    WebGL2RenderingContext.prototype.bindFramebuffer = function (kind, buffer) {
      if (kind !== this.READ_FRAMEBUFFER) target.set(this, buffer)
      return bindFramebuffer.call(this, kind, buffer)
    }
    // Only the last pass of a frame goes to the canvas.
    const count = (gl) => (drawn += target.get(gl) ? 0 : 1)
    WebGL2RenderingContext.prototype.drawElements = function (...args) {
      count(this)
      return drawElements.apply(this, args)
    }
    WebGL2RenderingContext.prototype.drawArrays = function (...args) {
      count(this)
      return drawArrays.apply(this, args)
    }
    Object.assign(window, {
      async takeOver() {
        manual = true
        // Let the frames that are already under way run out.
        for (let i = 0; i < 3; i++) await new Promise((done) => native(done))
        clock = performance.now()
      },
      // Run a screen of this many hertz for a second, and answer how often it drew.
      second(hertz, each) {
        drawn = 0
        for (let i = 0; i < hertz; i++) {
          clock += 1000 / hertz
          each?.(i)
          const due = [...waiting.values()]
          waiting.clear()
          for (const f of due) f(clock)
        }
        return drawn
      },
      later(ms) {
        clock += ms
      },
    })
  })
}
const about = (n, wanted) => assert.ok(Math.abs(n - wanted) <= 2, `${n} frames instead of ${wanted}`)

test('An island draws 60 frames a second on any screen, and half of that once it is left alone', async (t) => {
  const { page, url } = await game(t, ids[10], { motion: true })
  await metronome(page)
  await page.goto(url)
  await page.waitForSelector('#gameplay .loaded canvas')
  await page.evaluate(() => takeOver())
  const turning = () =>
    page.evaluate(() =>
      second(120, (i) =>
        document
          .querySelector('#world-canvas')
          .dispatchEvent(new KeyboardEvent('keydown', { code: i % 60 < 30 ? 'ArrowLeft' : 'ArrowRight', bubbles: true })),
      ),
    )
  about(await page.evaluate(() => second(60)), 60)
  about(await page.evaluate(() => second(120)), 60)
  about(await turning(), 60)
  // Nobody touches anything for almost half a minute.
  await page.evaluate(() => later(25000))
  await page.evaluate(() => second(60))
  about(await page.evaluate(() => second(60)), 30)
  about(await page.evaluate(() => second(120)), 30)
})

test('Touching an island wakes it at once, and the setting keeps it at full speed', async (t) => {
  const { page, url } = await game(t, ids[10], { motion: true })
  await metronome(page)
  await page.addInitScript(() => {
    // The clock of the page follows the frames, so that input counts as recent.
    const now = performance.now.bind(performance)
    let ahead = 0
    performance.now = () => now() + ahead
    window.wait = (ms) => {
      ahead += ms
      later(ms)
    }
  })
  await page.goto(url)
  await page.waitForSelector('#gameplay .loaded canvas')
  await page.evaluate(() => takeOver())
  await page.evaluate(() => (wait(25000), second(60)))
  about(await page.evaluate(() => second(60)), 30)
  await page.evaluate(() => {
    wait(60000)
    dispatchEvent(new PointerEvent('pointermove'))
    later(-59000)
  })
  about(await page.evaluate(() => second(60)), 60)

  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('quiet-atlas.v2') ?? '{"entries":{}}')
    localStorage.setItem('quiet-atlas.v2', JSON.stringify({ ...save, rest: false }))
  })
  await page.reload()
  await page.waitForSelector('#gameplay .loaded canvas')
  await page.evaluate(() => takeOver())
  await page.evaluate(() => (wait(25000), second(60)))
  about(await page.evaluate(() => second(60)), 60)
})

test('A mouse passing over the atlas wakes nothing, and one that rests on the picture does', async (t) => {
  const { page, base } = await game(t, ids[0], { engine: chromium })
  // Without this the page would come to life by itself after a while.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } })
  })
  const models = []
  page.on('request', (r) => {
    if (r.url().endsWith('.glb')) models.push(r.url())
  })
  await page.goto(base + '#/atlas/' + ids[0])
  const image = page.locator('.photograph img')
  await image.evaluate((img) => img.decode())
  const picture = await page.locator('.preview .viewport').boundingBox()
  const row = async (id) => page.locator(`.row[data-level="${id}"]`).boundingBox()
  const across = [await row(ids[0]), await row(ids[1]), await row(ids[2]), await row(ids[3]), picture]
  for (const { x, y, width, height } of across)
    await page.mouse.move(x + width / 2, y + height / 2, { steps: 3 })
  await page.mouse.move(2, 2, { steps: 4 })
  await page.waitForTimeout(600)
  for (const id of ids.slice(1, 4)) {
    await page.keyboard.press('ArrowDown')
    await page.waitForSelector(`.row.current[data-level="${id}"]`)
  }
  await page.waitForTimeout(400)
  assert.deepEqual(models, [])
  assert.equal(await page.locator('.preview canvas').count(), 0)
  assert.equal(await page.locator('.viewport').getAttribute('aria-busy'), 'false')
  await page.mouse.move(picture.x + picture.width / 2, picture.y + picture.height / 2, { steps: 3 })
  await page.waitForSelector('#atlas .loaded canvas')
  assert.equal(models.length, 1)
  // An island that stands ready needs no second invitation after a visit.
  await page.click('#enter')
  await page.waitForSelector('#gameplay .loaded canvas')
  await page.mouse.move(2, 2)
  await page.keyboard.press('Escape')
  await page.waitForSelector('#atlas .loaded canvas')
  assert.equal(models.length, 1)
})
