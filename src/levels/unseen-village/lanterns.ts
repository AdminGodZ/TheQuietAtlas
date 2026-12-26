import * as T from 'three'
import type { Models } from '../../world/models'

// The same lantern hangs from every lit house, so all of them are drawn at once.
export function lanterns(root: T.Group, parts: Models, places: [number, number, number][]) {
  const one = parts.piece('Lamp', new T.Group())
  one.updateWorldMatrix(false, true)
  const move = new T.Matrix4()
  one.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const all = new T.InstancedMesh(o.geometry, o.material, places.length)
    places.forEach((at, i) => all.setMatrixAt(i, move.makeTranslation(...at).multiply(o.matrixWorld)))
    all.computeBoundingSphere()
    all.castShadow = o.castShadow && !(o.material as T.Material).transparent
    all.receiveShadow = true
    all.name = 'Lamps'
    root.add(all)
  })
}
