import * as T from 'three'
import { action } from '../../world/craft'
import type { Visit } from '../../world/isles/stage'
import { book, open, page, poses, slant, slide, still, swing, type Extras } from './folding'

const { block, board, level } = book
// All printed card of the book is one mesh for each material. Every piece hangs
// on its own bone, so the whole harbour folds in a handful of draw calls.
export function bind(v: Visit, names: string[], pages: T.Object3D, kind = (name: string) => name) {
  type Batch = {
    material: T.Material
    at: number[]
    normal: number[]
    uv: number[]
    tint: number[]
    bone: number[]
    index: number[]
  }
  const batches = new Map<string, Batch>()
  const p = new T.Vector3(),
    turn = new T.Matrix3()
  const bones = names.map((name) => {
    const bone = new T.Bone()
    bone.name = 'Bone ' + name
    bone.matrixAutoUpdate = false
    pages.add(bone)
    return bone
  })
  names.forEach((name, i) => {
    const piece = v.parts.piece(kind(name))
    piece.removeFromParent()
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
          (b = { material: o.material, at: [], normal: [], uv: [], tint: [], bone: [], index: [] }),
        )
      const base = b.at.length / 3
      const { position, normal, uv, color } = g.attributes as Record<string, T.BufferAttribute>
      for (let k = 0; k < position!.count; k++) {
        b.at.push(...p.fromBufferAttribute(position!, k).applyMatrix4(place).toArray())
        b.normal.push(...p.fromBufferAttribute(normal!, k).applyMatrix3(turn).normalize().toArray())
        b.uv.push(uv ? uv.getX(k) : 0, uv ? uv.getY(k) : 0)
        for (let c = 0; c < 4; c++) b.tint.push(Math.round(255 * color!.getComponent(k, c)))
        b.bone.push(i, 0, 0, 0)
      }
      for (let k = 0; k < g.index!.count; k++) b.index.push(base + g.index!.getX(k))
    })
  })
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
    const full = new Uint8Array(b.bone.length)
    for (let k = 0; k < full.length; k += 4) full[k] = 255
    g.setAttribute('skinWeight', new T.BufferAttribute(full, 4, true))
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
  return { bones, meshes, skeleton }
}

export function binding(v: Visit) {
  const { root } = v.world,
    { piece } = v.parts
  const pages = new T.Group(),
    right = new T.Group()
  pages.name = 'Pages'
  right.name = 'Right page'
  right.matrixAutoUpdate = false
  pages.position.y = level + board + block
  pages.add(right)
  root.add(pages)
  const caseLeft = action(piece('CaseLeft'), 'cover', 'Cloth cover')
  caseLeft.position.set(-block, level + board, 0)
  const spine = action(piece('Spine'), 'cover', 'Cloth cover')
  spine.position.copy(caseLeft.position)
  const caseRight = action(piece('CaseRight', right), 'book', 'Close the book')
  action(piece('PageLeft', pages), 'left', 'Left page')
  action(piece('PageRight', right), 'right', 'Right page')
  const blocks = [piece('BlockLeft', pages), action(piece('BlockRight', right), 'book', 'Close the book')]
  for (const b of blocks) b.matrixAutoUpdate = false
  piece('Sewing', pages)
  piece('Ribbon', pages)
  const names = Object.keys(poses(open))
  const { bones } = bind(v, names, pages)
  let shown = NaN
  const last: Extras = { ...still }
  function fold(half: number, extra: Extras = still) {
    if (half === shown && (Object.keys(still) as (keyof Extras)[]).every((k) => extra[k] === last[k]))
      return false
    shown = half
    Object.assign(last, extra)
    pages.position.x = slide(half)
    right.matrix.copy(page(true, half))
    right.matrixWorldNeedsUpdate = true
    spine.rotation.z = swing(half) / 2
    const s = slant(half)
    caseRight.position.set(block * s, -block, 0)
    blocks.forEach((b, i) => {
      b.matrix.identity()
      b.matrix.elements[4] = i ? -s : s
      b.matrixWorldNeedsUpdate = true
    })
    const all = poses(half, extra)
    names.forEach((name, i) => {
      bones[i]!.matrix.copy(all[name]!)
      bones[i]!.matrixWorldNeedsUpdate = true
    })
    return true
  }
  fold(open)
  return { pages, right, fold, bones: new Map(names.map((name, i) => [name, bones[i]!])) }
}
