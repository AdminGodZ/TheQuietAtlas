import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import type { Builder } from '../game/types'
import { packed, textureBuffer } from './modelFiles'

// The build gzips the models, because few static hosts do. Some of them say so
// in a header, and then the browser has already unpacked the file.
async function download(url: string) {
  const file = await packed(url)
  const [first, second] = new Uint8Array(await file.slice(0, 2).arrayBuffer())
  if (first !== 0x1f || second !== 0x8b) return file.arrayBuffer()
  return new Response(file.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}

// An island holds on to some hundred megabytes of models and textures. Keep the
// ones used last ready to show again, and let the browser have the others back.
const capacity = 4
const shelf = new Set<() => void>()
export function keep(load: () => Promise<Builder>) {
  let loading: Promise<Builder> | undefined
  const forget = () => {
    loading = undefined
  }
  return () => {
    shelf.delete(forget)
    shelf.add(forget)
    const [oldest] = shelf
    if (shelf.size > capacity && oldest) {
      shelf.delete(oldest)
      oldest()
    }
    if (!loading) {
      const mine = load().catch((e) => {
        if (loading === mine) forget()
        throw e
      })
      loading = mine
    }
    return loading
  }
}

export async function loadModels(
  assetUrl: string,
  finishMaterial: (material: T.MeshStandardMaterial) => void,
) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  // External texture buffers are shared across levels. Let the loader keep
  // handling embedded images and compressed geometry through its normal path.
  const textures = new Map<number, Promise<ArrayBuffer>>()
  loader.register((parser) => ({
    name: 'AtlasTextureBuffers',
    // Three tolerates missing images. Fail the load here instead, so an
    // interrupted download can be retried without caching an untextured island.
    async beforeRoot() {
      const buffers: { uri?: string }[] = parser.json.buffers
      buffers.forEach(({ uri }, i) => {
        if (uri) textures.set(i, textureBuffer(new URL(uri, assetUrl).href))
      })
      await Promise.all(textures.values())
    },
    loadBufferView(index) {
      const view = parser.json.bufferViews[index]
      const data = textures.get(view.buffer)
      if (!data) return null
      // Match GLTFLoader's embedded buffer path, including image decode order.
      const start = view.byteOffset ?? 0
      return data.then((bytes) => bytes.slice(start, start + view.byteLength))
    },
  }))
  const source = (await loader.parseAsync(await download(assetUrl), '')).scene
  const maps = new Set<T.Texture>()
  const parts = new Map<string, T.Object3D>()
  source.traverse((node) => {
    if (node.name && !parts.has(node.name)) parts.set(node.name, node)
    if (!(node instanceof T.Mesh)) return
    node.castShadow = node.receiveShadow = true
    const m = node.material as T.MeshStandardMaterial
    finishMaterial(m)
    for (const t of [m.map, m.normalMap, m.roughnessMap, m.metalnessMap]) {
      if (t) {
        t.anisotropy = 4
        maps.add(t)
      }
    }
  })
  return (parent: T.Group) => {
    function piece(name: string, host: T.Object3D = parent) {
      const model = parts.get(name)
      if (!model) throw new Error('Missing Blender part: ' + name)
      const clone = model.clone(true)
      host.add(clone)
      return clone
    }
    return {
      piece,
      release() {
        maps.forEach((t) => t.dispose())
      },
    }
  }
}
export type Models = ReturnType<Awaited<ReturnType<typeof loadModels>>>
export function replace(root: T.Object3D, name: string, material: T.Material) {
  root.traverse((o) => {
    if (o instanceof T.Mesh && o.material.name === name) o.material = material
  })
}
