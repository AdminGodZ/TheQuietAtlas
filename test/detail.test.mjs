import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import * as T from 'three'
import { createServer } from 'vite'

async function modules(t, ...paths) {
  const vite = await createServer({
    configFile: false,
    appType: 'custom',
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  t.after(() => vite.close())
  return Promise.all(paths.map((path) => vite.ssrLoadModule(path)))
}

test('Each camera picks the full or the plain version by its size in the picture', async (t) => {
  const [{ Detail, picture }] = await modules(t, '/src/world/detail.ts')
  const full = new T.Object3D(),
    plain = new T.Object3D()
  const detail = new Detail([full], [plain], () => 1, 100)
  const seen = (camera, distance) => {
    camera.position.z = distance
    camera.updateMatrixWorld()
    detail.update(camera)
    assert.notEqual(full.visible, plain.visible)
    return full.visible
  }
  const camera = () => new T.PerspectiveCamera(2 * T.MathUtils.radToDeg(Math.atan(0.5)), 1, 0.1, 100)
  picture.height = 1000
  // One metre fills the view from a metre away, so it spans 100 pixels at ten.
  const player = camera()
  assert.ok(seen(player, 9.9))
  assert.ok(seen(player, 10.5), 'a small sway does not switch back')
  assert.ok(!seen(player, 11))
  assert.ok(!seen(player, 10.5))
  const reflection = camera()
  assert.ok(!seen(reflection, 10.5), 'and has no say in another camera')
  // A shadow belongs to the version that the player sees.
  const solid = new T.Mesh(),
    simple = new T.Mesh()
  solid.castShadow = simple.castShadow = true
  const shady = new Detail([solid], [simple], () => 1, 100)
  picture.eye = player
  player.position.z = 5
  player.updateMatrixWorld()
  shady.update(player)
  reflection.position.z = 50
  reflection.updateMatrixWorld()
  shady.update(reflection)
  assert.ok(solid.visible && !simple.visible)
  picture.eye = undefined

  detail.scale.setScalar(2)
  detail.updateMatrixWorld()
  assert.ok(seen(player, 19))
})

test('Hair and feathers cover a skin evenly, and a worker can grow them without the renderer', async (t) => {
  assert.doesNotMatch(await readFile(new URL('../src/world/strands.ts', import.meta.url), 'utf8'), /from 'three'/)
  const [{ groom, groomed }] = await modules(t, '/src/world/groom.ts')
  const skin = new T.SphereGeometry(0.3, 24, 16)
  const corners = skin.getAttribute('position').count
  const paint = new Float32Array(corners * 4).fill(0.4)
  skin.setAttribute('color', new T.BufferAttribute(paint, 4))
  const looks = [{ fur: { hairs: 3000, seed: 7 } }, { feathers: { seed: 7 } }]
  const roots = []
  const shapes = groom(skin, looks, (shape, r) => roots.push(r))
  await groomed()
  for (const [i, shape] of shapes.entries()) {
    const { position, normal, color } = shape.attributes
    assert.ok(position.count > 1000)
    assert.equal(roots[i].length, position.count)
    assert.equal(normal.count, position.count)
    assert.equal(color.count, position.count)
    assert.ok(position.array.every(Number.isFinite))
    assert.ok(Math.max(...shape.index.array) < position.count)
    assert.ok(roots[i].every((corner) => corner < corners))
  }
  // Feathers keep their distance: no two shafts start closer than the gap.
  const { position } = shapes[1].attributes
  const length = 0.4 * 0.16,
    apart = 0.42 * length
  const at = Array.from({ length: position.count / 13 }, (_, i) =>
    new T.Vector3().fromBufferAttribute(position, i * 13 + 1),
  )
  for (let i = 0; i < at.length; i++)
    for (let j = 0; j < i; j++) assert.ok(at[i].distanceTo(at[j]) > apart * 0.9)
})
