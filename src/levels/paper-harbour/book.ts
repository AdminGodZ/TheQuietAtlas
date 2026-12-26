import * as T from 'three'
import { action } from '../../world/craft'
import type { Visit } from '../../world/isles/stage'
import { bake, bind, bone, feel, type Touch, type Weights } from './stitch'
import { book, flexed, open, page, poses, slant, slide, still, swing, type Extras } from './folding'

const { block, board, level, wide, lip } = book
// The right page, its block and its cover bend as one. Bones follow them from
// the fold to the outer edge.
const nodes = 11,
  step = (wide + lip) / (nodes - 1)
const along =
  (first: number) =>
  (x: number): Weights => {
    const u = T.MathUtils.clamp(x / step, 0, nodes - 1.001),
      i = Math.floor(u)
    return [first + i, first + i + 1, u - i]
  }

export function binding(v: Visit, touch: Touch) {
  const { root } = v.world,
    { piece } = v.parts
  // Everything that floats together.
  const raft = new T.Group(),
    pages = new T.Group(),
    right = new T.Group()
  raft.name = 'Book'
  pages.name = 'Pages'
  right.name = 'Right page'
  right.matrixAutoUpdate = false
  pages.position.y = level + board + block
  pages.add(right)
  raft.add(pages)
  root.add(raft)
  const caseLeft = action(piece('CaseLeft', raft), 'cover', 'Cloth cover')
  caseLeft.position.set(-block, level + board, 0)
  const spine = action(piece('Spine', raft), 'cover', 'Cloth cover')
  spine.position.copy(caseLeft.position)
  action(piece('PageLeft', pages), 'left', 'Left page')
  const blockLeft = piece('BlockLeft', pages)
  blockLeft.matrixAutoUpdate = false
  piece('Sewing', pages)
  action(piece('Ribbon', pages), 'ribbon', 'Silk ribbon')
  const names = Object.keys(poses(open)).filter((name) => name !== 'TabsRight')
  const { bones } = bind(v, names, pages, { touch })

  const strip = Array.from({ length: 3 * nodes }, (_, i) => bone('Page ' + i, pages))
  const kinds = [
    ['PageRight', 0, 'right', 'Right page'],
    ['TabsRight', 0, 'book-edge', 'Close the book'],
    ['BlockRight', nodes, 'book-edge', 'Close the book'],
    ['CaseRight', 2 * nodes, 'book-edge', 'Close the book'],
  ] as const
  const halves = kinds.map(([name]) => {
    const p = piece(name)
    p.removeFromParent()
    return p
  })
  bake(
    v,
    kinds.map(([, first], i) => ({ piece: halves[i]!, weigh: along(first) })),
    strip,
  )
  const [pageRight, tabs, blockRight, caseRight] = halves as [T.Object3D, T.Object3D, T.Object3D, T.Object3D]
  kinds.forEach(([, , id, label], i) => feel(halves[i]!, right, id, label))
  blockRight.matrixAutoUpdate = false
  const slope = new T.Matrix4(),
    cover = new T.Matrix4()
  const last: Extras = { ...still }
  const keys = Object.keys(still) as (keyof Extras)[]
  let shown = NaN
  function fold(half: number, extra: Extras = still) {
    if (half === shown && keys.every((k) => extra[k] === last[k])) return false
    shown = half
    Object.assign(last, extra)
    pages.position.x = slide(half)
    const turned = page(true, half)
    right.matrix.copy(turned)
    right.matrixWorldNeedsUpdate = true
    spine.rotation.z = swing(half) / 2
    const s = slant(half)
    blockLeft.matrix.identity()
    blockLeft.matrix.elements[4] = s
    blockLeft.matrixWorldNeedsUpdate = true
    slope.identity()
    slope.elements[4] = -s
    blockRight.matrix.copy(slope)
    blockRight.matrixWorldNeedsUpdate = true
    cover.makeTranslation(block * s, -block, 0)
    caseRight.position.set(block * s, -block, 0)
    for (let i = 0; i < nodes; i++) {
      const m = turned.clone().multiply(flexed(extra.bend, Math.max(1e-6, i * step)))
      strip[i]!.matrix.copy(m)
      strip[nodes + i]!.matrix.multiplyMatrices(m, slope)
      strip[2 * nodes + i]!.matrix.multiplyMatrices(m, cover)
    }
    for (const b of strip) b.matrixWorldNeedsUpdate = true
    const all = poses(half, extra)
    names.forEach((name, i) => {
      bones[i]!.matrix.copy(all[name]!)
      bones[i]!.matrixWorldNeedsUpdate = true
    })
    return true
  }
  fold(open)
  // While the book moves, nothing on the right half can be aimed at.
  const steady = (yes: boolean) => {
    pageRight.visible = tabs.visible = yes
  }
  return { raft, pages, right, fold, steady, bones: new Map(names.map((name, i) => [name, bones[i]!])) }
}
