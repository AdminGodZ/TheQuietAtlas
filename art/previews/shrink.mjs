// Makes a small copy of every photograph. The overview shows the small ones, and
// the atlas shows them until the photograph itself has arrived.
//
//   node art/previews/shrink.mjs
//
// The photographer in capture.mjs runs this too, for the islands it has taken.
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const folder = new URL('../../src/assets/previews/', import.meta.url)
const width = 480

export async function shrink(browser, chosen = []) {
  const page = await browser.newPage()
  for (const name of await readdir(folder)) {
    const [, id, layout] = name.match(/^(.+)-(wide|tall)\.webp$/) ?? []
    if (!id || id.endsWith('-small') || (chosen.length && !chosen.includes(id))) continue
    const photograph = (await readFile(new URL(name, folder))).toString('base64')
    const small = await page.evaluate(
      async ([photograph, width]) => {
        const image = new Image()
        image.src = 'data:image/webp;base64,' + photograph
        await image.decode()
        const height = Math.round((width * image.naturalHeight) / image.naturalWidth)
        const canvas = Object.assign(document.createElement('canvas'), { width, height })
        const pen = canvas.getContext('2d')
        pen.imageSmoothingQuality = 'high'
        pen.drawImage(image, 0, 0, width, height)
        return canvas.toDataURL('image/webp', 0.8)
      },
      [photograph, width],
    )
    const [type, bytes] = small.split(',')
    if (!type.includes('image/webp')) throw new Error('This browser cannot write WebP.')
    await writeFile(new URL(`${id}-small-${layout}.webp`, folder), Buffer.from(bytes, 'base64'))
  }
  await page.close()
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const browser = await chromium.launch()
  await shrink(browser).finally(() => browser.close())
}
