import * as T from 'three'
import { action } from '../../world/craft'
import { gates, squares, tall } from './gates'
import type { Peacock } from './peacock'
import * as rules from './rules'
import site from './layout.json' with { type: 'json' }

// What a finger can find. Everything has a box around it that nobody sees.
// Whatever is of use now wins over walls that stand before it: first the
// peacock, its pedestal and the arches of its square, then the other things.
// Of the useful ones, that one is meant whose middle is closest to the finger.
const near = 60,
  odd = 45,
  far = 30
export function touch(root: T.Group, bird: Peacock, state: () => rules.Walk) {
  const unseen = new T.MeshBasicMaterial({ visible: false })
  const shape = new T.BoxGeometry(1, 1, 1),
    middle = new T.Vector3()
  function box(id: string, label: string, lead: () => number) {
    const m = action(new T.Mesh(shape, unseen), id, label)
    m.name = 'Pick volume'
    m.raycast = (ray, hits) => {
      const first = hits.length
      T.Mesh.prototype.raycast.call(m, ray, hits)
      const ahead = lead()
      const off = ray.ray.distanceToPoint(middle.setFromMatrixPosition(m.matrixWorld))
      for (const hit of hits.slice(first)) hit.distance = ahead === near ? off - near : hit.distance - ahead
    }
    root.add(m)
    return m
  }
  // One for each opening, a little larger than the opening itself. The wall
  // above a low one belongs to it.
  gates.forEach((g, i) => {
    const { a, b } = rules.arches[i]!
    for (let k = 0; k < g.bays; k++) {
      const m = box(`arch-${i}`, `Arch between plaza ${a + 1} and plaza ${b + 1}`, () =>
        state().at === a || state().at === b ? near : far,
      )
      const off = (k - (g.bays - 1) / 2) * g.pitch
      m.scale.set(2 * g.half + 0.3, tall, 0.6)
      m.position.set(
        g.at[0] + (g.axis === 'x' ? 0 : off),
        g.at[1] + tall / 2,
        g.at[2] + (g.axis === 'x' ? off : 0),
      )
      if (g.axis === 'x') m.rotation.y = Math.PI / 2
    }
  })
  const stone = box('pedestal', 'Pedestal', () => near)
  stone.scale.set(0.95, 1.9, 0.95)
  const body = box('bird', 'Peacock', () => near)
  body.scale.set(0.95, 2.3, 1.15)
  const [, , vz, vy] = site.viaduct as [number, number, number, number]
  const [, , sz, sy] = site.station as [number, number, number, number]
  const [tx, ty, tz] = site.tower as [number, number, number]
  const [fx, fy, fz] = site.fountain as [number, number, number]
  for (const [id, label, size, at] of [
    ['train', 'Train on the viaduct', [5, 1.4, 1.2], [site.train - 0.9, vy + 0.7, vz]],
    [
      'clock',
      'Station clock',
      [1.7, 1.9, 0.9],
      [(site.station[0]! + site.station[1]!) / 2, sy + 3.7, sz + 0.6],
    ],
    ['basin', 'Fountain', [2.2, 1.7, 2.2], [fx, fy + 0.85, fz]],
    ['flags', 'Flags on the tower', [3.2, 2.6, 3.2], [tx, ty + 9.3, tz]],
  ] as const) {
    const m = box(id, label, () => odd)
    m.scale.set(...(size as [number, number, number]))
    m.position.set(...(at as [number, number, number]))
  }
  return {
    follow() {
      const s = state()
      const at = rules.pedestals[s.world]!
      const { plinth, y } = squares[at]!
      stone.visible = at === s.at
      stone.position.set(plinth[0], y + 0.95, plinth[1])
      body.position.copy(bird.body.position)
      body.position.y += 1.15
      body.rotation.y = bird.body.rotation.y
    },
    dispose() {
      unseen.dispose()
      shape.dispose()
    },
  }
}
