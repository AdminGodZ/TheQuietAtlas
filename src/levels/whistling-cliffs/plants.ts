import * as T from 'three'
import { action } from '../../world/craft'
import type { Visit } from '../../world/isles/stage'
import { copies } from './copies'

const trees = 8

// The crown of the cliff. Three trees were grown in the model, eight stand here.
export function grove(v: Visit) {
  const { root } = v.world
  const buds: T.Vector3[] = []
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
    buds.push(...crests(crown.meshes))
    for (const mesh of [...wood.meshes, ...crown.meshes]) action(mesh, 'trees', 'Dragon trees')
  })
  // The trees only flower when the wind has been good.
  const bloom = copies(v.parts, root, 'Blossom', buds.length)
  buds.sort((a, b) => a.x - b.x)
  const m = new T.Matrix4(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    s = new T.Vector3()
  let shown = -1
  for (const name of ['Herbs', 'Roses', 'RoseLeaves', 'Gardens']) v.parts.piece(name)
  return {
    // From 0, all in leaf, to 1, all in flower. It runs from west to east.
    open(f: number, time: number) {
      if (f === 0 && shown === 0) return
      shown = f
      bloom.show(
        f === 0
          ? []
          : buds.map((at, i) => {
              const g = T.MathUtils.smoothstep(f * 1.6 - (0.6 * i) / buds.length, 0, 1)
              const size = g * (1 + 0.3 * Math.sin(Math.PI * g)) * (0.75 + 0.35 * Math.abs(Math.sin(7 * i)))
              e.set(0.12 * Math.sin(5 * i), 2.4 * i, 0.16 + 0.05 * Math.sin(time * 1.3 + at.x))
              return m.clone().compose(at, q.setFromEuler(e), s.setScalar(Math.max(0.001, size)))
            }),
      )
    },
  }
}
// The highest tips of every crown, about an arm's length apart.
function crests(meshes: T.InstancedMesh[]) {
  const out: T.Vector3[] = []
  const m = new T.Matrix4()
  for (const mesh of meshes) {
    const at = mesh.geometry.getAttribute('position')
    for (let k = 0; k < mesh.count; k++) {
      mesh.getMatrixAt(k, m)
      const tips: T.Vector3[] = []
      for (let i = 0; i < at.count; i += 11)
        tips.push(new T.Vector3().fromBufferAttribute(at, i).applyMatrix4(m))
      tips.sort((a, b) => b.y - a.y)
      const own: T.Vector3[] = []
      for (const p of tips.slice(0, tips.length >> 1)) {
        if (own.length >= 15) break
        if (own.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > 0.52)) own.push(p.setY(p.y - 0.08))
      }
      out.push(...own)
    }
  }
  return out
}
