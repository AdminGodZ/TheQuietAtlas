import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { chromiumStart, game, screen, useCamera } from './isles.mjs'
import { opening, views } from '../src/levels/porcelain-spring/tour.ts'
import { eyes, spots } from '../src/levels/porcelain-spring/gaze.ts'
import {
  find,
  fits,
  homes,
  initial,
  lanternNames,
  pack,
  paintings,
  screenNames,
  slide,
  slots,
  steps,
  turn,
} from '../src/levels/porcelain-spring/rules.ts'
import site from '../src/levels/porcelain-spring/layout.json' with { type: 'json' }

const fifth = 'porcelain-spring'
// The porch is reached by touching it, not from the list.
const { veranda: _, ...menu } = views
const slotX = (n) => (n - (slots - 1) / 2) * site.screens.pitch
const panelAt = (s, i) => [slotX(s.screens[i]), site.screens.y, site.screens.rails[i]]
const lanternAt = (i) => site.lanterns.places[i].at
// What has to be done before a picture can come together, one tap at a time.
function chores(s) {
  const { screens, lanterns } = homes(s.found)
  const list = []
  screens.forEach((home, i) => {
    for (let n = s.screens[i]; home !== null && n !== home; n = (n + 1) % slots)
      list.push(['screen', i])
  })
  lanterns.forEach((home, i) => {
    for (let n = s.lanterns[i]; home !== null && n !== home; n = (n + 1) % steps)
      list.push(['globe', i])
  })
  return list
}
const apply = (s, [kind, i]) =>
  kind === 'screen' ? slide(s, i, (s.screens[i] + 1) % slots) : turn(s, i)
// Turn the island with the arrow keys, the way a hand without a mouse would.
function compass(page) {
  let { yaw, pitch } = opening
  const press = async (key, times) => {
    for (let k = 0; k < times; k++) await page.keyboard.press(key)
  }
  return {
    get pose() {
      return { ...opening, yaw, pitch }
    },
    home() {
      yaw = opening.yaw
      pitch = opening.pitch
    },
    async face(spot) {
      await page.locator('#gameplay canvas').focus()
      const across = Math.round((spot.yaw - yaw) / 0.099)
      const up = Math.round((spot.pitch - pitch) / 0.085)
      await press(up > 0 ? 'ArrowUp' : 'ArrowDown', Math.abs(up))
      await press(across > 0 ? 'ArrowRight' : 'ArrowLeft', Math.abs(across))
      yaw += across * 0.099
      pitch += up * 0.085
    },
    // The camera settles on the exact spot once a picture is complete.
    settle(spot) {
      yaw = spot.yaw
      pitch = spot.pitch
    },
  }
}

test('A fifth island, previous chapters, unfinished games and return navigation coexist', async (t) => {
  const { page, frame, base, load, inspect, press, state } = await game(t, fifth)
  await page.addInitScript(() => {
    if (localStorage.getItem('quiet-atlas.v2')) return
    localStorage.setItem(
      'quiet-atlas.v2',
      JSON.stringify({
        volume: 41,
        still: true,
        last: 'velvet-tide',
        version: 2,
        game: 'the-quiet-atlas',
        entries: {
          'still-water': { state: '', completed: true },
          'winter-quarters': { state: 'n10134', completed: false },
        },
      }),
    )
  })
  await page.setViewportSize({ width: 850, height: 390 })
  await page.goto(base + '#/atlas/velvet-tide')
  await page.waitForSelector('#atlas .loaded')
  const viewable = () =>
    page.evaluate(() => {
      const index = document.querySelector('.index').getBoundingClientRect()
      const nav = document.querySelector('.pagination').getBoundingClientRect()
      return Array.from(document.querySelectorAll('.row')).every((o) => {
        const rect = o.getBoundingClientRect()
        return rect.top >= index.top - 1 && rect.bottom <= Math.min(index.bottom, nav.top) + 1
      })
    })
  assert.ok(await viewable())
  await page.locator('.row.current').press('ArrowRight')
  await page.waitForURL(base + '#/atlas/' + fifth)
  await page.waitForSelector('#atlas .loaded')
  assert.equal(await page.locator('.row.current .name').textContent(), 'The Porcelain Spring')
  await page.getByRole('button', { name: 'Previous page' }).click()
  await page.waitForURL(base + '#/atlas/velvet-tide')
  await page.getByRole('button', { name: 'Next page' }).click()
  await page.waitForURL(base + '#/atlas/' + fifth)
  await page.waitForSelector('.loaded canvas')
  await page.click('#enter')
  await load()
  await page.setViewportSize({ width: 1196, height: 746 })
  for (const key of Object.keys(menu)) {
    await inspect(key)
    await page.keyboard.press('Escape')
    await frame()
  }
  for (const label of [
    'Sliding doors',
    'Capybaras',
    'Floating yuzu',
    'Bamboo fountain',
    'Cedar bucket',
    'Eave lanterns',
    'Citrus garden',
    'Flowering shrubs',
    'Tangerine tree',
    'Cabinet drawer',
    'Stoneware kettle',
    'Hanging scroll',
    'Porch bell',
    'Chimes',
    'Porcelain finial',
  ]) {
    await press(label)
  }
  assert.equal(await state(), '')
  await press(lanternNames[1])
  assert.equal(await state(), pack(turn(initial(), 1)))
  await page.click('#reset')
  assert.equal(await state(), '')
  await page.click('#home-button')
  await page.waitForSelector('#atlas .loaded')
  const profile = await page.evaluate(() => JSON.parse(localStorage.getItem('quiet-atlas.v2')))
  assert.equal(profile.entries['winter-quarters'].state, 'n10134')
  assert.equal(profile.entries['still-water'].completed, true)
  assert.equal(profile.volume, 41)
  assert.equal(await page.locator('.tally').textContent(), '1 of 27 completed')
})

test('A full playthrough by touch, on a phone, on its side and on a desktop, with a reload in between', async (t) => {
  const { page, visit, frame, tap, state, reload, win } = await game(t, fifth, {
    viewport: { width: 390, height: 844 },
  })
  await visit()
  const view = compass(page)
  const aim = (p) => screen(p, page.viewportSize(), opening, view.pose)
  let s = initial()
  for (const found of paintings.keys()) {
    if (found === 1) await page.setViewportSize({ width: 844, height: 390 })
    if (found === 2) await page.setViewportSize({ width: 1280, height: 800 })
    await frame()
    // The spot alone does nothing while a piece is still wrong.
    await view.face(opening)
    for (const chore of chores(s)) {
      const [kind, i] = chore
      await tap(aim(kind === 'screen' ? panelAt(s, i) : lanternAt(i)))
      s = apply(s, chore)
      assert.equal(await state(), pack(s))
    }
    assert.ok(fits(s))
    if (found === 1) {
      await reload()
      view.home()
      assert.equal(await state(), pack(s))
    }
    await view.face(spots[found])
    await frame()
    s = find(s)
    if (found < 2) assert.equal(await state(), pack(s))
    view.settle(spots[found])
  }
  await win()
})

test('Screens slide and lanterns turn under a mouse, and the empty air still turns the island', async (t) => {
  const { page, visit, frame, state } = await game(t, fifth)
  await visit()
  const size = page.viewportSize()
  const at = (p) => screen(p, size, opening, opening)
  let s = initial()
  const drag = async (from, to) => {
    await page.mouse.move(...from)
    await page.mouse.down()
    for (let k = 1; k <= 8; k++)
      await page.mouse.move(...from.map((n, i) => n + ((to[i] - n) * k) / 8))
    await page.mouse.up()
    await frame()
  }
  // All the way past the end of the rail, then back by two places.
  const [x, y, z] = panelAt(s, 1)
  await drag(at([x, y - 0.6, z]), at([slotX(-2), y - 0.6, z]))
  s = slide(s, 1, 0)
  assert.equal(await state(), pack(s))
  await drag(at([slotX(0), y - 0.6, z]), at([slotX(2), y - 0.6, z]))
  s = slide(s, 1, 2)
  assert.equal(await state(), pack(s))
  const [u, w] = at(lanternAt(0))
  await drag([u, w], [u + 38 * 3 + 9, w])
  s = turn(s, 0, 3)
  assert.equal(await state(), pack(s))
  await drag([u, w], [u - 38 * 2 - 9, w])
  s = turn(s, 0, -2)
  assert.equal(await state(), pack(s))
  await drag([size.width * 0.9, size.height * 0.2], [size.width * 0.7, size.height * 0.24])
  assert.equal(await state(), pack(s))
})

test('With motion and sound, tours change nothing and the ending survives a reload', async (t) => {
  const s = await useCamera(t, fifth, menu, 'spring')
  const { page, press, state, frame, reload } = s
  await page.waitForTimeout(1300)
  let now = initial()
  for (const found of paintings.keys()) {
    await reload()
    const view = compass(page)
    for (const [kind, i] of chores(now)) {
      await press((kind === 'screen' ? screenNames : lanternNames)[i])
      now = apply(now, [kind, i])
      await page.waitForTimeout(kind === 'screen' ? 760 : 480)
    }
    assert.equal(await state(), pack(now))
    await view.face(spots[found])
    now = find(now)
    await page.waitForFunction(
      (text) =>
        JSON.parse(localStorage.getItem('quiet-atlas.v2')).entries['porcelain-spring'].state ===
        text,
      pack(now),
    )
    await frame()
  }
  assert.ok((await state()).endsWith('~'))
  await reload()
  await page.waitForSelector('#discovery', { timeout: 30000 })
  await reload()
  assert.equal(await page.locator('#discovery').count(), 0)
})

test('Every piece that has to stand right carries strokes that show it', async (t) => {
  const { page, base } = await game(t, fifth)
  await page.goto(base)
  const layers = [['crane'], ['waves', 'carp'], ['clouds', 'dragon']]
  const project = (p, found) => {
    const { yaw, pitch, target } = spots[found]
    const [x, y, z] = p.map((n, i) => n - target[i])
    const forward = x * Math.sin(yaw) + z * Math.cos(yaw)
    const k =
      opening.distance / (opening.distance - y * Math.sin(pitch) - forward * Math.cos(pitch))
    return [
      768 + 64 * k * (x * Math.cos(yaw) - z * Math.sin(yaw)),
      512 - 64 * k * (y * Math.cos(pitch) - forward * Math.sin(pitch)),
      k * 64,
    ]
  }
  assert.equal(eyes.length, paintings.length)
  for (const [found, names] of layers.entries()) {
    const spotted = []
    homes(found).lanterns.forEach((home, i) => {
      const [x, y, k] = project(lanternAt(i), found)
      const r = 0.68 * site.lanterns.radius * k
      spotted.push({ needed: home !== null, box: [x - r, y - r, 2 * r, 2 * r] })
    })
    homes(found).screens.forEach((home, i) => {
      if (home === null) return
      const [w, h] = site.screens.size
      const [x, y, k] = project([slotX(home), site.screens.y, site.screens.rails[i]], found)
      spotted.push({ needed: true, box: [x - (w * k) / 2, y - (h * k) / 2, w * k, h * k] })
    })
    const files = await Promise.all(
      names.map((n) => readFile(`src/assets/porcelain-spring/${n}.svg`, 'base64')),
    )
    const ink = await page.evaluate(
      async ({ files, boxes }) => {
        const canvas = document.createElement('canvas')
        canvas.width = 1536
        canvas.height = 1024
        const pen = canvas.getContext('2d')
        for (const file of files) {
          const image = new Image()
          image.src = 'data:image/svg+xml;base64,' + file
          await image.decode()
          pen.drawImage(image, 0, 0)
        }
        return boxes.map((box) => {
          const { data } = pen.getImageData(...box.map(Math.round))
          let strokes = 0
          for (let i = 0; i < data.length; i += 4)
            if (data[i + 3] > 128 && Math.abs(data[i] - data[i + 2]) > 45) strokes++
          return strokes / (data.length / 4)
        })
      },
      { files, boxes: spotted.map((s) => s.box) },
    )
    for (const [i, { needed }] of spotted.entries())
      assert.ok(needed ? ink[i] > 0.08 : ink[i] < 0.12, `${names} on piece ${i}: ${ink[i]}`)
  }
})

test('Chromium paints the pictures onto the island without shader errors', async (t) => {
  const s = await chromiumStart(t, fifth, ['Bamboo fountain', 'Floating yuzu'])
  const { page, press, frame, state } = s
  await page.keyboard.press('Escape')
  // How blue the spout and the handle are, where the tips of both wings lie.
  const ink = async () => {
    const shot = (await page.locator('#gameplay canvas').screenshot()).toString('base64')
    return page.evaluate(async (shot) => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + shot
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const pen = canvas.getContext('2d')
      pen.drawImage(image, 0, 0)
      return [
        [262, 262, 40, 44],
        [580, 288, 44, 26],
      ].map((box) => {
        const { data } = pen.getImageData(...box)
        let blue = 0
        for (let i = 0; i < data.length; i += 4) blue += data[i + 2] - data[i]
        return blue / (data.length / 4)
      })
    }, shot)
  }
  const view = compass(page)
  await view.face(spots[0])
  await frame()
  const painted = await ink()
  let now = initial()
  for (const chore of chores(now)) {
    await press((chore[0] === 'screen' ? screenNames : lanternNames)[chore[1]])
    now = apply(now, chore)
  }
  await frame()
  // The last piece fell into place in the right spot, so the crane has left.
  now = find(now)
  assert.equal(await state(), pack(now))
  const bare = await ink()
  for (const [i, blue] of painted.entries())
    assert.ok(blue > bare[i] + 18, `${blue} after ${bare[i]}`)
})
