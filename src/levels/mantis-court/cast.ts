import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { elevation } from '../../physics/waves'
import type { Growth } from './growth'
import { dome, halls } from './house'
import { stands } from './stands'
import { mantis, waiting } from './mantis'
import { hummingbird } from './bird'

const [first, second] = halls as [(typeof halls)[0], (typeof halls)[0]]
// Where the bird waits beside each court, with something free to look at.
const perches: { room: (typeof halls)[0] | typeof dome; at: [number, number, number]; look: number }[] = [
  { room: first, at: [-1.75, 1.75, 1.7], look: 0.75 },
  { room: second, at: [-1.7, 1.5, 2.1], look: 0.8 },
  // Under the dome it looks into the buds of the queen of the night.
  { room: dome, at: [1.05, 1.2, 2.3], look: 1.15 },
]
// The ways from one court into the next, closed by two curtains of vines each.
const ways = [
  { room: first, u: first.across(4.54), y: 0.24, s: 1.16, size: 1.02 },
  { room: second, u: second.across(5.62), y: 0.07, s: 1.13, size: 0.97 },
]

export function cast(v: Visit, copies: Growth['copies']) {
  const { root } = v.world
  const host = mantis(v.parts, root)
  const bird = hummingbird(v.parts, root)
  const curtains = copies(root, 'gate', ways.length * 2)
  curtains.count = ways.length * 2
  const place = new T.Object3D()
  let court = 0
  function open(way: number, share: number) {
    const { room, u, y, s, size } = ways[way]!
    ;[-1, 1].forEach((side, k) => {
      place.position.copy(room.site(u, y, side * s))
      // Drawn aside like a curtain, they gather at their posts.
      place.rotation.set(0, room.face - (side * Math.PI) / 2, 0)
      place.scale.set(size * (1 - 0.74 * share), size, size * (1 + 1.1 * share))
      place.updateMatrix()
      curtains.setMatrixAt(way * 2 + k, place.matrix)
    })
    curtains.instanceMatrix.needsUpdate = true
  }
  const stand = new T.Vector3()
  return {
    // Everyone in their place for a court. The ways into the ones already won stand open.
    enter(n: number) {
      court = Math.min(n, 2)
      ways.forEach((_, i) => open(i, n > i ? 1 : 0))
      const { room, u, s } = stands[court]!
      stand.copy(room.site(u, 0, s))
      host.root.rotation.y = room.face + (court === 2 ? 0.3 : -0.3)
      const p = perches[court]!
      bird.root.position.copy(p.room.site(...p.at))
      bird.root.rotation.y = p.room.face + p.look
    },
    draw(time: number, tide: number) {
      const { still, camera } = v.world
      host.root.position.set(stand.x, 0.05 + elevation(stand.x, stand.z, tide), stand.z)
      host.regard(camera, still ? 1 : 0.08)
      host.hold(waiting, still ? 0 : time)
      const p = perches[court]!
      bird.root.position.y = p.at[1] + (still ? 0 : 0.05 * Math.sin(time * 1.9) + 0.02 * Math.sin(time * 5.3))
      bird.hover(time, 0.75, still)
    },
  }
}
