import { lineAt, places, step, type Air } from './rules'
import type { Plate } from './plate'
import { trail, type Trail } from './trail'

// Where exactly the crab stands on each place, how it is turned there, and the
// ways it takes along the sand.
export function berths(plate: Plate) {
  const spots = new Map<number, [number, number]>()
  // It likes to stand where the sand lies deep, not at the very end of a line.
  function berth(i: number) {
    let b = spots.get(i)
    if (!b) {
      const p = places[i]!
      const deep = (x: number, z: number) => plate.drift(p.note, x, z)
      let best = -Infinity
      b = [p.x, p.z]
      for (let dx = -5; dx <= 5; dx++)
        for (let dz = -5; dz <= 5; dz++) {
          const x = p.x + dx * step,
            z = p.z + dz * step,
            off = Math.hypot(dx, dz) * step
          if (off > 1.01 || lineAt(p.note, x, z) !== p.piece || plate.room(x, z) < 0.62) continue
          const e = 0.3
          const sand = deep(x, z) + (deep(x + e, z) + deep(x - e, z) + deep(x, z + e) + deep(x, z - e)) / 2
          if (sand - 0.16 * off > best) [best, b] = [sand - 0.16 * off, [x, z]]
        }
      spots.set(i, b)
    }
    return b
  }
  const ways = new Map<string, Trail>()
  function way(from: Air, to: Air) {
    const key = from.at + ' ' + to.at
    let t = ways.get(key)
    if (!t) {
      const { note: n } = places[from.at]!
      t = trail(n, berth(from.at), berth(to.at), (x, z) => plate.drift(n, x, z))
      ways.set(key, t)
    }
    return t
  }
  // Along the line it stands on, and looking towards the player where it can.
  function facing(s: Air) {
    const { note: n } = places[s.at]!
    const [x, z] = berth(s.at)
    const e = 0.4
    const gx = plate.swinging(n, x + e, z) - plate.swinging(n, x - e, z),
      gz = plate.swinging(n, x, z + e) - plate.swinging(n, x, z - e)
    const yaw = Math.atan2(gx, gz)
    return Math.sin(yaw) * -0.6 + Math.cos(yaw) * 0.8 < 0 ? yaw + Math.PI : yaw
  }
  return { berth, way, facing }
}
