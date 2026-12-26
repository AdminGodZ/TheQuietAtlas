// Photographs every island as the atlas shows it. The atlas shows a photograph
// at once, while the live island is prepared.
//
//   npm run art:previews [-- id…]
//
// Run it again whenever an island, its opening camera or the finish changes.
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import atlas from '../../src/game/honours.json' with { type: 'json' }
import { serve } from '../../test/site.mjs'
import { shrink } from './shrink.mjs'

const chosen = process.argv.slice(2)
const folder = new URL('../../src/assets/previews/', import.meta.url)
const closing = []
const base = await serve({ after: (f) => closing.push(f) })
const browser = await chromium.launch({
  args: process.platform === 'darwin' ? ['--use-angle=metal'] : [],
})
await mkdir(folder, { recursive: true })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
  for (const id of chosen.length ? chosen : Object.keys(atlas.badges)) {
    await page.goto('about:blank')
    await page.goto(base + '#/atlas/' + id)
    await page.locator('.preview .viewport').hover()
    await page.waitForSelector('#atlas .loaded canvas', { timeout: 60000 })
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
    await writeFile(new URL(id + '.webp', folder), Buffer.from(picture.bytes))
    console.log(id, picture.size.join(' × '), Math.round(picture.bytes.length / 1024) + ' kB')
  }
  await shrink(browser, chosen)
} finally {
  await browser.close()
  closing.forEach((f) => f())
}
