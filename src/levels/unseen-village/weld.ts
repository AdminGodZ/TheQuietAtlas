import * as T from 'three'

// One village is made of hundreds of small meshes. Here they become a single
// cloud of corners that never moves, with a list of what belongs to which house
// and which material. Everything that needs the village draws from this cloud.
export interface Run {
  lot: number
  material: T.MeshStandardMaterial
  first: number
  count: number
}
export interface Weld {
  geometry: T.BufferGeometry
  runs: Run[]
}
const film = new Set(['Snow', 'Ice', 'Stream'])
export const solid = (name: string) => !film.has(name)

// How textures look from so far away that only their colour is left.
const colours: Record<string, number> = {
  Brick: 0xb5694f,
  Ashlar: 0xd9cdbf,
  Carved: 0x8a5c3c,
  Plaster: 0xf4efe6,
  Boards: 0xb59572,
  Verdigris: 0x6fb3a0,
  Brass: 0xc89a4a,
  Wrought: 0x33363f,
  Pane: 0x5d7390,
  Rock: 0xc9a99c,
}
export function weld(roots: T.Object3D[], use = solid, textured = false): Weld {
  const parts: { mesh: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>; lot: number }[] = []
  let corners = 0,
    faces = 0
  roots.forEach((root, lot) => {
    root.updateWorldMatrix(true, true)
    root.traverse((o) => {
      // A coat has no corners yet while its hair is still growing.
      if (!(o instanceof T.Mesh) || !o.geometry.attributes.position || !use(o.material.name)) return
      parts.push({ mesh: o, lot })
      corners += o.geometry.attributes.position.count
      faces += o.geometry.index!.count
    })
  })
  const at = new Float32Array(corners * 3),
    up = new Int8Array(corners * 4),
    tone = new Uint8Array(corners * 4),
    far = new Uint8Array(corners * 4),
    uv = new Float32Array(textured ? corners * 2 : 0),
    index = new Uint32Array(faces)
  const p = new T.Vector3(),
    n = new T.Vector3(),
    c = new T.Color(),
    whole = new T.Color(),
    turn = new T.Matrix3()
  const runs: Run[] = []
  let i = 0,
    k = 0
  for (const { mesh, lot } of parts) {
    const { position, normal, color, uv: map } = mesh.geometry.attributes as Record<string, T.BufferAttribute>
    const { material } = mesh
    turn.getNormalMatrix(mesh.matrixWorld)
    whole.set(colours[material.name] ?? 0xffffff)
    if (!(material.name in colours)) whole.copy(material.color)
    const start = i
    // Light comes through a window.
    const pane = material.name === 'Pane' ? 64 : 0
    for (let j = 0; j < position!.count; j++, i++) {
      p.fromBufferAttribute(position!, j)
        .applyMatrix4(mesh.matrixWorld)
        .toArray(at, i * 3)
      if (normal) n.fromBufferAttribute(normal, j).applyMatrix3(turn).normalize().multiplyScalar(127)
      up.set([n.x, n.y, n.z, lot + pane], i * 4)
      if (color) c.fromBufferAttribute(color, j)
      else c.setRGB(1, 1, 1)
      tone.set([c.r * 255, c.g * 255, c.b * 255, 255], i * 4)
      // The tones of a window say who is at home, not what colour it is.
      if (pane) c.setRGB(1, 1, 1)
      c.multiply(whole)
      far.set([c.r * 255, c.g * 255, c.b * 255, 255], i * 4)
      if (textured && map) {
        uv[i * 2] = map.getX(j)
        uv[i * 2 + 1] = map.getY(j)
      }
    }
    const { array, count } = mesh.geometry.index!
    runs.push({ lot, material, first: k, count })
    for (let j = 0; j < count; j++) index[k++] = array[j]! + start
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(at, 3))
  g.setAttribute('face', new T.BufferAttribute(up, 4))
  g.setAttribute('normal', new T.BufferAttribute(up, 4, true))
  g.setAttribute('color', new T.BufferAttribute(tone, 4, true))
  g.setAttribute('far', new T.BufferAttribute(far, 4, true))
  if (textured) g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  g.setIndex(new T.BufferAttribute(index, 1))
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 4, 0), 22)
  return { geometry: g, runs }
}

// The same corners, but only some of the faces, which can be chosen again later.
export function choice({ geometry, runs }: Weld) {
  const own = new T.BufferGeometry()
  for (const [name, a] of Object.entries(geometry.attributes)) own.setAttribute(name, a)
  own.boundingSphere = geometry.boundingSphere
  const all = geometry.index!.array as Uint32Array
  let index: T.BufferAttribute | undefined
  return {
    geometry: own,
    choose(wanted: (run: Run) => boolean) {
      if (!index) {
        const room = runs.reduce((n, r) => n + r.count, 0)
        own.setIndex((index = new T.BufferAttribute(new Uint32Array(room), 1).setUsage(T.DynamicDrawUsage)))
      }
      let n = 0
      for (const run of runs) {
        if (!wanted(run)) continue
        index.array.set(all.subarray(run.first, run.first + run.count), n)
        n += run.count
      }
      own.setDrawRange(0, n)
      index.needsUpdate = true
      return n
    },
  }
}
