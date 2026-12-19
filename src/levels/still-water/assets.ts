import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { finishMaterial } from './finishes'
import assetUrl from '../../assets/still-water/boathouse.glb?url'

export async function fetchModels() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const source = (await loader.loadAsync(assetUrl)).scene
  const maps = new Set<T.Texture>()
  source.traverse((node) => {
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
      const model = source.getObjectByName(name)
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
export type Models = ReturnType<Awaited<ReturnType<typeof fetchModels>>>
export function replace(root: T.Object3D, name: string, material: T.Material) {
  root.traverse((o) => {
    if (o instanceof T.Mesh && o.material.name === name) o.material = material
  })
}
