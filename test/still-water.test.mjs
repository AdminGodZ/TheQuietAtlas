import assert from 'node:assert/strict'
import test from 'node:test'
import { webkit } from 'playwright'
import { PerspectiveCamera, Vector3 } from 'three'
import { serve, isLocalAsset } from './site.mjs'
import { opening, shots, tour } from '../src/levels/still-water/tour.ts'
import { cameraClearance } from '../src/levels/still-water/camera.ts'

function lensFor(aspect) {
  const span = Math.max(opening.height, opening.width / aspect)
  return Math.max(Math.tan((12.5 * Math.PI) / 180), span / (opening.distance * 2))
}
function cameraPosition(frame, aspect) {
  const radius = Math.max(frame.height, frame.width / aspect) / (2 * lensFor(aspect))
  return new Vector3()
    .setFromSphericalCoords(radius, Math.PI / 2 - frame.pitch, frame.yaw)
    .add(new Vector3(...frame.target))
}
function project(point, { width, height }, frame = opening) {
  const aspect = width / height
  const camera = new PerspectiveCamera((Math.atan(lensFor(aspect)) * 360) / Math.PI, aspect, 0.08, 155)
  camera.position.copy(cameraPosition(frame, aspect))
  camera.lookAt(...frame.target)
  camera.updateMatrixWorld()
  const { x, y } = new Vector3(...point).project(camera)
  return [(width * (x + 1)) / 2, (height * (1 - y)) / 2]
}

test('The entire camera path clears the island and returns to the opening composition', () => {
  const guard = cameraClearance()
  assert.deepEqual(tour(0), opening)
  assert.equal(tour(38.4), undefined)
  for (const aspect of [1920 / 804, 16 / 9, 1, 390 / 844]) {
    let last
    for (let i = 0; i < 2304; i++) {
      const pose = tour(i / 60)
      const eye = cameraPosition(pose, aspect),
        initial = eye.clone()
      guard(eye, new Vector3(...pose.target), false, new Vector3(6.537, 0, 2.287))
      assert.ok(eye.distanceTo(initial) < 0.0001)
      if (last) assert.ok(eye.distanceTo(last) < 0.22, 'Discontinuous camera at ' + i)
      last = eye
    }
    assert.ok(last.distanceTo(cameraPosition(opening, aspect)) < 0.001)
  }
  const target = new Vector3(0, 1.95, 0)
  for (let a = 0; a < Math.PI * 2; a += 0.09) {
    const eye = new Vector3(2.4 * Math.sin(a), 2.19, 2.4 * Math.cos(a))
    guard(eye, target)
    assert.ok(Math.abs(eye.x) > 3.7 || Math.abs(eye.z) > 2.13)
  }
  const eye = new Vector3(0, 3.7, 0.1)
  guard(eye, target)
  assert.ok(eye.y > 4.8)
})

async function open(t, reduced) {
  const url = await serve(t)
  const browser = await webkit.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    hasTouch: true,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  })
  const errors = [],
    requests = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 190))
  })
  page.on('request', (r) => requests.push(r.url()))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  t.after(() => assert.deepEqual(errors, []))
  await page.goto(url + '#/level/still-water')
  const canvas = page.locator('#gameplay .loaded canvas')
  await canvas.waitFor()
  const frame = () =>
    page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
    )
  async function inspect(id) {
    await page.click('.views .trigger')
    await page.click('[data-view=' + id + ']')
    await frame()
  }
  return { url, page, frame, canvas, requests, inspect }
}

test('Direct grabs, the cutaway, drawer travel and phone inspection stay separate from puzzle state', async (t) => {
  const { page, requests, url, canvas, frame, inspect } = await open(t, true)
  assert.ok(requests.some((x) => x.endsWith('.wasm')))
  assert.ok(requests.some((x) => x.endsWith('.glb')))
  assert.deepEqual(
    requests.filter((x) => !isLocalAsset(x, url) || x.endsWith('.mp3')),
    [],
  )
  assert.equal(await page.locator('#tour').count(), 0)
  async function dragAt(pos, view, dx, dy) {
    const [x, y] = project(pos, page.viewportSize(), view)
    await page.mouse.move(x, y)
    assert.equal(await canvas.evaluate((c) => c.style.cursor), 'pointer', 'Missed 3D object at ' + pos)
    const region = { x: Math.round(x - 46), y: Math.round(y - 38), width: 92, height: 84 }
    const shot = () => page.screenshot({ clip: region })
    const reference = await shot()
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 5 })
    await page.mouse.up()
    await frame()
    assert.ok(!reference.equals(await shot()), 'No local motion at ' + pos)
  }
  // A second click on the removed roof must not push the bob behind it.
  const roof = project([1.16, 3.434, 1.274], page.viewportSize())
  const crop = { x: 480, y: 170, width: 565, height: 458 }
  await page.mouse.click(...roof)
  await frame()
  const single = await page.screenshot({ clip: crop })
  await page.click('#recenter')
  await frame()
  await page.mouse.dblclick(...roof)
  await frame()
  assert.ok(single.equals(await page.screenshot({ clip: crop })))
  await page.click('#recenter')
  await frame()
  await inspect('moorings')
  await dragAt([4.137, 0.646, 2.233], shots.moorings, 82, 13)
  await dragAt([6.537, 0.386, 2.287], shots.moorings, -193, 23)
  await page.click('#recenter')
  await frame()
  await inspect('house')
  await dragAt([2.053 - 0.425, 1.576, -0.085], shots.house, -116, -22)
  await dragAt([-2.297, 0.955, -0.898], shots.house, -25, 69)
  await page.click('#recenter')
  await frame()
  await page.setViewportSize({ width: 390, height: 844 })
  await frame()
  await inspect('quay')
  const center = project([0, 1.626, 1.911], page.viewportSize(), shots.quay)
  const before = await canvas.screenshot()
  await page.touchscreen.tap(...center)
  await frame()
  assert.ok(!before.equals(await canvas.screenshot()))
  assert.equal(await page.locator('#instruments [aria-pressed=true]').count(), 0)
  await page.click('#reset')
  await frame()
  await page.click('#home-button')
  await page.locator('#atlas .loaded canvas').waitFor()
  assert.ok(!requests.some((x) => x.endsWith('.mp3')))
})

test('The field recording is opt-in and navigation does not duplicate its audio or the model', async (t) => {
  const { page, requests, inspect } = await open(t, false)
  assert.ok(!requests.some((x) => x.endsWith('.mp3')))
  await Promise.all([
    page.waitForResponse((r) => r.url().endsWith('.mp3') && r.status() === 200),
    page.click('#sound'),
  ])
  await page.click('.trigger')
  await page.click('#tour')
  await page.waitForSelector('#leave-tour')
  await page.click('#leave-tour')
  await page.waitForSelector('#instruments', { state: 'attached' })
  await inspect('den')
  await page.click('#home-button')
  await page.waitForSelector('#atlas .loaded')
  await page.click('#enter')
  await page.waitForSelector('#gameplay .loaded')
  assert.equal(requests.filter((x) => x.endsWith('.mp3')).length, 1)
  assert.equal(requests.filter((x) => x.endsWith('.glb')).length, 1)
  assert.equal(requests.filter((x) => x.endsWith('.wasm')).length, 1)
  assert.equal(await page.locator('#instruments [aria-pressed=true]').count(), 0)
  await page.click('#sound')
})
