import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import type { Models } from '../../world/models'
import { action } from '../../world/craft'
import { warp } from '../../world/cord'

const { sin, exp, PI } = Math
// Behind the hill a stair goes down to the water. Whoever keeps the white hare white has tied
// a boat there tonight. Place, bearing and draught of the boat, and where its line is made fast.
export const place = [-2.85, -14.1] as const,
  bearing = -PI / 2 - 0.1
const draught = 0.13
const post = new T.Vector3(-3.45, 0.75, -12.67)

export function landing(root: T.Group, parts: Models, v: Visit) {
  for (const name of ['Stair', 'Rail']) parts.piece(name)
  const boat = action(parts.piece('Boat'), 'boat', 'Rowing boat')
  const line = warp(root)
  const nodes = Array.from({ length: 33 }, () => new T.Vector3()),
    bow = new T.Vector3()
  // Seconds since somebody has touched it.
  let age = 9
  return {
    rock: () => (age = 0),
    tick: (dt: number) => (age += dt),
    draw(t: number, still: boolean) {
      const { lake } = v.world,
        [x, z] = place
      const calm = still ? 0 : 1,
        push = still ? 0 : sin(age * 4.2) * exp(-age * 0.9) * Math.min(1, age * 4)
      const e = 0.9
      const pitch = ((lake.height(x + e, z) - lake.height(x - e, z)) / (2 * e)) * 0.8,
        roll = ((lake.height(x, z + 0.5) - lake.height(x, z - 0.5)) / 1) * 0.9
      boat.position.set(
        x + 0.05 * calm * sin(t * 0.31),
        lake.height(x, z) * 0.9 - draught - 0.02 * Math.abs(push),
        z + 0.06 * calm * sin(t * 0.23 + 1) + 0.05 * push,
      )
      boat.rotation.set(pitch + 0.02 * push, bearing + 0.03 * calm * sin(t * 0.19), roll + 0.13 * push, 'YXZ')
      boat.updateMatrixWorld()
      // The line hangs from the bow to the post on the quay.
      boat.localToWorld(bow.set(0, 0.66, 1.62))
      nodes.forEach((p, i) => {
        const f = i / 32
        p.lerpVectors(bow, post, f)
        p.y -= 0.28 * f * (1 - f)
      })
      line(nodes)
    },
  }
}
