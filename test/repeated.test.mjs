import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import * as T from 'three'

test('copies of a plant are pointed at, measured and sampled like a baked bed', async (t) => {
  const vite = await createServer({
    configFile: false,
    appType: 'custom',
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  t.after(() => vite.close())
  const { Craft, sequence, mat } = await vite.ssrLoadModule('/src/world/craft.ts')
  const { SurfaceField } = await vite.ssrLoadModule('/src/world/surface.ts')
  const shape = new T.IcosahedronGeometry(1)
  const plant = (repeats) => {
    const root = new T.Group()
    root.position.set(0.3, 0.1, -0.4)
    const bed = new Craft(root, 'Bed', [0.2, 0, 0], repeats),
      r = sequence(41)
    for (let i = 0; i < 400; i++) {
      const at = [r() * 6 - 3, r(), r() * 6 - 3]
      bed.part(shape, at, [0.1 + r() * 0.1, 0.2, 0.1], 0x55aa33, mat.leaf, [r(), r() * 6, r()])
      bed.rod(at, [at[0] + 0.2 * r(), at[1] + 0.6, at[2]], 0.03, 0x336622, mat.leaf, 0.015, 5)
    }
    bed.build()
    root.updateMatrixWorld(true)
    return root
  }
  const [baked, copied] = [plant(false), plant(true)]
  const vertices = (root) => {
    let n = 0
    root.traverse((o) => (n += o.geometry?.getAttribute('position').count ?? 0))
    return n
  }
  assert.ok(vertices(copied) * 100 < vertices(baked))

  const ray = new T.Raycaster(),
    r = sequence(7)
  let hits = 0
  for (let i = 0; i < 500; i++) {
    const from = new T.Vector3(r() * 8 - 4, 5, r() * 8 - 4)
    ray.set(from, new T.Vector3(r() * 4 - 2, 0, r() * 4 - 2).sub(from).normalize())
    const [a] = ray.intersectObject(baked),
      [b] = ray.intersectObject(copied)
    assert.equal(!a, !b)
    if (!a) continue
    hits++
    assert.ok(a.point.distanceTo(b.point) < 1e-4)
    assert.equal(b.object.parent.name, 'Bed')
  }
  assert.ok(hits > 100)

  const box = (o) => new T.Box3().setFromObject(o)
  assert.ok(box(baked).min.distanceTo(box(copied).min) < 1e-5)
  assert.ok(box(baked).max.distanceTo(box(copied).max) < 1e-5)

  const fields = [baked, copied].map((root) => {
    const field = new SurfaceField()
    const seen = new Set()
    root.traverse((o) => o.material && seen.add(o.material))
    field.bake(root, [...seen])
    return field
  })
  let worst = 0
  for (let x = -4; x < 4; x += 0.05)
    for (let z = -4; z < 4; z += 0.05)
      if (Math.abs(fields[0].sample(x, z) - fields[1].sample(x, z)) > 1e-4) worst++
  assert.ok(worst < 5, String(worst))
})
