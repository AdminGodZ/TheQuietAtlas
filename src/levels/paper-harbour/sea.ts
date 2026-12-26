import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { sequence } from '../../world/craft'
import { book } from './folding'
import { bind } from './book'

// Rows of cut waves stand around the book like the wings of a paper theatre.
// They sink with the distance, and the last ones hardly show above real water.
type Float = { x: number; z: number; turn: number; deep: number; size: number; free: boolean; kind: string }
export function shoals() {
  const r = sequence(907)
  const all: Float[] = []
  const w = book.wide + book.block + book.lip,
    d = book.deep / 2 + book.lip
  let n = 0
  for (let j = -3; j <= 12; j++) {
    const z = -d - 1.2 + j * 1.3
    for (let i = -7; i <= 7; i++) {
      const x = i * 2.9 + (j & 1 ? 1.45 : 0) + (r() - 0.5) * 0.8,
        at = z + (r() - 0.5) * 0.4,
        size = 0.86 + r() * 0.3
      const out = Math.hypot(Math.max(0, Math.abs(x) - 1.6 * size - w), Math.max(0, Math.abs(at) - d))
      // The ribbon and the boats need open water.
      if (out < 0.36 || out > 2.6 + r() || (at > 0 && x > -6 && x < 1.4)) continue
      if (r() < 0.12 + 0.14 * out) continue
      const far = Math.min(3, Math.floor(out * 1.15 + r() * 0.7))
      all.push({
        x,
        z: at,
        turn: (r() - 0.5) * 0.16,
        deep: 0.08 + 0.1 * out,
        size,
        free: false,
        kind: 'Wave' + far,
      })
      n++
    }
  }
  const boats: [number, number, number, number][] = [
    [-7.4, 9.0, 0.5, 1.05],
    [4.9, 9.3, -0.35, 1.15],
    [12.9, 5.2, 0.9, 0.95],
    [-12.4, 1.2, -0.7, 1],
    [2.6, 8.35, 0.25, 0.8],
  ]
  boats.forEach(([x, z, turn, size], i) =>
    all.push({ x, z, turn, deep: 0.05, size, free: true, kind: 'Skiff' + i }),
  )
  const leaves: [number, number, number, number][] = [
    [-4.9, 9.6, 0.4, 1],
    [8.3, 9.1, -0.5, 0.9],
    [-12.2, 5.9, 1.1, 1],
    [12.6, 0.4, 0.3, 0.9],
  ]
  leaves.forEach(([x, z, turn, size], i) =>
    all.push({ x, z, turn, deep: -0.05, size, free: true, kind: 'Leaf' + i }),
  )
  return all
}

export function sea(v: Visit) {
  const items = shoals()
  const fleet = new T.Group()
  fleet.name = 'Paper sea'
  v.world.root.add(fleet)
  const { bones, meshes } = bind(
    v,
    items.map((_, i) => 'Float ' + i),
    fleet,
    (name) => items[+name.slice(6)]!.kind,
  )
  const { lake } = v.world
  const turn = new T.Euler(0, 0, 0, 'YXZ'),
    q = new T.Quaternion(),
    at = new T.Vector3(),
    size = new T.Vector3()
  function drift() {
    items.forEach((f, i) => {
      const t = lake.time
      const y = lake.height(f.x, f.z),
        e = 0.45
      const dx = (lake.height(f.x + e, f.z) - lake.height(f.x - e, f.z)) / (2 * e),
        dz = (lake.height(f.x, f.z + e) - lake.height(f.x, f.z - e)) / (2 * e)
      // Waves on their hidden rods sway sideways, the rest rides the swell.
      const sway = f.free ? 0 : 0.09 * Math.sin(t * 0.9 + f.z * 1.9)
      turn.set(
        f.free ? dz * 1.6 : -0.12,
        f.turn + (f.free ? 0.06 * Math.sin(t * 0.31 + i) : 0),
        -dx * (f.free ? 1.6 : 0.5),
      )
      at.set(f.x + sway, y * (f.free ? 1 : 1.6) - f.deep, f.z)
      const b = bones[i]!
      b.matrix.compose(at, q.setFromEuler(turn), size.setScalar(f.size))
      b.matrixWorldNeedsUpdate = true
    })
  }
  drift()
  return { drift, meshes }
}
