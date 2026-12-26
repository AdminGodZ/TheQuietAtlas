// Draws the pages of the book, one spread for every difficulty.
//
//   npm run art:pages [-- 6 10 …]
//
// A spread has a left page, a right page, and a mark for every island: the part of
// the left page that changes while that island is chosen. The places of the medals
// and names go to src/components/places.json, in units of a page 600 wide.
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const names = [
  'easy',
  'normal',
  'hard',
  'very-hard',
  'extreme',
  'insane',
  'nightmare',
  'hell',
  'godlike',
  'impossible',
]
const root = new URL('../../', import.meta.url),
  folder = new URL('src/assets/pages/', root),
  list = new URL('src/components/places.json', root)
const chosen = process.argv.slice(2).map(Number)
const scale = 2.4,
  quality = 0.84
const font = await readFile(
  new URL('node_modules/@fontsource/marcellus/files/marcellus-latin-400-normal.woff2', root),
)

await mkdir(folder, { recursive: true })
const places = await readFile(list, 'utf8').then(JSON.parse, () => [])
const browser = await chromium.launch({ args: process.platform === 'darwin' ? ['--use-angle=metal'] : [] })
const easel = await browser.newPage({ viewport: { width: 600, height: 750 }, deviceScaleFactor: scale })
const desk = await browser.newPage()

async function draw(paper, art) {
  await easel.setContent(
    `<style>@font-face{font-family:Marcellus;src:url(data:font/woff2;base64,${font.toString('base64')})}` +
      `body{margin:0;background:${paper}}svg{display:block}</style>` +
      `<svg width="600" height="750" viewBox="0 0 600 750">${art}</svg>`,
  )
  await easel.evaluate(() => document.fonts.ready)
  return (await easel.screenshot()).toString('base64')
}
// The surroundings of an island on the page, where its mark has to be.
function reach({ box: [x, y, w, h], text: [left, middle, width] }) {
  const rim = 26
  return [
    Math.max(0, Math.min(x, left) - rim - 14),
    Math.max(0, Math.min(y, middle - 50) - rim),
    Math.min(600, Math.max(x + w, left + width) + rim + 14),
    Math.min(750, Math.max(y + h, middle + 50) + rim),
  ].map((v) => Math.round(v * scale))
}
// Saves a drawing. Given the plain page and an area as well, it keeps only what
// differs from that page in the area.
async function save(name, drawing, plain, area) {
  const { box, picture } = await desk.evaluate(
    async ([drawing, plain, area, quality]) => {
      const open = async (data) => {
        const image = new Image()
        image.src = 'data:image/png;base64,' + data
        await image.decode()
        const canvas = Object.assign(document.createElement('canvas'), {
          width: image.width,
          height: image.height,
        })
        const pen = canvas.getContext('2d', { willReadFrequently: true })
        pen.drawImage(image, 0, 0)
        return { canvas, pixels: () => pen.getImageData(0, 0, canvas.width, canvas.height).data }
      }
      const page = await open(drawing)
      let [x0, y0, x1, y1] = [0, 0, page.canvas.width, page.canvas.height]
      if (plain) {
        const a = page.pixels(),
          b = (await open(plain)).pixels(),
          { width, height } = page.canvas
        ;[x0, y0, x1, y1] = [width, height, 0, 0]
        for (let y = area[1]; y < area[3]; y++)
          for (let x = area[0]; x < area[2]; x++) {
            const i = (y * width + x) * 4
            if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) < 10)
              continue
            x0 = Math.min(x0, x)
            y0 = Math.min(y0, y)
            x1 = Math.max(x1, x + 1)
            y1 = Math.max(y1, y + 1)
          }
      }
      const part = Object.assign(document.createElement('canvas'), { width: x1 - x0, height: y1 - y0 })
      part.getContext('2d').drawImage(page.canvas, -x0, -y0)
      return { box: [x0, y0, x1 - x0, y1 - y0], picture: part.toDataURL('image/webp', quality) }
    },
    [drawing, plain, area, quality],
  )
  const [type, bytes] = picture.split(',')
  if (!type.includes('image/webp')) throw new Error('This browser cannot write WebP.')
  await writeFile(new URL(name + '.webp', folder), Buffer.from(bytes, 'base64'))
  return box.map((v) => v / scale)
}
const tidy = (value) =>
  JSON.parse(JSON.stringify(value), (_, v) => (typeof v === 'number' ? Math.round(v * 10) / 10 : v))

for (const [index, name] of names.entries()) {
  const rank = index + 1
  if (chosen.length && !chosen.includes(rank)) continue
  const page = await import(`./${name}.mjs`)
  for (const file of await readdir(folder)) if (file.startsWith(rank + '-')) await rm(new URL(file, folder))
  const plain = await draw(page.paper, page.verso())
  await save(rank + '-left', plain)
  await save(rank + '-right', await draw(page.paper, page.recto()))
  const marks = []
  for (const i of page.places.keys())
    marks.push(
      await save(
        `${rank}-mark-${i + 1}`,
        await draw(page.paper, page.verso(i)),
        plain,
        reach(page.places[i]),
      ),
    )
  places[index] = tidy(page.places.map((place, i) => ({ ...place, mark: marks[i] })))
  for (const [sprig, art] of Object.entries(page.sprigs ?? {}))
    await writeFile(
      new URL(`${rank}-${sprig}.svg`, folder),
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-34 -34 68 68">${art}</svg>\n`,
    )
  console.log(name)
}
// One island on every line
const text = places.map((page) => page.map((place) => '    ' + JSON.stringify(place)).join(',\n'))
await writeFile(list, `[\n  [\n${text.join('\n  ],\n  [\n')}\n  ]\n]\n`)
await browser.close()
