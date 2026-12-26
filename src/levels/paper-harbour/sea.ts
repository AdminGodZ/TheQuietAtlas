import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { sequence } from '../../world/craft'
import { book } from './folding'
import { clamp } from '../../world/motion'
import { bind } from './stitch'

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

// Pushes that run through the paper sea, and a puff of small paper clouds.
export function sea(v: Visit) {
  const items = shoals()
  const fleet = new T.Group()
  fleet.name = 'Paper sea'
  v.world.root.add(fleet)
  const { bones } = bind(
    v,
    items.map((_, i) => 'Float ' + i),
    fleet,
    {
      kind: (name) => items[+name.slice(6)]!.kind,
      touch: (name) => {
        const { free, kind } = items[+name.slice(6)]!
        return free ? ['skiff', kind.startsWith('Leaf') ? 'Drifting sheet' : 'Paper boat'] : undefined
      },
    },
  )
  const { lake } = v.world
  const turn = new T.Euler(0, 0, 0, 'YXZ'),
    q = new T.Quaternion(),
    at = new T.Vector3(),
    size = new T.Vector3()
  // How far each of them is out of its place, and how fast it moves.
  const loose = items.map(() => ({ x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, spin: 0, vs: 0 }))

  // Scalloped discs of thin paper roll out from under the covers.
  const scallop = new T.Shape()
  const petals = 9
  for (let i = 0; i <= petals * 6; i++) {
    const a = (i / (petals * 6)) * Math.PI * 2,
      d = 0.82 + 0.18 * Math.abs(Math.sin((petals * a) / 2))
    if (i) scallop.lineTo(d * Math.cos(a), d * Math.sin(a))
    else scallop.moveTo(d, 0)
  }
  const flat = new T.ShapeGeometry(scallop)
  // Washed at the rim, like every cloud on this sea.
  const wash = new Float32Array(flat.attributes.position!.count * 3)
  for (let i = 0; i < wash.length; i += 3) wash.set([0.72, 0.87, 0.91], i)
  flat.setAttribute('color', new T.BufferAttribute(wash, 3))
  const paper = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.86,
  })
  const many = 44
  const clouds = new T.InstancedMesh(flat, paper, many)
  clouds.name = 'Puff of air'
  clouds.raycast = () => {}
  clouds.frustumCulled = false
  clouds.visible = false
  v.world.root.add(clouds)
  type Puff = {
    x: number
    z: number
    y: number
    vx: number
    vz: number
    age: number
    life: number
    size: number
  }
  const puffs: Puff[] = []
  const r = sequence(1213)
  const m = new T.Matrix4()
  const w = book.wide + book.block + book.lip,
    d = book.deep / 2 + book.lip

  return {
    // The air between two halves escapes on three sides of the one below. While
    // the book falls shut that is the left one, afterwards the right one.
    gust(right: boolean, force: number) {
      const side = right ? 1 : -1
      items.forEach((f, i) => {
        const nx = clamp(f.x, Math.min(0, side * w), Math.max(0, side * w)),
          nz = clamp(f.z, -d, d)
        const dx = f.x - nx,
          dz = f.z - nz
        const far = Math.hypot(dx, dz)
        const k = (force * (f.free ? 3.4 : 1.7)) / (0.75 + 0.55 * far) / Math.max(far, 0.3)
        const l = loose[i]!
        l.vx += dx * k
        l.vz += dz * k
        l.vy += 0.5 * force * Math.exp(-0.4 * far)
        l.vs += (r() - 0.5) * 2.2 * force * +f.free
      })
      for (const [x, z] of [
        [0.35, 1],
        [0.8, 1],
        [1, 0.45],
        [1, -0.45],
        [0.7, -1],
      ] as const)
        lake.strike(side * x * (w + 0.5), z * (d + 0.5), 2.6 * force)
      if (force < 0.4) return
      for (let i = 0; i < 22; i++) {
        const u = r() * 2 + 0.6
        // Along the outer edge and the two short ones.
        const edge = u < 1.6 ? 0 : 1
        const x = edge ? side * w : side * w * r(),
          z = edge ? d * (2 * r() - 1) : d * (r() < 0.5 ? -1 : 1)
        const out = 2.6 + 2.4 * r()
        if (puffs.length >= many) puffs.shift()
        puffs.push({
          x,
          z,
          y: 0.24 + 0.2 * r(),
          vx: (edge ? side : 0.5 * (r() - 0.5)) * out * force,
          vz: (edge ? 0.5 * (r() - 0.5) : Math.sign(z)) * out * force,
          age: -0.07 * r(),
          life: 0.75 + 0.5 * r(),
          size: 0.38 + 0.5 * r(),
        })
      }
    },
    // Somebody touched a boat.
    nudge(x: number, z: number) {
      let best = 0,
        far = 1e9
      items.forEach((f, i) => {
        const l = loose[i]!,
          e = Math.hypot(f.x + l.x - x, f.z + l.z - z)
        if (f.free && e < far) [best, far] = [i, e]
      })
      const l = loose[best]!,
        f = items[best]!
      l.vy += 1.15
      l.vs += 1.9
      l.vz -= 0.7
      lake.strike(f.x, f.z, 1.6)
    },
    rest() {
      for (const l of loose) l.x = l.z = l.y = l.vx = l.vz = l.vy = l.spin = l.vs = 0
      puffs.length = 0
    },
    tick(dt: number) {
      for (const l of loose) {
        l.vx += (-3.2 * l.x - 2.1 * l.vx) * dt
        l.vz += (-3.2 * l.z - 2.1 * l.vz) * dt
        l.vy += (-46 * l.y - 3.4 * l.vy) * dt
        l.vs += (-5 * l.spin - 1.7 * l.vs) * dt
        l.x += l.vx * dt
        l.z += l.vz * dt
        l.y += l.vy * dt
        l.spin += l.vs * dt
      }
      for (let i = puffs.length; i--;) {
        const p = puffs[i]!
        p.age += dt
        if (p.age > p.life) {
          puffs.splice(i, 1)
          continue
        }
        if (p.age < 0) continue
        const drag = Math.exp(-3.3 * dt)
        p.vx *= drag
        p.vz *= drag
        p.x += p.vx * dt
        p.z += p.vz * dt
        p.y += 0.22 * dt
      }
    },
    draw(eye: T.Vector3) {
      const t = lake.time
      items.forEach((f, i) => {
        const l = loose[i]!
        const x = f.x + l.x,
          z = f.z + l.z
        const y = lake.height(x, z),
          e = 0.45
        const dx = (lake.height(x + e, z) - lake.height(x - e, z)) / (2 * e),
          dz = (lake.height(x, z + e) - lake.height(x, z - e)) / (2 * e)
        // Waves on their hidden rods sway sideways, the rest rides the swell.
        const sway = f.free ? 0 : 0.09 * Math.sin(t * 0.9 + f.z * 1.9)
        turn.set(
          (f.free ? dz * 1.6 : -0.12) + 0.16 * l.vz,
          f.turn + l.spin + (f.free ? 0.06 * Math.sin(t * 0.31 + i) : 0),
          -dx * (f.free ? 1.6 : 0.5) - 0.14 * l.vx,
        )
        at.set(x + sway, y * (f.free ? 1 : 1.6) - f.deep + l.y, z)
        const b = bones[i]!
        b.matrix.compose(at, q.setFromEuler(turn), size.setScalar(f.size))
        b.matrixWorldNeedsUpdate = true
      })
      clouds.visible = puffs.length > 0
      if (!puffs.length) return
      clouds.count = puffs.length
      puffs.forEach((p, i) => {
        const u = Math.max(0, p.age / p.life)
        // They face the reader, leaning back a little, and curl up at the end.
        turn.set(-0.5, Math.atan2(eye.x - p.x, eye.z - p.z), 2.1 * u + i)
        const s = p.size * Math.min(1, 7 * u) * (1 + 0.9 * u) * Math.sqrt(Math.max(0, 1 - u ** 3))
        clouds.setMatrixAt(
          i,
          m.compose(at.set(p.x, p.y, p.z), q.setFromEuler(turn), size.setScalar(Math.max(s, 1e-4))),
        )
      })
      clouds.instanceMatrix.needsUpdate = true
    },
    dispose() {
      clouds.geometry.dispose()
      paper.dispose()
    },
  }
}
