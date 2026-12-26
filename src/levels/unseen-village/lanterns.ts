import * as T from 'three'
import type { Models } from '../../world/models'
import { flames } from './flames'
import site from './layout.json' with { type: 'json' }

// The same lantern hangs from every lit house, so all of them are drawn at once.
// They are a little larger than life, or nobody would find them from far away.
export const large = 1.3
export function lanterns(root: T.Group, parts: Models, places: [number, number, number][]) {
  const one = parts.piece('Lamp', new T.Group())
  one.updateWorldMatrix(false, true)
  const move = new T.Matrix4()
  one.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const all = new T.InstancedMesh(o.geometry, o.material, places.length)
    places.forEach((at, i) =>
      all.setMatrixAt(
        i,
        move
          .makeScale(large, large, large)
          .setPosition(...at)
          .multiply(o.matrixWorld),
      ),
    )
    all.computeBoundingSphere()
    all.castShadow = o.castShadow && !(o.material as T.Material).transparent
    all.receiveShadow = true
    all.name = 'Lamps'
    root.add(all)
  })
}

// Every flame of the village: in the four lamps, on the lamplighter's pole, in
// the great light, and the one that is just flying from the pole to a lamp.
const tail = 4
export function fires(root: T.Group, places: [number, number, number][]) {
  const n = places.length
  const flame = flames(root, n + 2 + tail)
  const { at, tall } = site.tower
  const great = new T.Vector3(at[0], at[1]! + tall + 0.75, at[2])
  const goal = new T.Vector3(),
    spot = new T.Vector3()
  return {
    great,
    wick: (i: number, target: T.Vector3) => target.fromArray(places[i]!).setY(places[i]![1] - 0.42 * large),
    draw(lit: number[], last: number, tip: T.Vector3, flight?: { lamp: number; done: number }) {
      // A flame flares up when it catches, then burns quietly.
      const flare = (g: number) => (g <= 0 ? -0.24 : 0.24 * (1 + 1.3 * Math.exp(-((g - 0.12) ** 2) * 90)))
      places.forEach((_, i) => flame(i, this.wick(i, spot), flare(lit[i]!)))
      flame(n, tip, 0.075)
      flame(n + 1, great, last <= 0 ? -0.5 : 0.7 * last)
      if (flight) flight.lamp < 0 ? goal.copy(great) : this.wick(flight.lamp, goal)
      for (let k = 0; k < tail; k++) {
        const f = flight ? flight.done - k * 0.055 : -1
        if (f <= 0 || !flight) {
          flame(n + 2 + k, tip, 0)
          continue
        }
        const high = 0.25 + 0.12 * tip.distanceTo(goal)
        spot.lerpVectors(tip, goal, f * (2 - f) * 0.5 + f * 0.5)
        spot.y += high * Math.sin(Math.PI * f)
        flame(n + 2 + k, spot, (flight.lamp < 0 ? 0.24 : 0.12) * (1 - 0.22 * k))
      }
    },
  }
}
