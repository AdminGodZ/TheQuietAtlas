import * as T from 'three'
import { skinOf } from './pelt'

export type Weigh = (x: number, y: number, z: number) => [bone: number, share: number][]
type Grown = { coat: T.BufferGeometry; roots: Uint32Array; material?: T.Material }
type Skin = { skin: T.BufferGeometry; coat: T.BufferGeometry; material: T.Material }

// Dresses the combed skins of a level in fur or feathers. Animals of one kind
// share a coat, because each part is only grown once.
export function tailor() {
  const cut = new Map<string, Skin>()
  const hair = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 1,
  })
  // The skin only shows between the hairs, where little light arrives.
  const under = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    color: 0xb8b8b8,
  })
  const lining = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 1,
  })
  function weigh(shape: T.BufferGeometry, skin: T.BufferGeometry, by: Weigh, roots?: Uint32Array) {
    const at = skin.getAttribute('position')
    const count = shape.getAttribute('position').count
    const ids = new Uint8Array(count * 4),
      weights = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) {
      const j = roots?.[i] ?? i
      by(at.getX(j), at.getY(j), at.getZ(j)).forEach(([id, share], k) => {
        ids[i * 4 + k] = id
        weights[i * 4 + k] = share
      })
    }
    shape.setAttribute('skinIndex', new T.BufferAttribute(ids, 4))
    shape.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
  }
  return {
    hair,
    lining,
    dress(part: T.Object3D, make: (skin: T.BufferGeometry) => Grown, bones?: T.Bone[], by?: Weigh) {
      const base = part.getObjectByName(part.name + 'Surface')!
      let source: T.Mesh | undefined
      base.traverse((n) => {
        if (n instanceof T.Mesh) source = n
      })
      part.updateWorldMatrix(true, true)
      let model = cut.get(part.name)
      if (!model) {
        const skin = skinOf(source!, part)
        const { coat, roots, material = hair } = make(skin)
        if (by) {
          weigh(coat, skin, by, roots)
          weigh(skin, skin, by)
        }
        cut.set(part.name, (model = { skin, coat, material }))
      }
      base.removeFromParent()
      const skeleton = bones && new T.Skeleton(bones)
      const [body, fur] = [[model.skin, under] as const, [model.coat, model.material] as const].map(
        ([shape, material]) => {
          const mesh = skeleton ? new T.SkinnedMesh(shape, material) : new T.Mesh(shape, material)
          part.add(mesh)
          mesh.updateWorldMatrix(true, false)
          if (skeleton && mesh instanceof T.SkinnedMesh) mesh.bind(skeleton, mesh.matrixWorld)
          mesh.receiveShadow = true
          return mesh
        },
      )
      body!.castShadow = true
      Object.assign(body!.userData, source!.userData)
      fur!.raycast = () => {}
      return skeleton
    },
  }
}
export type Tailor = ReturnType<typeof tailor>
