import { readFile } from 'node:fs/promises'
import { MeshStandardMaterial } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

// Decode the shipping GLB in Node for the geometric tests and the optional
// studio assembly. Image decoding requires a browser and does not affect
// vertex positions, normals, material names or the mechanical pivots.
export async function geometry(file = 'still-water/boathouse.glb') {
  const bytes = await readFile(new URL('../../src/assets/' + file, import.meta.url))
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  loader.register((parser) => ({
    name: 'geometry-only',
    loadMaterial: (i) => {
      const material = new MeshStandardMaterial({ vertexColors: true })
      material.name = parser.json.materials[i].name
      return Promise.resolve(material)
    },
  }))
  const { scene } = await loader.parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    '',
  )
  scene.updateMatrixWorld(true)
  return scene
}
