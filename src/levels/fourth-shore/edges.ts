import * as T from 'three'
import { drop } from './frame'

// The cut edges of the island are what one takes hold of to turn it. These bodies
// are never seen; they only catch the hand: on every side the walk with the
// polished flank below it, and the steps at its foot.
const walk = 1.98,
  foot = 2.95,
  step = 0.4
export function edges(root: T.Object3D) {
  const unseen = new T.MeshBasicMaterial({ visible: false })
  const shape = new T.BoxGeometry(1, 1, 1)
  const make = (turning: 0 | 1, side: 1 | -1, low: boolean) => {
    const m = new T.Mesh(shape, unseen)
    m.name = 'Edge'
    m.userData.action = 'turn-' + turning
    m.userData.label = turning ? 'Turn the island inwards' : 'Turn the island sideways'
    root.add(m)
    return { m, turning, side, low }
  }
  const all = ([0, 1] as const).flatMap((turning) =>
    ([1, -1] as const).flatMap((side) => [make(turning, side, false), make(turning, side, true)]),
  )
  return {
    // Half the size of the court as the slice shows it.
    fit(wide: number, deep: number) {
      for (const { m, turning, side, low } of all) {
        const out = low ? foot : walk
        const [half, along] = turning ? [deep, 2 * wide] : [wide, 2 * (deep + out)]
        const y = low ? step / 2 : (drop + step) / 2
        const off = side * (half + out / 2)
        m.position.set(turning ? 0 : off, y, turning ? off : 0)
        m.scale.set(turning ? along : out, low ? step : drop - step, turning ? out : along)
      }
    },
    dispose() {
      shape.dispose()
      unseen.dispose()
    },
  }
}
