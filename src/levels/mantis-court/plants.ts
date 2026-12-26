import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { sequence } from '../../world/random'
import { afloat, bow, holds, plants, settled } from './hanging'
import { rooms } from './house'
import { growth, type Pose } from './growth'
import { whole, type Duel } from './rules'

const down = new T.Vector3(0, -1, 0),
  up = new T.Vector3(0, 1, 0)
// The three hanging courts, and all that has fallen out of them.
export function gardens(v: Visit) {
  const root = new T.Group()
  root.name = 'The hanging courts'
  v.world.root.add(root)
  const { shapes, bundle, copies, sown } = growth(v.parts)
  const random = sequence(88)
  const beds = plants.map(({ stems }, court) => {
    const group = new T.Group()
    root.add(group)
    const drawn = shapes.map((pair, colour) =>
      pair.map((shape, k) => {
        const mine = stems.flatMap(([, , c], i) => (c === colour && i % 2 === k ? [i] : []))
        return { mine, draw: bundle(group, shape, Math.max(1, mine.length)) }
      }),
    )
    const phases = stems.map(() => random())
    return {
      court,
      drawn: drawn.flat(),
      phases,
      knots: copies(group, 'knot', 24),
      ends: copies(group, 'end', 16),
      baskets: copies(group, 'basket', 4),
    }
  })
  const place = new T.Object3D()
  function show(bed: (typeof beds)[number], left: number, gone: number, distant = true) {
    const { court, drawn, phases, knots, ends, baskets } = bed
    const { stems } = plants[court]!
    const room = rooms[court]!
    const rest = settled(court, left)
    const at = new Map([...rest].map(([n, [a, y, s]]) => [n, room.site(a, y, s)]))
    for (const { mine, draw } of drawn) {
      const poses: Pose[] = []
      for (const i of mine) {
        const bit = 1 << i
        if (left & bit) {
          const [a, b] = stems[i]!
          poses.push({
            curve: bow(court, i, at.get(a)!, at.get(b)!),
            aim: room.n,
            drop: down,
            phase: phases[i]!,
          })
        } else if (gone & bit) {
          const { curve, drop } = afloat[court]![i]!
          poses.push({ curve, aim: up, drop, phase: phases[i]!, lying: 1 })
        }
      }
      draw(poses, distant)
    }
    // How many stems still meet at each knot.
    const degree = new Map<number, number>()
    stems.forEach(([a, b], i) => {
      if (left & (1 << i)) for (const n of [a, b]) degree.set(n, (degree.get(n) ?? 0) + 1)
    })
    const born = new Map<number, number>()
    for (const [a, b] of stems) for (const n of [a, b]) born.set(n, (born.get(n) ?? 0) + 1)
    let k = 0,
      e = 0,
      h = 0
    for (const [n, p] of at) {
      place.position.copy(p)
      place.rotation.set(0, room.face, 0)
      place.scale.setScalar(1)
      if (holds(court, n)) {
        place.rotation.y += n
        place.position.y -= 0.06
        place.updateMatrix()
        baskets.setMatrixAt(h++, place.matrix)
      } else if (born.get(n)! > 1) {
        place.rotation.set(-0.12, room.face + 0.35 * Math.sin(n * 2.3), n * 1.7)
        place.updateMatrix()
        knots.setMatrixAt(k++, place.matrix)
      } else {
        place.updateMatrix()
        ends.setMatrixAt(e++, place.matrix)
      }
    }
    knots.count = k
    ends.count = e
    baskets.count = h
    for (const m of [knots, ends, baskets]) {
      m.instanceMatrix.needsUpdate = true
      m.geometry = m.userData.shapes[distant ? 1 : 0]
    }
  }
  return {
    sown,
    copies,
    show(s: Duel) {
      for (const bed of beds) {
        const all = whole(bed.court)
        if (bed.court < s.court) show(bed, 0, all & 0b10010010010010010010010)
        else if (bed.court > s.court) show(bed, all, 0)
        else show(bed, s.stems, all & ~s.stems, false)
      }
    },
  }
}
