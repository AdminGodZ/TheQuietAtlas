import * as T from 'three'
import type { Painter } from './paint'
import { squares } from './gates'
import { ground } from './walk'
import { size } from './peacock'
import site from './layout.json' with { type: 'json' }

const { sin, cos, min, hypot, PI } = Math
const things = [
  ...squares.map(({ plinth: [x, z] }) => [x, z, 0.4]),
  ...site.trees.map(([x, , z]) => [x, z, 0.5]),
  ...site.lanterns.map(([x, , z]) => [x, z, 0.2]),
  [site.fountain[0], site.fountain[2], 1.2],
  [site.statue[0], site.statue[2], 1.6],
] as [number, number, number][]
// A free place on the floor beside the one where it stood, towards whoever
// looks on, and never where the next train will lie.
function place({ stand: [x, z], turn, box: [x0, x1, z0, z1], y }: (typeof squares)[number]) {
  let best = [x, z, 0],
    most = -9
  for (let k = 0; k < 24; k++) {
    const a = (k * PI) / 12,
      px = x + 1.05 * sin(a),
      pz = z + 1.05 * cos(a)
    if (cos(a - turn - PI) > 0.6) continue
    let free = min(px - x0, x1 - px, pz - z0, z1 - pz)
    for (const [ox, oz, r] of things) free = min(free, hypot(px - ox, pz - oz) - r)
    for (let i = 0; i < 8; i++)
      if (ground(px + 0.4 * sin((i * PI) / 4), pz + 0.4 * cos((i * PI) / 4)) !== y) free = -1
    const good = min(free, 0.5) + 0.12 * cos(a - 0.5)
    if (good > most) [best, most] = [[px, pz, a], good]
  }
  return best as [number, number, number]
}

// A white feather stays behind in every room the peacock has left: one for
// every square, in the worlds where it was lost. Only this visit remembers it.
export function litter(root: T.Group, painter: Painter, quill: T.BufferGeometry) {
  const all = squares.map((square, i) => {
    const material = painter.material('Feather', 0, { THIN: '.5', WALKER: 1 })
    const m = new T.Mesh(quill, material)
    m.name = 'Lost feather'
    m.raycast = () => {}
    m.frustumCulled = false
    const [x, z, a] = place(square)
    m.position.set(x, square.y + 0.035, z)
    m.rotation.set(-0.06, a + 0.7 + i, 0.16, 'YXZ')
    // One of the long ones is mostly shaft. Lying alone it needs a wider vane.
    m.scale.set(2.7 * size, 0.8 * size, 0.7 * size)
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
