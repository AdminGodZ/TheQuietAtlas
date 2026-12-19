import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { indexPicking } from '../src/world/picking.ts'

// Compare all intersections, including the far side of translucent meshes.
// Re-use one index with different parent transforms and clipping distances.
test('Indexed picking agrees with Three.js before and after motion', () => {
  const parent = new T.Group()
  const object = new T.Mesh(
    new T.TorusKnotGeometry(0.86, 0.286, 121, 17),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
  )
  parent.add(object)
  const geometry = object.geometry
  const range = { ...geometry.drawRange }
  const stock = object.raycast
  indexPicking(parent)
  const indexed = object.raycast
  assert.notEqual(indexed, stock)
  const ray = new T.Raycaster()
  let count = 0,
    misses = 0
  for (const [a, b, c] of [
    [0, 0, 0],
    [0.93, 1.61, 0.24],
    [-0.51, 0.3, 1.874],
  ]) {
    parent.rotation.set(a, b, c)
    object.scale.set(a < 0 ? -0.58 : 1.39, 0.77, 1.16)
    object.position.set(0.215, -0.135, 0.042)
    object.rotation.y = 2 * a
    parent.updateMatrixWorld(true)
    for (let i = 0; i < 320; i++) {
      const x = ((i % 20) - 9.5) / 5,
        y = (Math.floor(i / 20) - 8) / 5
      ray.set(new T.Vector3(0.26, -0.07, 5.61), new T.Vector3(x - 0.26, y + 0.07, -5.61).normalize())
      ray.near = i % 5 === 0 ? 5.6 : 0.1
      ray.far = i % 7 === 0 ? 5.73 : 10
      object.raycast = stock
      const expected = ray.intersectObject(object)
      object.raycast = indexed
      const actual = ray.intersectObject(object)
      assert.equal(actual.length, expected.length)
      if (!actual.length) misses++
      for (const [j, hit] of actual.entries()) {
        count++
        assert.equal(hit.object, object)
        assert.equal(hit.faceIndex, expected[j].faceIndex)
        assert.ok(hit.point.distanceTo(expected[j].point) < 1e-8)
        assert.ok(hit.uv.distanceTo(expected[j].uv) < 1e-8)
        assert.equal(hit.distance, expected[j].distance)
      }
    }
  }
  assert.ok(count > 200 && misses > 200)
  assert.deepEqual(object.geometry.drawRange, range)
  assert.equal(object.geometry, geometry)
})

test('Custom raycasters and partial draw ranges retain their original behavior', () => {
  const group = new T.Group()
  const a = new T.Mesh(new T.SphereGeometry(2, 72, 44))
  const b = a.clone()
  b.geometry = b.geometry.clone()
  b.geometry.setDrawRange(0, 60)
  a.raycast = () => {}
  group.add(a, b)
  const custom = a.raycast
  indexPicking(group)
  assert.equal(a.raycast, custom)
  assert.equal(b.raycast, T.Mesh.prototype.raycast)
})
