import assert from 'node:assert/strict'
import test from 'node:test'
import { webkit } from 'playwright'
import { Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { withIsland } from '../art/still-water/assembly.mjs'
import { serve, isLocalAsset } from './site.mjs'
import { opening, shots, tour, orbit, orbitDuration } from '../src/levels/still-water/tour.ts'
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

test('The ruff of the fox stays on its shoulders and meets the head as it wakes', async () => {
  await withIsland((root, stage) => {
    const head = root.getObjectByName('Mask'),
      flank = root.getObjectByName('Flank')
    // The skin comes first, then the full coat and the plain one for a distance.
    const supple = []
    flank.traverse((o) => {
      if (o.isSkinnedMesh) supple.push(o)
    })
    const [skin, ...coats] = supple
    assert.equal(coats.length, 2)
    const rest = head.matrix.clone()
    // The ends of the neck and the belly, by how firmly they follow the skull.
    const { skinWeight, position } = skin.geometry.attributes
    const ends = [],
      belly = []
    for (let i = 0; i < position.count; i++)
      if (skinWeight.getZ(i) > 0.995) ends.push(i)
      else if (skinWeight.getX(i) > 0.995) belly.push(i)
    assert.ok(ends.length > 20 && belly.length > 200)
    stage.hit('fox', new Vector3())
    for (let i = 1; i < 90; i++) stage.animate(i / 60, 1 / 60)
    root.updateMatrixWorld(true)
    assert.ok(head.position.y - new Vector3().setFromMatrixPosition(rest).y > 0.15)
    const move = head.matrix.clone().multiply(rest.invert())
    const shown = new Vector3(),
      expected = new Vector3()
    const check = (list, by) => {
      for (const i of list) {
        expected.fromBufferAttribute(position, i).applyMatrix4(by)
        assert.ok(skin.getVertexPosition(i, shown).distanceTo(expected) < 0.003)
      }
    }
    check(ends, move)
    check(belly, new Matrix4())
    // Every hair moves as one with the skin it grows from.
    for (const { geometry } of coats) {
      const { skinWeight: hair } = geometry.attributes,
        { array } = geometry.index
      assert.ok(array.length > 9000)
      for (let i = 0; i < array.length; i += 3)
        assert.equal(hair.getZ(array[i]), hair.getZ(array[i + 2]))
    }
  }, false)
})

test('The slow orbit repeats smoothly and frames the maple, vane, boat and buoy', async () => {
  await withIsland((root) => {
    const canopy = root
      .getObjectByName('MountainMaple')
      .children.find((o) => o.isInstancedMesh && o.material.colorWrite)
    const landmarks = []
    const m = new Matrix4()
    for (let i = 0; i < canopy.count; i += 8) {
      canopy.getMatrixAt(i, m)
      landmarks.push(new Vector3().setFromMatrixPosition(m).applyMatrix4(canopy.matrixWorld))
    }
    for (const name of ['Skiff', 'Koi']) {
      root.getObjectByName(name).traverse((o) => {
        if (!o.isMesh) return
        const p = o.geometry.attributes.position
        for (let j = 0; j < p.count; j += 8)
          landmarks.push(new Vector3().fromBufferAttribute(p, j).applyMatrix4(o.matrixWorld))
      })
    }
    landmarks.push(new Vector3(6.35, -0.251, 4.883))
    const cursor = new Vector3()
    for (const aspect of [1920 / 804, 16 / 9, 4 / 3, 1, 390 / 844]) {
      const c = new PerspectiveCamera(
        (2 * Math.atan(lensFor(aspect)) * 180) / Math.PI,
        aspect,
        0.08,
        155,
      )
      const position = (t) => cameraPosition(orbit(t), aspect)
      assert.ok(position(0).distanceTo(position(orbitDuration)) < 1e-8)
      const from = position(orbitDuration).sub(position(orbitDuration - 0.001))
      const to = position(0.001).sub(position(0))
      assert.ok(from.distanceTo(to) < 0.00001)
      for (let n = 0; n < 60; n++) {
        const pose = orbit((n * orbitDuration) / 60)
        c.position.copy(cameraPosition(pose, aspect))
        c.lookAt(...pose.target)
        c.updateMatrixWorld()
        for (const p of landmarks) {
          cursor.copy(p).project(c)
          assert.ok(Math.max(Math.abs(cursor.x), Math.abs(cursor.y)) < 0.99)
        }
      }
    }
  })
})

test('Airborne leaves keep crossing the eaves as earlier leaves settle, including after a gust', async () => {
  await withIsland((root, island) => {
    const mesh = root.getObjectByName('Loose leaves')
    const m = new Matrix4(),
      p = new Vector3()
    const previous = new Float32Array(mesh.count)
    let airborne = 0,
      maximum = 0,
      belowWaterline = 0
    for (let frame = 0; frame < 3 * 120; frame++) {
      const t = frame / 10
      if (frame === 120) island.hit('maple', new Vector3())
      island.animate(t, 0.1)
      airborne = 0
      let crossing = 0
      for (let j = 0; j < mesh.count; j++) {
        mesh.getMatrixAt(j, m)
        p.setFromMatrixPosition(m)
        // A floating leaf must survive the troughs below mean lake level.
        if (p.y < -0.009 && m.getMaxScaleOnAxis() > 0.043) belowWaterline++
        const falling = p.y < previous[j] - 0.01
        previous[j] = p.y
        if (m.getMaxScaleOnAxis() < 0.043 || p.y < 0.18 || !falling) continue
        airborne++
        // Leaves clear of the roof, in front of the island, within the
        // opening composition. Do not count the leaves on the water.
        if (p.z > 2.88 && p.z < 8.75 && p.x > -7.8 && p.x < 7.8 && p.y > 0.54) crossing++
      }
      if (frame > 0) assert.ok(crossing >= 10, 'Leaf flow stopped at ' + t)
      if (frame > 120 && frame < 145) maximum = Math.max(airborne, maximum)
    }
    assert.ok(belowWaterline > 0, 'Floating leaves vanished in the trough of a wave')
    assert.ok(maximum > airborne + 20, 'The tree should release an extra shower on demand')
    island.hit('house', new Vector3())
    assert.equal(mesh.visible, false)
    island.overview()
    assert.equal(mesh.visible, true)
  }, false)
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
  assert.equal(await page.locator('#orbit').count(), 0)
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
  await page.click('.trigger')
  await page.click('#orbit')
  await page.locator('#leave-tour').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.trigger').waitFor()
  assert.equal(await page.locator('#instruments [aria-pressed=true]').count(), 0)
  await Promise.all([
    page.waitForResponse((r) => /\/shore-[^/]+\.mp3$/.test(r.url()) && r.status() === 200),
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
  const audio = requests.filter((x) => x.endsWith('.mp3'))
  const names = audio.map((x) => x.split('/').pop().split('-')[0])
  assert.equal(new Set(names).size, names.length, 'A recording was downloaded twice')
  for (const name of ['effects', 'birds', 'flute', 'marimba', 'shore']) assert.ok(names.includes(name), name)
  for (const name of ['piano', 'violin', 'cello', 'organ']) assert.ok(!names.includes(name), name)
  assert.equal(requests.filter((x) => x.endsWith('.glb')).length, 1)
  assert.equal(requests.filter((x) => x.endsWith('.wasm')).length, 1)
  assert.equal(await page.locator('#instruments [aria-pressed=true]').count(), 0)
  await page.click('#sound')
})
