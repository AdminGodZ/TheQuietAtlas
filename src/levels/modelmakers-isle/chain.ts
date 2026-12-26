import * as T from 'three'
import layout from './layout.json'
import { nested } from './nest'

// The boat is made fast to a post at the head of the yard. Its chain is a real
// one: it lies on the stones, runs over the edge of the dock, sags, and gets
// stuck when something heavy stands on it.
const links = 46,
  pitch = 0.114
const [px, py, pz] = layout.mooring.post as [number, number, number]
const paving = layout.mooring.ground
const lip = layout.dock.z[0]! + 0.04
const bed = layout.dock.floor + 0.1

/** Keep a link out of the stones: over the yard, in front of the dock wall, above the bed. */
function rest(p: T.Vector3) {
  if (p.z < lip) {
    const sunk = paving - p.y
    if (sunk > 0 && sunk > lip - p.z) p.z = lip
    else if (sunk > 0) p.y = paving
  } else if (p.y < bed) p.y = bed
}

/** All links as one mesh. Each corner remembers its link and its place in it. */
function strand(source: T.Mesh) {
  const one = source.geometry
  source.updateWorldMatrix(true, false)
  const count = one.getAttribute('position').count
  const geometry = new T.BufferGeometry()
  const at = new T.Vector3()
  const straight = new T.Matrix3().getNormalMatrix(source.matrixWorld)
  const shape = { position: new Float32Array(count * 3), normal: new Float32Array(count * 3) }
  for (const [name, a] of Object.entries(one.attributes)) {
    const size = a.itemSize
    const data = new Float32Array(count * links * size)
    for (let i = 0; i < count; i++)
      for (let k = 0; k < size; k++) {
        const v = a.getComponent(i, k)
        for (let l = 0; l < links; l++) data[(l * count + i) * size + k] = v
      }
    geometry.setAttribute(name, new T.BufferAttribute(data, size))
  }
  for (let i = 0; i < count; i++) {
    at.fromBufferAttribute(one.getAttribute('position'), i).applyMatrix4(source.matrixWorld)
    at.toArray(shape.position, i * 3)
    at.fromBufferAttribute(one.getAttribute('normal'), i).applyMatrix3(straight).normalize()
    at.toArray(shape.normal, i * 3)
  }
  const index = one.index!
  const all = new Uint16Array(index.count * links)
  for (let l = 0; l < links; l++)
    for (let i = 0; i < index.count; i++) all[l * index.count + i] = l * count + index.getX(i)
  geometry.setIndex(new T.BufferAttribute(all, 1))
  geometry.boundingSphere = new T.Sphere(new T.Vector3(px, 0, 0), 9)
  return { geometry, shape, count }
}

export function chain(root: T.Object3D, link: T.Object3D, levels: readonly number[]) {
  let source!: T.Mesh
  link.traverse((o) => {
    if (o instanceof T.Mesh) source = o
  })
  const { geometry, shape, count } = strand(source)
  link.removeFromParent()
  const mesh = new T.Mesh(geometry, source.material)
  root.add(mesh)
  nested(mesh, levels)
  const nodes = Array.from({ length: links + 1 }, () => new T.Vector3())
  const past = nodes.map(() => new T.Vector3())
  const top = new T.Vector3(px, py, pz)
  const d = new T.Vector3(),
    up = new T.Vector3(),
    side = new T.Vector3(),
    seen = new T.Vector3()
  // What stands on the chain holds this link at this spot.
  let held = -1,
    free = false,
    awake = 0
  const trap = new T.Vector3()

  function step(end: T.Vector3, rounds: number) {
    nodes.forEach((p, i) => {
      d.subVectors(p, past[i]!).multiplyScalar(0.9)
      past[i]!.copy(p)
      // On the ground a chain does not slide about.
      if (p.y <= paving + 0.002 || p.y <= bed + 0.002) d.multiplyScalar(0.35)
      p.add(d)
      p.y -= 0.006
    })
    for (let k = 0; k < rounds; k++) {
      nodes[0]!.copy(top)
      if (!free) nodes[links]!.copy(end)
      if (held >= 0) nodes[held]!.copy(trap)
      for (let i = 0; i < links; i++) {
        const a = nodes[i]!,
          b = nodes[i + 1]!
        d.subVectors(b, a)
        const long = d.length() || 1e-6
        // A chain can be pushed together, but not pulled apart.
        const off = (long - pitch) / long
        if (off < 0 && off > -0.25) continue
        d.multiplyScalar(off * 0.5)
        a.add(d)
        b.sub(d)
      }
      for (const p of nodes) rest(p)
    }
    nodes[0]!.copy(top)
    if (!free) nodes[links]!.copy(end)
  }

  function draw() {
    const position = geometry.getAttribute('position') as T.BufferAttribute,
      normal = geometry.getAttribute('normal') as T.BufferAttribute
    const p = position.array as Float32Array,
      n = normal.array as Float32Array
    for (let l = 0; l < links; l++) {
      const a = nodes[l]!,
        b = nodes[l + 1]!
      d.subVectors(b, a).normalize()
      side.set(d.z, 0, -d.x)
      if (side.lengthSq() < 0.02) side.set(1, 0, 0)
      side.normalize()
      up.crossVectors(d, side)
      // Every other link stands on its edge, a little askew.
      const roll = (l % 2 ? 1.2 : 0.25) + 0.3 * Math.sin(l * 2.7)
      const c = Math.cos(roll),
        s = Math.sin(roll)
      const mx = (a.x + b.x) / 2,
        my = (a.y + b.y) / 2,
        mz = (a.z + b.z) / 2
      for (let i = 0; i < count; i++) {
        for (const [from, to, x, y, z] of [
          [shape.position, p, mx, my, mz],
          [shape.normal, n, 0, 0, 0],
        ] as const) {
          const u = from[i * 3]! * c - from[i * 3 + 1]! * s,
            v = from[i * 3]! * s + from[i * 3 + 1]! * c,
            w = from[i * 3 + 2]!
          const j = (l * count + i) * 3
          to[j] = x + side.x * u + up.x * v + d.x * w
          to[j + 1] = y + side.y * u + up.y * v + d.y * w
          to[j + 2] = z + side.z * u + up.z * v + d.z * w
        }
      }
    }
    position.needsUpdate = normal.needsUpdate = true
  }

  return {
    /** Lay the chain down afresh. "heavy" is the front edge of what stands on it, if anything does. */
    lay(end: T.Vector3, heavy: number | null, taut: boolean) {
      held = -1
      free = false
      awake = 0
      if (heavy !== null) {
        trap.set(px, paving, heavy)
        const edge = d.set((px + end.x) / 2, paving, lip)
        const reach = trap.distanceTo(edge) + edge.distanceTo(end)
        held = Math.max(1, links - Math.ceil(reach / pitch) - (taut ? 0 : 4))
      }
      nodes.forEach((p, i) => {
        const f = i / links
        const z = pz + (end.z - pz) * f
        p.set(px + (end.x - px) * f + 0.34 * Math.sin(f * 9) * Math.sin(Math.PI * f), 0, z)
        p.y = z < lip ? paving : end.y
        past[i]!.copy(p)
      })
      for (let i = 0; i < 260; i++) step(end, 24)
      seen.copy(end)
      draw()
    },
    /** How far out over the water the chain lets its end go, at the height and in the lane of "end". */
    reach(end: T.Vector3) {
      if (held < 0) return Infinity
      const over = d.set((trap.x + end.x) / 2, paving, lip)
      const rest = (links - held) * pitch - trap.distanceTo(over)
      const down = Math.hypot(paving - end.y, over.x - end.x)
      return lip + Math.sqrt(Math.max(0, rest * rest - down * down))
    },
    /** Follow the boat. */
    pull(end: T.Vector3) {
      if (awake <= 0 && (free || seen.distanceToSquared(end) < 1e-7)) return
      awake--
      seen.copy(end)
      step(end, 24)
      draw()
    },
    /** Something heavy comes to stand on it, or is taken away. */
    hold(heavy: number | null) {
      held = -1
      awake = 150
      if (heavy === null) return
      trap.set(px, paving, heavy)
      // The link that lies nearest is the one that gets caught.
      nodes.forEach((p, i) => {
        if (i && i < links && (held < 0 || p.distanceTo(trap) < nodes[held]!.distanceTo(trap))) held = i
      })
      trap.copy(nodes[held]!).setY(paving)
    },
    /** The skipper casts off. */
    loose() {
      free = true
      held = -1
      awake = 240
    },
    dispose() {
      mesh.removeFromParent()
      geometry.dispose()
    },
  }
}
