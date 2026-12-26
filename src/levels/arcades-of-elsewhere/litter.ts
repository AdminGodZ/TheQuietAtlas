import * as T from 'three'
import type { Painter } from './paint'
import { squares } from './gates'
import { size } from './peacock'

// A white feather stays behind in every room the peacock has left: one for
// every square, in the worlds where it was lost. Only this visit remembers it.
export function litter(root: T.Group, painter: Painter, quill: T.BufferGeometry) {
  const all = squares.map(({ stand, y, turn }, i) => {
    const material = painter.material('Feather', 0, { THIN: '.5', WALKER: 1 })
    const m = new T.Mesh(quill, material)
    m.name = 'Lost feather'
    m.raycast = () => {}
    m.frustumCulled = false
    // Beside the place where it stood, never where the next train will lie.
    const a = turn + (i % 2 ? 1.25 : -1.25)
    m.position.set(stand[0] + 0.95 * Math.sin(a), y + 0.035, stand[1] + 0.95 * Math.cos(a))
    m.rotation.set(0.02, a + 0.7 + i, 0.05)
    m.scale.setScalar(0.78 * size)
    m.visible = false
    root.add(m)
    return { m, worlds: material.uniforms.worlds! }
  })
  return {
    leave(at: number, world: number) {
      const { m, worlds } = all[at]!
      m.visible = true
      worlds.value |= 1 << world
    },
    sweep() {
      for (const { m, worlds } of all) {
        m.visible = false
        worlds.value = 0
      }
    },
  }
}
export type Litter = ReturnType<typeof litter>
