// Source models are self-contained GLBs. At build time pack identical WebPs
// into external glTF buffers shared by exactly the same set of islands.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'
import { normalizePath, type Plugin } from 'vite'

const squeeze = promisify(gzip)
const digest = (b: Buffer) => createHash('sha256').update(b).digest('hex')
type Range = { buffer: number; byteOffset?: number; byteLength: number }
type Layout = {
  buffers: { byteLength: number; uri?: string }[]
  bufferViews: (Range & { extensions?: { EXT_meshopt_compression?: Range } })[]
  images?: { bufferView: number }[]
}
type Image = { data: Buffer; models: Set<string>; views: Range[] }
type Shared = { uri: string; byteOffset: number; byteLength: number }
const align = (length: number) => Math.ceil(length / 4) * 4

function readModel(path: string, images: Map<string, Image>) {
  const file = readFileSync(path)
  if (file.toString('ascii', 0, 4) !== 'glTF' || file.readUInt32LE(4) !== 2)
    throw new Error('Expected a GLB 2.0 model in ' + path)
  const end = 20 + file.readUInt32LE(12)
  const json: Layout = JSON.parse(file.toString('utf8', 20, end))
  const body = file.subarray(end + 8)
  for (const { bufferView } of json.images ?? []) {
    const view = json.bufferViews[bufferView]!
    const { buffer, byteOffset = 0, byteLength } = view
    if (buffer !== 0) throw new Error('Expected embedded texture in ' + path)
    const data = body.subarray(byteOffset, byteOffset + byteLength)
    const id = digest(data)
    let image = images.get(id)
    if (!image) {
      image = { data, models: new Set(), views: [] }
      images.set(id, image)
    }
    image.models.add(path)
    image.views.push(view)
  }
  return { json, body }
}

function pack({ json, body }: ReturnType<typeof readModel>, shared: Map<Range, Shared>) {
  // Move only image ranges. All offsets in the virtual (unpacked) meshopt
  // buffer remain unchanged, including those in the appended animal models.
  const ranges = json.bufferViews.flatMap((view) => {
    const range = view.extensions?.EXT_meshopt_compression ?? view
    return range.buffer === 0 ? [range] : []
  })
  let length = 0
  const pieces: Buffer[] = []
  const buffers = new Map<string, number>()
  for (const range of ranges) {
    const texture = shared.get(range)
    if (texture) {
      if (!buffers.has(texture.uri))
        buffers.set(texture.uri, json.buffers.push({ uri: texture.uri, byteLength: texture.byteLength }) - 1)
      range.buffer = buffers.get(texture.uri)!
      range.byteOffset = texture.byteOffset
    } else {
      const start = range.byteOffset ?? 0
      const data = body.subarray(start, start + range.byteLength)
      range.byteOffset = length
      pieces.push(data, Buffer.alloc(align(data.length) - data.length))
      length += align(data.length)
    }
  }
  json.buffers[0]!.byteLength = length
  const text = Buffer.from(JSON.stringify(json))
  const padded = align(text.length)
  const header = Buffer.alloc(20 + padded + 8, 0x20)
  header.write('glTF')
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(header.length + length, 8)
  header.writeUInt32LE(padded, 12)
  header.write('JSON', 16)
  text.copy(header, 20)
  header.writeUInt32LE(length, 20 + padded)
  header.write('BIN\0', 24 + padded)
  return { data: Buffer.concat([header, ...pieces]), buffers: [...buffers.keys()] }
}

export function compactModels(): Plugin {
  const models = new Map<string, ReturnType<typeof readModel>>()
  const shared = new Map<Range, Shared>()
  return {
    name: 'compact-models',
    apply: 'build',
    enforce: 'pre',
    buildStart() {
      models.clear()
      shared.clear()
      const images = new Map<string, Image>()
      const dir = join(process.cwd(), 'src/assets')
      for (const file of readdirSync(dir, { recursive: true, encoding: 'utf8' }).sort()) {
        if (!file.endsWith('.glb')) continue
        const path = normalizePath(join(dir, file))
        this.addWatchFile(path)
        models.set(path, readModel(path, images))
      }
      const groups = new Map<string, Image[]>()
      for (const image of images.values()) {
        if (image.models.size < 2) continue
        const key = JSON.stringify([...image.models])
        if (!groups.has(key)) groups.set(key, [])
        groups.get(key)!.push(image)
      }
      for (const group of groups.values()) {
        const source = Buffer.alloc(group.reduce((size, { data }) => size + align(data.length), 0))
        let offset = 0
        for (const { data } of group) {
          data.copy(source, offset)
          offset += align(data.length)
        }
        const uri = 'textures-' + digest(source).slice(0, 16) + '.bin'
        this.emitFile({ type: 'asset', fileName: 'assets/' + uri, source })
        let byteOffset = 0
        for (const { data, views } of group) {
          const texture = { uri, byteOffset, byteLength: source.length }
          for (const view of views) shared.set(view, texture)
          byteOffset += align(data.length)
        }
      }
    },
    async load(id) {
      if (!id.endsWith('.glb?url')) return
      const path = id.slice(0, -4)
      const model = models.get(path)
      if (!model) return
      models.delete(path)
      const { data, buffers } = pack(model, shared)
      const source = await squeeze(data, { level: 9 })
      const ref = this.emitFile({ type: 'asset', name: basename(path), source })
      return `export const buffers = ${JSON.stringify(buffers)}; export default import.meta.ROLLUP_FILE_URL_${ref}`
    },
  }
}
