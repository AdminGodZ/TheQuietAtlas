import { Vector3 } from 'three'
import { cradle, nests, type Lead } from './rules.ts'
import map from './layout.json' with { type: 'json' }

export const site = nests.map((p) => new Vector3().fromArray(p))
// The garlands hang along these closed curves, through the middle of each
// nest. The modeller in garland.py follows the same formula.
export const flyways = map.wreaths.map((ring) => {
  const points = ring.map((i) => site[i]!)
  const next = (i: number) => (i + 1) % ring.length
  const heading = points.map((p, i) => {
    const before = p.clone().sub(points.at(i - 1)!)
    const after = points[next(i)]!.clone().sub(p)
    return before.normalize().add(after.normalize()).normalize()
  })
  return (place: number, out: Vector3) => {
    const turn = ((place % ring.length) + ring.length) % ring.length
    const i = Math.floor(turn),
      t = turn - i,
      s = 1 - t
    const a = points[i]!,
      b = points[next(i)]!
    const k = a.distanceTo(b)
    return out
      .copy(a)
      .multiplyScalar((1 + 2 * t) * s * s)
      .addScaledVector(b, t * t * (3 - 2 * t))
      .addScaledVector(heading[i]!, k * t * s * s)
      .addScaledVector(heading[next(i)]!, -k * t * t * s)
  }
})

// Before the egg has hatched, one leg of a flight is twice as long.
export function route(act: number, { wreath, steps }: Lead, from: number) {
  const ring = map.wreaths[wreath]!
  const flock = act < 2 ? ring.filter((i) => i !== cradle) : ring
  const start = flock.indexOf(from)
  const at = (place: number) => {
    const turn = ((place % flock.length) + flock.length) % flock.length
    const i = Math.floor(turn)
    const here = ring.indexOf(flock[i]!)
    const wide = (ring.indexOf(flock[(i + 1) % flock.length]!) - here + ring.length) % ring.length
    return here + (turn - i) * wide
  }
  return {
    to: flock.at((start + steps) % flock.length)!,
    // Follow the garland, low over the nests in between.
    fly(u: number, out: Vector3) {
      const gone = Math.abs(steps) * u
      flyways[wreath]!(at(start + steps * u), out)
      // Up first and then along, since many a garland climbs steeply from its nest.
      const near = Math.min(gone, Math.abs(steps) - gone) / 0.31
      const lift = Math.sin((Math.PI / 2) * Math.min(1, near))
      const egg = act < 2 ? Math.hypot(out.x - site[cradle]!.x, out.z - site[cradle]!.z) : 99
      out.y += lift * (1 + 1.63 * Math.exp(-((egg / 1.71) ** 2)))
      return out
    },
    // How often the bird has been through the hoop so far, and in which direction.
    rounds(u: number) {
      // Only one garland runs through it, and at first there is no fire.
      if (wreath !== 0 || act === 0) return 0
      const gate = start - ring.indexOf(map.hoop[0]!) - 0.5
      return Math.floor((gate + steps * u) / flock.length) - Math.floor(gate / flock.length)
    },
  }
}
