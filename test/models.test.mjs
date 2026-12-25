import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { basename, dirname } from 'node:path'
import { gunzipSync } from 'node:zlib'

function glb(bytes) {
  assert.equal(bytes.readUInt32LE(8), bytes.length)
  const end = 20 + bytes.readUInt32LE(12)
  const json = JSON.parse(bytes.toString('utf8', 20, end))
  return { json, body: bytes.subarray(end + 8) }
}

// Compare the actual meshopt streams and WebPs, without decoding or rendering.
test('Every island ships the original model data, sharing only identical textures', async () => {
  const source = new URL('../src/assets/', import.meta.url)
  const output = new URL('../dist/assets/', import.meta.url)
  const built = (await readdir(output)).filter((name) => name.endsWith('.glb'))
  const models = (await readdir(source, { recursive: true })).filter((name) => name.endsWith('.glb'))
  assert.equal(built.length, models.length)
  const locations = new Map()
  const shared = new Map()
  for (const name of models) {
    const file = built.find((f) => f.startsWith(basename(name, '.glb') + '-'))
    assert.ok(file, name)
    const original = glb(await readFile(new URL(name, source)))
    const packed = glb(gunzipSync(await readFile(new URL(file, output))))
    const { buffers, bufferViews, ...scene } = packed.json
    const { buffers: old, bufferViews: views, ...expected } = original.json
    assert.deepEqual(scene, expected, name)
    assert.equal(bufferViews.length, views.length)
    assert.deepEqual(buffers.slice(1, old.length), old.slice(1))
    assert.equal(buffers[0].byteLength, packed.body.length)
    const used = new Map()
    for (const { uri, byteLength } of buffers) {
      if (!uri) continue
      assert.match(uri, /^textures-[a-f0-9]+\.bin$/)
      if (!shared.has(uri)) shared.set(uri, await readFile(new URL(uri, output)))
      assert.equal(shared.get(uri).length, byteLength)
      used.set(uri, 0)
    }
    for (const [i, view] of bufferViews.entries()) {
      const range = view.extensions?.EXT_meshopt_compression ?? view
      const from = views[i].extensions?.EXT_meshopt_compression ?? views[i]
      const { uri } = buffers[range.buffer]
      const start = range.byteOffset ?? 0
      const begin = from.byteOffset ?? 0
      const bytes = (uri ? shared.get(uri) : packed.body).subarray(start, start + range.byteLength)
      assert.equal(start % 4, 0)
      assert.ok(bytes.equals(original.body.subarray(begin, begin + from.byteLength)), name + ' view ' + i)
      const image = scene.images?.some((image) => image.bufferView === i)
      if (uri) assert.ok(image)
      if (image) {
        const key = createHash('sha256').update(bytes).digest('hex')
        const location = [uri ?? file, start]
        if (locations.has(key)) assert.deepEqual(location, locations.get(key))
        locations.set(key, location)
        if (uri) used.set(uri, used.get(uri) + Math.ceil(bytes.length / 4) * 4)
      }
      // Only the physical storage location may have changed.
      range.buffer = from.buffer
      if (from.byteOffset === undefined) delete range.byteOffset
      else range.byteOffset = from.byteOffset
      assert.deepEqual(view, views[i])
    }
    for (const [uri, size] of used) assert.equal(size, shared.get(uri).length, 'unused textures in ' + uri)
  }
  assert.ok(shared.size > 0)
})

test('The physics engine ships compressed, and unpacks to the original module', async () => {
  const output = new URL('../dist/assets/', import.meta.url)
  const [name, ...others] = (await readdir(output)).filter((file) => file.endsWith('.wasm'))
  assert.equal(others.length, 0)
  const engine = new URL('../node_modules/@dimforge/rapier3d/rapier_wasm3d_bg.wasm', import.meta.url)
  assert.ok(gunzipSync(await readFile(new URL(name, output))).equals(await readFile(engine)))
})

test('Only surfaces that were checked from every side hide their back faces', async () => {
  const solids = JSON.parse(await readFile(new URL('../art/common/solids.json', import.meta.url), 'utf8'))
  const source = new URL('../src/assets/', import.meta.url)
  const models = (await readdir(source, { recursive: true })).filter((name) => name.endsWith('.glb'))
  assert.equal(models.length, Object.keys(solids).length)
  for (const name of models) {
    const { json } = glb(await readFile(new URL(name, source)))
    const closed = solids[dirname(name)]
    for (const material of json.materials)
      assert.equal(!material.doubleSided, closed.includes(material.name), name + ' ' + material.name)
    for (const listed of closed)
      assert.ok(json.materials.some((m) => m.name === listed), `${listed} is no longer in ${name}`)
  }
})
