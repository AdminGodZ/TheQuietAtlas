import * as T from 'three'
import { action } from '../../world/craft'
import type { Visit } from '../../world/isles/stage'

// All printed card of the book becomes one mesh for each material. Every piece
// hangs on a bone, so the whole harbour folds in a handful of draw calls.
export type Weights = [bone: number, next: number, share: number]
type Item = { piece: T.Object3D; weigh: (x: number) => Weights }
type Batch = Record<'at' | 'normal' | 'uv' | 'tint' | 'bone' | 'weight' | 'index', number[]> & {
  material: T.Material
}
export function bake(v: Visit, items: Item[], bones: T.Bone[]) {
  const batches = new Map<string, Batch>()
  const p = new T.Vector3(),
    turn = new T.Matrix3()
  for (const { piece, weigh } of items) {
    piece.updateMatrixWorld(true)
    const home = piece.matrixWorld.clone().invert()
    piece.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const g = o.geometry as T.BufferGeometry
      const place = home.clone().multiply(o.matrixWorld)
      turn.getNormalMatrix(place)
      let b = batches.get(o.material.name)
      if (!b)
        batches.set(
          o.material.name,
          (b = {
            material: o.material,
            at: [],
            normal: [],
            uv: [],
            tint: [],
            bone: [],
            weight: [],
            index: [],
          }),
        )
      const base = b.at.length / 3
      const { position, normal, uv, color } = g.attributes as Record<string, T.BufferAttribute>
      for (let k = 0; k < position!.count; k++) {
        p.fromBufferAttribute(position!, k).applyMatrix4(place)
        const [one, two, share] = weigh(p.x)
        b.at.push(p.x, p.y, p.z)
        b.normal.push(...p.fromBufferAttribute(normal!, k).applyMatrix3(turn).normalize().toArray())
        b.uv.push(uv ? uv.getX(k) : 0, uv ? uv.getY(k) : 0)
        for (let c = 0; c < 4; c++) b.tint.push(color ? Math.round(255 * color.getComponent(k, c)) : 255)
        const part = Math.round(255 * share)
        b.bone.push(one, two, 0, 0)
        b.weight.push(255 - part, part, 0, 0)
      }
      for (let k = 0; k < g.index!.count; k++) b.index.push(base + g.index!.getX(k))
    })
  }
  const skeleton = new T.Skeleton(
    bones,
    bones.map(() => new T.Matrix4()),
  )
  const meshes = [...batches].map(([name, b]) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(b.at, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(b.normal, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2))
    g.setAttribute('color', new T.BufferAttribute(new Uint8Array(b.tint), 4, true))
    g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(b.bone), 4))
    g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(b.weight), 4, true))
    g.setIndex(b.index)
    const mesh = new T.SkinnedMesh(g, b.material)
    mesh.name = 'Card ' + name
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    mesh.raycast = () => {}
    mesh.bind(skeleton, new T.Matrix4())
    v.world.root.add(mesh)
    return mesh
  })
  return { meshes, skeleton }
}
export function bone(name: string, parent?: T.Object3D) {
  const b = new T.Bone()
  b.name = 'Bone ' + name
  b.matrixAutoUpdate = false
  parent?.add(b)
  return b
}
// The original piece stays in its place, unseen, so a finger finds exactly what
// the eye sees.
const unseen = new T.MeshBasicMaterial({ visible: false })
export function feel(piece: T.Object3D, host: T.Object3D, id: string, label: string) {
  piece.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    o.material = unseen
    o.castShadow = o.receiveShadow = false
  })
  host.add(action(piece, id, label))
}
export type Touch = (name: string) => [id: string, label: string] | undefined
// Rigid pieces, each on a bone of its own.
export function bind(
  v: Visit,
  names: string[],
  parent: T.Object3D,
  { kind = (name) => name, touch }: { kind?: (name: string) => string; touch?: Touch } = {},
) {
  const bones = names.map((name) => bone(name, parent))
  const pieces = names.map((name) => {
    const piece = v.parts.piece(kind(name))
    piece.removeFromParent()
    return piece
  })
  const made = bake(
    v,
    pieces.map((piece, i) => ({ piece, weigh: () => [i, 0, 0] as Weights })),
    bones,
  )
  names.forEach((name, i) => {
    const key = touch?.(name)
    if (key) feel(pieces[i]!, bones[i]!, ...key)
  })
  return { bones, ...made }
}
