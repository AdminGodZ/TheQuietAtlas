// Photographs the open book for the documentation, once for every difficulty.
//
//   npm run build && node art/pages/photograph.mjs [ranks…]
//
// Run it again after a change to a page, a medal or one of the islands shown here.
import { writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import atlas from '../../src/game/honours.json' with { type: 'json' }
import { serve } from '../../test/site.mjs'

const shown = [
  'still-water',
  'velvet-tide',
  'modelmakers-isle',
  'sunloom',
  'cloudbreak-quay',
  'hare-hill',
  'last-meridian',
  'sunken-crown',
  'verdant-rift',
  'mantis-court',
]
const chosen = process.argv.slice(2).map(Number)
const folder = new URL('../../docs/readme/', import.meta.url)
const entries = Object.fromEntries(
  Object.keys(atlas.badges).map((id) => [id, { state: '', completed: true }]),
)

const closing = []
const base = await serve({ after: (f) => closing.push(f) })
const browser = await chromium.launch({ args: process.platform === 'darwin' ? ['--use-angle=metal'] : [] })
try {
  const page = await browser.newPage({ viewport: { width: 1840, height: 1240 }, reducedMotion: 'reduce' })
  const desk = await browser.newPage()
  // The photograph of an island is all that is needed here.
  await page.route(/\.(glb|bin)$/, () => {})
  await page.goto(base)
  await page.evaluate(
    (entries) => localStorage.setItem('quiet-atlas.v2', JSON.stringify({ entries })),
    entries,
  )
  for (const [i, id] of shown.entries()) {
    if (chosen.length && !chosen.includes(i + 1)) continue
    await page.goto('about:blank')
    await page.goto(base + '#/atlas/' + id)
    await page.waitForSelector('.photograph:not(.coming) img')
    await page.evaluate(async () => {
      await Promise.all([...document.images].map((image) => image.decode()))
      document.activeElement.blur()
    })
    const book = await page.locator('.volume').boundingBox()
    const picture = await page.screenshot({
      clip: { x: book.x - 100, y: book.y - 30, width: book.width + 200, height: book.height + 68 },
    })
    const small = await desk.evaluate(async (data) => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + data
      await image.decode()
      const canvas = Object.assign(document.createElement('canvas'), { width: 1600 })
      canvas.height = Math.round((1600 * image.height) / image.width)
      const pen = canvas.getContext('2d')
      pen.imageSmoothingQuality = 'high'
      pen.drawImage(image, 0, 0, canvas.width, canvas.height)
      return canvas.toDataURL('image/webp', 0.84)
    }, picture.toString('base64'))
    const name = atlas.ranks[i].name.toLowerCase().replace(' ', '-')
    await writeFile(new URL(name + '.webp', folder), Buffer.from(small.split(',')[1], 'base64'))
    console.log(name)
  }
} finally {
  await browser.close()
  closing.forEach((f) => f())
}
