import * as T from 'three'
import { Detail } from './detail'
import { groom } from './groom'
import { skinOf } from './pelt'
import type { Cut } from './strands'

export type Weigh = (x: number, y: number, z: number) => [bone: number, share: number][]
type Skin = { skin: T.BufferGeometry; coats: T.BufferGeometry[]; material: T.Material }

// Below this height in pixels a part of an animal wears its plainer coat. It has
// a quarter of the hairs. They are broader, so they still cover the skin.
const afar = 110
export const sparse = (cut: Cut): Cut[] =>
  'fur' in cut
    ? [{ fur: { ...cut.fur, hairs: Math.ceil(cut.fur.hairs / 4), breadth: 1.9 } }]
    : []

// Move every hair with the corner of the skin that it grows from, so that none
// are stretched.
export function follow(coat: T.BufferGeometry, skin: T.BufferGeometry, roots: Uint32Array) {
  for (const name of ['skinIndex', 'skinWeight']) {
    const from = skin.getAttribute(name) as T.BufferAttribute
    const Numbers = from.array.constructor as new (length: number) => typeof from.array
    const to = new Numbers(roots.length * 4)
    for (let i = 0; i < roots.length; i++)
      for (let k = 0; k < 4; k++) to[i * 4 + k] = from.array[roots[i]! * 4 + k]!
    coat.setAttribute(name, new T.BufferAttribute(to, 4, from.normalized))
  }
}
// How far each corner of a coat is from the root of its hair, in fifths of a
// metre. A material can use it to let long hair stream in the wind.
export function slacken(coat: T.BufferGeometry) {
  const at = coat.getAttribute('position'),
    index = coat.getIndex()!
  const slack = new Uint8Array(at.count)
  const far = (a: number, b: number) =>
    Math.min(255, Math.hypot(at.getX(a) - at.getX(b), at.getY(a) - at.getY(b), at.getZ(a) - at.getZ(b)) * 1275)
  for (let i = 0; i < index.count; ) {
    const root = index.getX(i)
    // Long hairs have five corners and three faces, short ones a single face.
    const long = index.getX(i + 2) === root + 3
    for (let k = 2; k < (long ? 5 : 3); k++) slack[root + k] = far(root + k, root)
    i += long ? 9 : 3
  }
  coat.setAttribute('slack', new T.BufferAttribute(slack, 1, true))
}
// The size of the skin decides, which is known before the coat has grown.
export function distant(skin: T.BufferGeometry, full: T.Object3D, plain: T.Object3D) {
  skin.computeBoundingSphere()
  const sphere = skin.boundingSphere!.clone()
  return new Detail([full], [plain], () => sphere.radius * 2, afar, () => sphere)
}
export type Style = Cut & { material?: T.Material; loose?: boolean }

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
  function weigh(skin: T.BufferGeometry, by: Weigh) {
    const at = skin.getAttribute('position')
    const ids = new Uint8Array(at.count * 4),
      weights = new Float32Array(at.count * 4)
    for (let i = 0; i < at.count; i++)
      by(at.getX(i), at.getY(i), at.getZ(i)).forEach(([id, share], k) => {
        ids[i * 4 + k] = id
        weights[i * 4 + k] = share
      })
    skin.setAttribute('skinIndex', new T.BufferAttribute(ids, 4))
    skin.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
  }
  return {
    hair,
    lining,
    dress(part: T.Object3D, style: Style, bones?: T.Bone[], by?: Weigh) {
      const base = part.getObjectByName(part.name + 'Surface')!
      let source: T.Mesh | undefined
      base.traverse((n) => {
        if (n instanceof T.Mesh) source = n
      })
      part.updateWorldMatrix(true, true)
      let model = cut.get(part.name)
      if (!model) {
        const skin = skinOf(source!, part)
        if (by) weigh(skin, by)
        const coats = groom(skin, [style, ...sparse(style)], (coat, roots) => {
          if (by) follow(coat, skin, roots)
          if (style.loose) slacken(coat)
        })
        cut.set(part.name, (model = { skin, coats, material: style.material ?? hair }))
      }
      const { skin, coats, material } = model
      base.removeFromParent()
      const skeleton = bones && new T.Skeleton(bones)
      const sew = (shape: T.BufferGeometry, cloth: T.Material) => {
        const mesh = skeleton ? new T.SkinnedMesh(shape, cloth) : new T.Mesh(shape, cloth)
        part.add(mesh)
        mesh.updateWorldMatrix(true, false)
        if (skeleton && mesh instanceof T.SkinnedMesh) mesh.bind(skeleton, mesh.matrixWorld)
        mesh.receiveShadow = true
        return mesh
      }
      const body = sew(skin, under)
      body.castShadow = true
      Object.assign(body.userData, source!.userData)
      const [full, plain] = coats.map((shape) => sew(shape, material))
      full!.raycast = () => {}
      if (plain) {
        plain.raycast = () => {}
        part.add(distant(skin, full!, plain))
      }
      return skeleton
    },
  }
}
export type Tailor = ReturnType<typeof tailor>
