// Photographs every island as the atlas shows it, once for each shape of the
// book. The atlas shows a photograph at once, while the live island is prepared.
//
//   npm run art:previews [-- id…]
//
// Run it again whenever an island, its opening camera or the finish changes.
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { serve } from '../../test/site.mjs'
import { shrink } from './shrink.mjs'

// The book has two pages side by side, or one above the other on a tall screen.
const layouts = {
  wide: { width: 1440, height: 900 },
  tall: { width: 768, height: 1024 },
}
// A long name takes some height from the picture on a tall screen, so its shape
// varies. The camera keeps the opening's width and height in view, whichever
// is tighter. A photograph with that same shape therefore fits all of them.
const source = await createServer({ server: { middlewareMode: true }, logLevel: 'error' })
async function shape(id) {
  const { opening } = await source.ssrLoadModule(`/src/levels/${id}/tour.ts`)
  return Math.max(1.38, opening.width / opening.height)
}

const folder = new URL('../../src/assets/previews/', import.meta.url)
const closing = []
const base = await serve({ after: (f) => closing.push(f) })
const browser = await chromium.launch({
  args: process.platform === 'darwin' ? ['--use-angle=metal'] : [],
})
await mkdir(folder, { recursive: true })
try {
  for (const [layout, viewport] of Object.entries(layouts)) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 2 })
    await page.goto(base)
    await page.evaluate(() => (location.hash = '#/atlas'))
    const ids = []
    for (;;) {
      await page.waitForSelector('.row')
      const shown = await page.locator('.row').evaluateAll((rows) => rows.map((r) => r.dataset.level))
      if (ids.includes(shown[0])) break
      ids.push(...shown)
      await page.getByRole('button', { name: 'Next page' }).click()
      await page.waitForFunction((id) => !document.querySelector(`[data-level="${id}"]`), shown[0])
    }
    const chosen = process.argv.slice(2)
    for (const id of chosen.length ? chosen : ids) {
      await page.goto('about:blank')
      await page.goto(base + '#/atlas/' + id)
      await page.locator('.preview .viewport').hover()
      await page.waitForSelector('#atlas .loaded canvas', { timeout: 60000 })
      if (layout === 'tall') {
        const { width } = await page.locator('.viewport').boundingBox()
        const height = width / (await shape(id))
        await page.addStyleTag({
          content: `.viewport{inset:0 auto auto 0!important;width:${width}px;height:${height}px}`,
        })
        await page.waitForFunction(
          (ratio) => {
            const { width, height } = document.querySelector('#world-canvas')
            return Math.abs(width / height - ratio) < 0.01
          },
          width / height,
        )
      }
      const picture = await page.evaluate(async () => {
        const canvas = document.querySelector('#world-canvas')
        const small = Object.assign(document.createElement('canvas'), { width: 32, height: 32 })
        const pen = small.getContext('2d', { willReadFrequently: true })
        // The canvas only holds a picture during the frames that drew one.
        for (;;) {
          await new Promise(requestAnimationFrame)
          pen.clearRect(0, 0, 32, 32)
          pen.drawImage(canvas, 0, 0, 32, 32)
          if (pen.getImageData(0, 0, 32, 32).data.some((value) => value)) break
        }
        const blob = await new Promise((done) => canvas.toBlob(done, 'image/webp', 0.9))
        const bytes = new Uint8Array(await blob.arrayBuffer())
        return { type: blob.type, bytes: Array.from(bytes), size: [canvas.width, canvas.height] }
      })
      if (picture.type !== 'image/webp') throw new Error('This browser cannot write WebP.')
      await writeFile(new URL(`${id}-${layout}.webp`, folder), Buffer.from(picture.bytes))
      console.log(id, layout, picture.size.join(' × '), Math.round(picture.bytes.length / 1024) + ' kB')
    }
    await page.close()
  }
  await shrink(browser, process.argv.slice(2))
} finally {
  await browser.close()
  await source.close()
  closing.forEach((f) => f())
}
