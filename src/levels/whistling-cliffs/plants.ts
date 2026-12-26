import * as T from 'three'
import { action } from '../../world/craft'
import type { Visit } from '../../world/isles/stage'
import { copies } from './copies'

const trees = 8

// The crown of the cliff. Three trees were grown in the model, eight stand here.
export function grove(v: Visit) {
  const { root } = v.world
  const kinds = [0, 1, 2].map(() => [] as T.Matrix4[])
  for (let i = 0; i < trees; i++)
    for (let k = 0; k < 3; k++) {
      let mark: T.Object3D
      try {
        mark = v.parts.piece(`Tree${i}Kind${k}`)
      } catch {
        continue
      }
      mark.updateMatrixWorld(true)
      kinds[k]!.push(mark.matrixWorld.clone())
      mark.removeFromParent()
    }
  kinds.forEach((places, k) => {
    const wood = copies(v.parts, root, 'Dragon' + k, trees)
    wood.show(places)
    const top = v.parts.piece(`Dragon${k}Crown`)
    const lift = new T.Matrix4().makeTranslation(top.position)
    top.removeFromParent()
    const crown = copies(v.parts, root, `Dragon${k}Crown`, trees)
    crown.show(places.map((m) => m.clone().multiply(lift)))
    for (const mesh of [...wood.meshes, ...crown.meshes]) action(mesh, 'trees', 'Dragon trees')
  })
  for (const name of ['Herbs', 'Roses', 'RoseLeaves', 'Gardens']) v.parts.piece(name)
}
