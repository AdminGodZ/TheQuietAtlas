// Make the packed model leaner. Every surface loses the corners nobody can see,
// and gets one or two plainer versions that share its corners. A plainer version
// only costs a list of triangles, which is what the copies of the island in the
// model are drawn with.
//   node art/modelmakers-isle/lean.mjs <model.glb>
import { readFile, writeFile } from 'node:fs/promises'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready])

// How far a surface may stray, in metres: the full version, the middle one and
// the far one. Things on the table become giants, so they have to stay exact.
const slack = {
  Island: [0.005, 0.05, 0.11],
  Maker: [0.0016, 0.03, 0.1],
  Clouds: [0.02, 0.08, 0.2],
  other: [0.0011, 0.009, 0.05],
}
// Roof tiles lie on top of each other like cards. If they strayed any farther,
// the lower ones would come through as dark holes.
const tiles = [0.005, 0.014, 0.04]
// These are plain already.
const alone = new Set(['Coarse', 'Crumb', 'Link'])
const suffix = ['', 'Mid', 'Far']

const file = process.argv[2]
const bytes = await readFile(file)
const long = bytes.readUInt32LE(12)
const json = JSON.parse(bytes.subarray(20, 20 + long))
const blob = bytes.subarray(28 + long)

const views = json.bufferViews.map((view) => {
  const c = view.extensions?.EXT_meshopt_compression
  if (!c) return blob.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength)
  const out = new Uint8Array(c.count * c.byteStride)
  const from = blob.subarray(c.byteOffset ?? 0, (c.byteOffset ?? 0) + c.byteLength)
  MeshoptDecoder.decodeGltfBuffer(out, c.count, c.byteStride, from, c.mode, c.filter)
  return out
})
const kinds = {
  5120: [Int8Array, 127],
  5121: [Uint8Array, 255],
  5122: [Int16Array, 32767],
  5123: [Uint16Array, 65535],
  5125: [Uint32Array, 1],
  5126: [Float32Array, 1],
}
const wide = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }

/** One attribute: its raw bytes, corner by corner, and a way to read it as numbers. */
function read(index) {
  const a = json.accessors[index],
    view = json.bufferViews[a.bufferView]
  const [Kind, one] = kinds[a.componentType]
  const n = wide[a.type]
  const stride = view.byteStride ?? Kind.BYTES_PER_ELEMENT * n
  const start = a.byteOffset ?? 0
  const raw = views[a.bufferView].slice(start, start + stride * a.count)
  const list = new Kind(raw.buffer, 0, raw.byteLength / Kind.BYTES_PER_ELEMENT)
  const step = stride / Kind.BYTES_PER_ELEMENT
  const numbers = new Float32Array(a.count * n)
  for (let i = 0; i < a.count; i++)
    for (let k = 0; k < n; k++) numbers[i * n + k] = list[i * step + k] / (a.normalized ? one : 1)
  return { a, n, stride, raw, list, step, numbers, filter: view.extensions?.EXT_meshopt_compression?.filter }
}

// The new streams, one for every kind of data, as the packer had them.
const streams = new Map()
const accessors = []
function add(key, data, count, stride, accessor, view) {
  let s = streams.get(key)
  if (!s) streams.set(key, (s = { parts: [], count: 0, stride, view, id: streams.size }))
  accessors.push({ ...accessor, bufferView: s.id, byteOffset: s.count * stride, count })
  s.parts.push(data)
  s.count += count
  return accessors.length - 1
}
const triangles = (index, corners) => {
  const small = corners <= 65535
  const data = small ? Uint16Array.from(index) : Uint32Array.from(index)
  return add(
    small ? 'index 2' : 'index 4',
    new Uint8Array(data.buffer),
    index.length,
    small ? 2 : 4,
    { componentType: small ? 5123 : 5125, type: 'SCALAR' },
    { mode: 'TRIANGLES', target: 34963 },
  )
}

const parent = {}
json.nodes.forEach((node, i) => node.children?.forEach((c) => (parent[c] = i)))
const rootOf = (i) => {
  let top = i
  while (parent[top] !== undefined) top = parent[top]
  return json.nodes[top].name
}
const sizeOf = (i) => {
  let k = 1
  for (let at = i; at !== undefined; at = parent[at]) k *= json.nodes[at].scale?.[0] ?? 1
  return k
}

// Leaves are cards with a picture of a twig. A card has four corners or none, so
// plainer trees have fewer of them.
function thinned(index, share) {
  const out = []
  const cards = index.length / 6
  for (let i = 0; i < cards; i++)
    if (Math.floor((i + 1) * share) > Math.floor(i * share)) out.push(...index.slice(i * 6, i * 6 + 6))
  return Uint32Array.from(out)
}

let before = 0
const after = [0, 0, 0]
function lean(primitive, scale, [fine, ...plain], leaves, whole) {
  const parts = Object.entries(primitive.attributes).map(([name, i]) => [name, read(i)])
  const get = (name) => parts.find(([key]) => key === name)?.[1]
  const place = get('POSITION'),
    normal = get('NORMAL'),
    paint = get('COLOR_0')
  const corners = place.a.count
  const index = Uint32Array.from(read(primitive.indices).numbers)
  before += index.length / 3
  const at = place.numbers.map((x) => x * scale)
  const size = paint ? 6 : 3
  const look = new Float32Array(corners * size)
  for (let i = 0; i < corners; i++)
    for (let k = 0; k < 3; k++) {
      look[i * size + k] = normal.numbers[i * normal.n + k]
      if (paint) look[i * size + 3 + k] = paint.numbers[i * paint.n + k]
    }
  // How far shading and paint may stray counts as much as the place of a corner.
  const cut = (error, bend, tint, flags) => {
    const weights = [bend, bend, bend, tint, tint, tint].slice(0, size).map((x) => error / x)
    const rules = ['ErrorAbsolute', ...flags]
    return MeshoptSimplifier.simplifyWithAttributes(
      index,
      at,
      3,
      look,
      size,
      weights,
      null,
      0,
      error,
      rules,
    )[0]
  }
  const full = leaves ? index : cut(fine, 0.14, 0.05, [])
  const lists = [full]
  plain.forEach((error, i) => {
    const list = leaves
      ? thinned(index, [0.55, 0.3][i])
      : cut(error, [0.6, 1.2][i], [0.2, 0.4][i], whole ? ['Permissive'] : ['Prune', 'Permissive'])
    // Something too small to be seen keeps one triangle without any surface.
    lists.push(list.length ? list : Uint32Array.of(full[0], full[0], full[0]))
  })
  const all = new Uint32Array(lists.reduce((n, l) => n + l.length, 0))
  // Corners come in the order in which the full version needs them.
  let end = 0
  for (const l of lists) {
    all.set(l, end)
    end += l.length
  }
  const [order, count] = MeshoptEncoder.reorderMesh(all.slice(0, full.length), true, true)
  // The list ends with the last corner in use, and there may be more behind it.
  const remap = new Uint32Array(corners).fill(0xffffffff)
  remap.set(order.subarray(0, corners))
  let next = count
  for (const i of all) if (remap[i] === 0xffffffff) remap[i] = next++
  const attributes = {}
  for (const [name, { a, n, stride, raw, numbers, filter }] of parts) {
    let data = new Uint8Array(next * stride)
    const values = filter ? new Float32Array(next * 4) : undefined
    for (let i = 0; i < corners; i++) {
      const to = remap[i]
      if (to === 0xffffffff) continue
      data.set(raw.subarray(i * stride, (i + 1) * stride), to * stride)
      if (values) for (let k = 0; k < 4; k++) values[to * 4 + k] = k < n ? numbers[i * n + k] : 1
    }
    if (values) data = MeshoptEncoder.encodeFilterOct(values, next, stride, stride === 4 ? 8 : 12)
    const { componentType, type, normalized } = a
    const accessor = { componentType, type, ...(normalized && { normalized }) }
    if (name === 'POSITION') {
      const [low, high] = [Math.min, Math.max].map((pick) =>
        [0, 1, 2].map((k) => {
          let best = 0
          const all = new kinds[componentType][0](data.buffer)
          for (let i = 0; i < next; i++) {
            const x = all[(i * stride) / kinds[componentType][0].BYTES_PER_ELEMENT + k]
            best = i ? pick(best, x) : x
          }
          return best
        }),
      )
      Object.assign(accessor, { min: low, max: high })
    }
    attributes[name] = add(
      [filter ?? 'plain', stride, name === 'POSITION'].join(' '),
      data,
      next,
      stride,
      accessor,
      {
        mode: 'ATTRIBUTES',
        filter,
        target: 34962,
      },
    )
  }
  return lists.map((list, i) => {
    after[i] += list.length / 3
    return {
      ...primitive,
      attributes,
      indices: triangles(
        list.map((v) => remap[v]),
        next,
      ),
    }
  })
}

const meshes = []
const twin = new Map()
json.nodes.forEach((node, i) => {
  if (node.mesh === undefined) return
  const root = rootOf(i)
  const limits = alone.has(root) ? [0] : (slack[root] ?? slack.other)
  const source = json.meshes[node.mesh]
  const versions = source.primitives.map((p) => {
    const surface = json.materials[p.material]?.name
    const roof = surface === 'Tile' && root === 'Island'
    return lean(p, sizeOf(i), roof ? tiles : limits, surface === 'Foliage', roof)
  })
  const ids = limits.map((_, k) => {
    meshes.push({ ...source, primitives: versions.map((v) => v[k]) })
    return meshes.length - 1
  })
  twin.set(i, ids)
})
// A plainer version of a model is a second tree with the same joints.
const nodes = json.nodes.map((node) => ({ ...node }))
function copy(i, k) {
  const { children, mesh, name, ...rest } = json.nodes[i]
  const node = { ...rest, ...(name && { name: name + suffix[k] }) }
  nodes.push(node)
  const id = nodes.length - 1
  if (mesh !== undefined) node.mesh = twin.get(i)[k]
  if (children) node.children = children.map((c) => copy(c, k))
  return id
}
const tops = json.scenes[0].nodes
for (const i of [...tops]) {
  const { name } = json.nodes[i]
  if (alone.has(name)) continue
  const limits = slack[name] ?? slack.other
  for (const k of [1, 2]) {
    const id = copy(i, k)
    nodes[id].extras = { error: limits[k] }
    tops.push(id)
  }
}
json.nodes.forEach((node, i) => {
  if (twin.has(i)) nodes[i].mesh = twin.get(i)[0]
})

const chunks = []
let length = 0
const store = (data) => {
  const at = length
  chunks.push(data)
  length += data.length
  const rest = -length & 3
  if (rest) chunks.push(new Uint8Array(rest))
  length += rest
  return at
}
const bufferViews = []
let loose = 0
for (const { parts, count, stride, view } of streams.values()) {
  const whole = new Uint8Array(count * stride)
  let end = 0
  for (const p of parts) {
    whole.set(p, end)
    end += p.length
  }
  const packed = MeshoptEncoder.encodeGltfBuffer(whole, count, stride, view.mode)
  bufferViews.push({
    buffer: 1,
    byteOffset: loose,
    byteLength: whole.length,
    ...(view.mode === 'ATTRIBUTES' && { byteStride: stride }),
    target: view.target,
    extensions: {
      EXT_meshopt_compression: {
        buffer: 0,
        byteOffset: store(packed),
        byteLength: packed.length,
        byteStride: stride,
        mode: view.mode,
        count,
        ...(view.filter && { filter: view.filter }),
      },
    },
  })
  loose += whole.length
}
const images = json.images?.map((image) => {
  if (image.bufferView === undefined) return image
  const data = views[image.bufferView]
  bufferViews.push({ buffer: 0, byteOffset: store(data), byteLength: data.length })
  return { ...image, bufferView: bufferViews.length - 1 }
})
Object.assign(json, { nodes, meshes, accessors, bufferViews, ...(images && { images }) })
json.buffers[0].byteLength = length
json.buffers[1].byteLength = loose
let text = Buffer.from(JSON.stringify(json))
text = Buffer.concat([text, Buffer.alloc(-text.length & 3, ' ')])
const head = Buffer.alloc(20)
head.write('glTF', 0)
head.writeUInt32LE(2, 4)
head.writeUInt32LE(28 + text.length + length, 8)
head.writeUInt32LE(text.length, 12)
head.write('JSON', 16)
const mark = Buffer.alloc(8)
mark.writeUInt32LE(length, 0)
mark.write('BIN\0', 4)
await writeFile(file, Buffer.concat([head, text, mark, ...chunks]))
console.log(
  `lean: ${bytes.length} to ${28 + text.length + length} bytes, ${before} to ${after.join(' / ')} triangles`,
)
