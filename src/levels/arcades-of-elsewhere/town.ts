import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import type { Kind, Painter } from './paint'
import type { Shades } from './shade'

// Hangs the finished model into the scene. A name like Town-9-Leaf says which
// worlds a part belongs to, one bit for each, and what it is made of.
const name = /^(Town|Train|Flags)-(\d+)-(\w+)$/
const extras: Record<string, Record<string, string | number>> = {
  Leaf: { SWAY: '1.', THIN: '.55' },
}
export function town(v: Visit, painter: Painter, shades: Shades) {
  const whole = new T.Group()
  const train = v.parts.piece('Train')
  whole.add(v.parts.piece('Town'), train, v.parts.piece('Flags'))
  v.world.root.add(whole)
  whole.updateMatrixWorld(true)
  const some: { mesh: T.Mesh; worlds: number }[] = []
  const closed = painter.material('Fill')
  whole.traverse((node) => {
    if (!(node instanceof T.Mesh)) return
    let owner: T.Object3D | null = node
    while (owner && !name.test(owner.name)) owner = owner.parent
    const [, group, bits, kind] = name.exec(owner?.name ?? '') ?? []
    if (!kind) return
    const worlds = Number(bits)
    if (kind === 'Shade') {
      // Somebody casts a shadow here. Nobody is standing there.
      shades.add({ geometry: node.geometry, matrix: node.matrixWorld, worlds })
      node.visible = false
      return
    }
    node.material =
      kind === 'Fill'
        ? closed
        : painter.material(kind as Kind, worlds, group === 'Flags' ? { FLAG: 1 } : extras[kind])
    node.castShadow = node.receiveShadow = false
    if (group === 'Town') node.matrixAutoUpdate = false
    if (worlds !== 31) {
      some.push({ mesh: node, worlds })
      node.raycast = () => {}
    }
    // The train is not always there, and flags are never still.
    if (group === 'Town' && kind !== 'Rib' && kind !== 'Fill')
      shades.add({ geometry: node.geometry, matrix: node.matrixWorld, worlds })
  })
  return {
    whole,
    train,
    // Skip whatever only exists in worlds that nobody can see from here.
    show(seen: number) {
      for (const { mesh, worlds } of some) mesh.visible = (worlds & seen) !== 0
    },
  }
}
