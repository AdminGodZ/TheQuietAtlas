import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import type { Painter } from './paint'
import { carried, home, load, pedestals, type Walk } from './rules.ts'
import site from './layout.json' with { type: 'json' }

// Sun, moon and star. Each lies on a pedestal in one of the worlds or in the
// feathers on the peacock's back, and really lights what is around it.
// On its own pedestal a light hangs in the wire that was bent for it. On any
// other it only rests in the dish.
const framed = [1.32, 1.295, 1.349] as const
const resting = [1.222, 1.192, 1.232] as const
const strength = [1.15, 0.95, 1.05] as const
export function lights(v: Visit, painter: Painter) {
  const all = [0, 1, 2].map((i) => {
    const material = painter.material('Glow', 0, { GLOW: ['1.7', '1.2', '1.8'][i]!, FINE: 1, WALKER: 1 })
    const holder = new T.Group()
    holder.name = 'Light ' + i
    holder.add(v.parts.piece('Light' + i))
    holder.traverse((m) => {
      if (!(m instanceof T.Mesh)) return
      m.material = material
      m.castShadow = m.receiveShadow = false
      m.frustumCulled = false
    })
    v.world.root.add(holder)
    return { holder, material }
  })
  const { gems, gemIn } = painter.shared
  return {
    holders: all.map((l) => l.holder),
    show(s: Walk, back: T.Matrix4) {
      all.forEach(({ holder, material }, i) => {
        const w = s.lights[i]!
        const here = w === carried ? s.world : w
        if (w === carried && load(s) === i) {
          holder.position.set(0, 1.7, -0.067).applyMatrix4(back)
          holder.rotation.set(0, 0.62, 0)
          holder.scale.setScalar(1.3)
        } else {
          const { plinth, y } = site.squares[pedestals[w]!]!,
            [x, z] = plinth as [number, number]
          holder.position.set(x, y + (w === home[i] ? framed : resting)[i]!, z)
          holder.rotation.set(0, 0.62, 0)
          holder.scale.setScalar(1)
        }
        material.uniforms.worlds!.value = 1 << here
        gems.value[i]!.set(holder.position.x, holder.position.y, holder.position.z, strength[i]!)
        gemIn.value[i] = here
      })
    },
  }
}
