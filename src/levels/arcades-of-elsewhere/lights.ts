import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { glide } from '../../world/isles/travel'
import type { Painter } from './paint'
import { carried, home, pedestals, type Walk } from './rules.ts'
import { squares } from './gates.ts'
import site from './layout.json' with { type: 'json' }

// Sun, moon and star. Each lies on a pedestal in one of the worlds or in the
// feathers on the peacock's back, and really lights what is around it.
// On its own pedestal a light hangs in the wire that was bent for it. On any
// other it only rests in the dish.
const framed = [1.32, 1.295, 1.349] as const
const resting = [1.222, 1.192, 1.232] as const
const strength = [1.15, 0.95, 1.05] as const
const { sin, cos, PI } = Math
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
      m.raycast = () => {}
    })
    v.world.root.add(holder)
    return { holder, material }
  })
  const { gems, gemIn } = painter.shared
  const p = new T.Vector3(),
    q = new T.Vector3()
  function place(i: number, w: number, back: T.Matrix4, out: T.Vector3) {
    if (w === carried) return out.set(0, 1.7, -0.067).applyMatrix4(back)
    const { plinth, y } = squares[pedestals[w]!]!
    return out.set(plinth[0], y + (w === home[i] ? framed : resting)[i]!, plinth[1])
  }
  return {
    holders: all.map((l) => l.holder),
    // From one state to the next. "back" is the peacock's, "seen" are the worlds
    // it can be seen in, and "rise" is how far the lights have left the ground
    // for their round about the tower.
    draw(from: Walk, to: Walk, u: number, back: T.Matrix4, seen: number, time: number, rise: number) {
      all.forEach(({ holder, material }, i) => {
        const a = from.lights[i]!,
          b = to.lights[i]!
        const k = a === b ? 1 : glide(Math.min(1, Math.max(0, (u - 0.12) / 0.74)))
        place(i, b, back, p)
        if (k < 1) {
          p.lerpVectors(place(i, a, back, q), p, k)
          p.y += 1.15 * sin(PI * k)
        }
        const onBack = b === carried ? k : a === carried ? 1 - k : 0
        let big = 1 + 0.3 * onBack
        let bits = a === carried || b === carried ? seen : 1 << b
        let turn = 0.62 + (b === home[i] ? 0 : 0.12 * sin(time * 0.6 + i))
        let glow = strength[i]! * (1 + 0.06 * sin(time * 1.3 + 2 * i))
        if (rise > 0) {
          // Up in a wide turn, one behind the other, and then around the clock.
          const way = glide(Math.min(1, Math.max(0, rise * 1.5 - i * 0.18)))
          const a0 = 0.6 + (i * 2 * PI) / 3 + 0.5 * time
          const wide = 3.3
          q.set(
            site.tower[0]! + wide * sin(a0),
            8.3 + 0.5 * sin(time * 0.9 + 2 * i),
            site.tower[2]! + wide * cos(a0),
          )
          p.lerp(q, way)
          p.y += 2.2 * sin(PI * way) * (1 - way)
          big += 1.7 * way
          turn += 6 * way
          bits = way > 0.02 ? 31 : bits
          glow *= 1 + 5 * way
        }
        holder.position.copy(p)
        holder.rotation.set(0, turn, 0)
        holder.scale.setScalar(big)
        material.uniforms.worlds!.value = bits
        gems.value[i]!.set(p.x, p.y, p.z, glow)
        gemIn.value[i] = bits
      })
    },
  }
}
export type Lights = ReturnType<typeof lights>
