// Photographs a drawing for the models: node print.mjs drawing.svg picture.png width height
import { readFile } from 'node:fs/promises'
import { webkit } from 'playwright'

const [source, target, width, height] = process.argv.slice(2)
const browser = await webkit.launch()
try {
  const page = await browser.newPage({ viewport: { width: +width, height: +height } })
  await page.setContent(
    `<!doctype html><style>html,body{margin:0;background:#fff}svg{display:block}</style>${await readFile(source, 'utf8')}`,
  )
  await page.screenshot({ path: target })
} finally {
  await browser.close()
}
