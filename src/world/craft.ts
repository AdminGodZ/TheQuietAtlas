import { weathered } from './materials'
import { copying, repeated, type Copies } from './repeated'
import * as T from 'three'
import { smooth } from './normals'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const { sin, cos, PI, sqrt, pow } = Math
export const tau = PI * 2
export type Point = [number, number, number]
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export function sequence(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

// Tileable value noise, reused for the pigments and fine relief of the materials.
function grains() {
  const size = 512,
    rand = sequence(779),
    timber = new Uint8Array(size * size * 4),
    stone = new Uint8Array(size * size * 4)
  const noise = new Float32Array(256 * 256)
  for (let i = 0; i < noise.length; i++) noise[i] = rand() - 0.5
  const sample = (x: number, y: number) => noise[(x & 255) + ((y & 255) << 8)]!
  function layer(x: number, y: number, f: number, g = f) {
    x *= f
    y *= g
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      t = y - j
    const l = (a: number, b: number, k: number) => a + (b - a) * k * k * (3 - 2 * k)
    return l(
      l(sample(i % f, j % g), sample((i + 1) % f, j % g), u),
      l(sample(i % f, (j + 1) % g), sample((i + 1) % f, (j + 1) % g), u),
      t,
    )
  }
  function write(bytes: Uint8Array, i: number, t: number, speckle: number) {
    const b = Math.max(30, Math.min(255, 187 + 155 * t + speckle))
    bytes[i] = bytes[i + 1] = bytes[i + 2] = b
    bytes[i + 3] = 255
  }
  // Both finishes use the same seed, base noise and fine speckle.
  for (let i = 0; i < size * size; i++) {
    const x = (i % size) / size,
      y = Math.floor(i / size) / size
    const n = layer(x, y, 5) + 0.48 * layer(x, y, 14) + 0.25 * layer(x, y, 38)
    const u = y + 0.06 * n + 0.012 * sin(x * tau * 2)
    const rings = 0.52 * layer(x, u, 4, 54) + 0.36 * layer(x, u, 10, 167) + 0.12 * sin(u * 145 * tau) + 0.1 * n
    const speckle = 42 * (rand() - 0.5)
    write(timber, i * 4, rings, speckle)
    write(stone, i * 4, 0.4 * n + 0.37 * layer(x, y, 64) + 0.29 * layer(x, y, 149), speckle)
  }
  function grain(bytes: Uint8Array) {
    const texture = new T.DataTexture(bytes, size, size)
    texture.wrapS = texture.wrapT = T.RepeatWrapping
    texture.generateMipmaps = true
    texture.minFilter = T.LinearMipMapLinearFilter
    texture.magFilter = T.LinearFilter
    texture.anisotropy = 4
    texture.needsUpdate = true
    return texture
  }
  return { wood: grain(timber), rock: grain(stone) }
}

const { wood, rock } = grains()
function finish(settings: T.MeshStandardMaterialParameters = {}) {
  return new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.83, ...settings })
}
export const mat = {
  wood: weathered('timber', { map: wood, bumpMap: wood, bumpScale: 0.29 }),
  slate: weathered('slate', { map: rock, bumpMap: rock, bumpScale: 0.33, roughness: 0.67 }),
  stone: weathered('masonry', { map: rock, bumpMap: rock, bumpScale: 0.39 }),
  paint: finish(),
  gold: weathered('metal', { metalness: 0.42, roughness: 0.31 }),
  copper: weathered('copper', { bumpMap: rock, bumpScale: 0.13 }),
  bark: weathered('bark', { map: wood, bumpMap: wood, bumpScale: 0.41 }),
  canopy: weathered('canopy', { side: T.DoubleSide }),
  blossom: weathered('blossom', { side: T.DoubleSide }),
  fur: weathered('fur', { side: T.DoubleSide }),
  leaf: weathered('moss', { side: T.DoubleSide, roughness: 0.97 }),
  glow: new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }),
}
export type Surface = T.Material

// Growing typed arrays. Plain arrays of numbers take twice the memory, several
// times as long to fill, and a second pass to convert.
class Batch {
  p = new Float32Array(1536)
  n = new Float32Array(1536)
  c = new Float32Array(1536)
  uv = new Float32Array(1024)
  idx = new Uint32Array(2048)
  vertices = 0
  indices = 0
  reserve(vertices: number, indices: number) {
    const v = this.vertices + vertices,
      i = this.indices + indices
    if (v * 3 > this.p.length) {
      const room = Math.max(v, this.vertices * 2)
      const grow = (from: Float32Array, size: number) => {
        const to = new Float32Array(room * size)
        to.set(from)
        return to
      }
      this.p = grow(this.p, 3) as typeof this.p
      this.n = grow(this.n, 3) as typeof this.n
      this.c = grow(this.c, 3) as typeof this.c
      this.uv = grow(this.uv, 2) as typeof this.uv
    }
    if (i > this.idx.length) {
      const to = new Uint32Array(Math.max(i, this.indices * 2))
      to.set(this.idx)
      this.idx = to
    }
  }
}
// The plain numbers of an attribute. Nearly every shape stores them as such.
type Attribute = T.BufferAttribute | T.InterleavedBufferAttribute
function values(attribute: Attribute) {
  if ('array' in attribute && attribute.array instanceof Float32Array && !('data' in attribute))
    return attribute.array
  const { count, itemSize } = attribute
  const all = new Float64Array(count * itemSize)
  for (let i = 0; i < all.length; i++)
    all[i] = attribute.getComponent(Math.floor(i / itemSize), i % itemSize)
  return all
}
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 12, 8)
const q = new T.Quaternion(),
  up = v(0, 1, 0)
const a = v(),
  b = v(),
  xform = new T.Matrix4(),
  nform = new T.Matrix3()
const bevel = new RoundedBoxGeometry(1, 1, 1, 1, 0.055)
const cylinder = new T.CylinderGeometry(1, 1, 1, 12)
const cones = new Map<string, T.CylinderGeometry>()
// Stems and spokes share a handful of proportions.
function cone(ratio: number, segments: number) {
  ratio = Math.round(ratio * 1e12) / 1e12
  const key = ratio + ' ' + segments
  let g = cones.get(key)
  if (!g) {
    if (cones.size > 400) cones.clear()
    cones.set(key, (g = new T.CylinderGeometry(ratio, 1, 1, segments)))
  }
  return g
}
const axes = new T.Euler()
const unit: Point = [1, 1, 1]
const shade = new T.Color()

// Bake the parts of each rigid object into one indexed mesh per surface.
// Hinges, shutters, lamps, etc. have their own local coordinate systems.
export class Craft {
  readonly root = new T.Group()
  private batches = new Map<Surface, Batch>()
  private copies = new Map<Surface, Map<T.BufferGeometry, Copies>>()
  // Dense planting repeats a few small shapes. Let it draw them as copies rather
  // than bake them. Only for surfaces that do not use texture coordinates.
  constructor(
    parent: T.Object3D,
    name: string,
    origin: Point = [0, 0, 0],
    private repeats = false,
  ) {
    this.root.name = name
    this.root.position.set(...origin)
    parent.add(this.root)
  }
  part(
    g: T.BufferGeometry,
    position: Point,
    scale: Point,
    color: T.ColorRepresentation,
    m: Surface = mat.paint,
    rotation: Point | T.Quaternion = [0, 0, 0],
  ) {
    const tint = shade.set(color)
    xform.compose(
      a.set(...position),
      rotation instanceof T.Quaternion ? rotation : q.setFromEuler(axes.set(...rotation)),
      b.set(...scale),
    )
    if (this.repeats && copying.allowed) {
      let shapes = this.copies.get(m)
      if (!shapes) this.copies.set(m, (shapes = new Map()))
      let copies = shapes.get(g)
      if (!copies) shapes.set(g, (copies = { poses: [], tints: [] }))
      copies.poses.push(...xform.elements)
      copies.tints.push(tint.r, tint.g, tint.b)
      return
    }
    let out = this.batches.get(m)
    if (!out) this.batches.set(m, (out = new Batch()))
    nform.getNormalMatrix(xform)
    const count = g.getAttribute('position').count,
      pos = values(g.getAttribute('position')),
      normal = values(g.getAttribute('normal')),
      uv = g.hasAttribute('uv') ? values(g.getAttribute('uv')) : undefined,
      rgb = g.hasAttribute('color') ? values(g.getAttribute('color')) : undefined,
      colors = rgb ? g.getAttribute('color').itemSize : 0,
      index = g.index,
      corners = index?.count ?? count
    out.reserve(count, corners)
    const { p, n, c, uv: st, idx, vertices: base } = out
    const [m0, m1, m2, , m4, m5, m6, , m8, m9, m10, , m12, m13, m14] = xform.elements
    const [n0, n1, n2, n3, n4, n5, n6, n7, n8] = nform.elements
    const { r, g: green, b: blue } = tint
    for (let i = 0; i < count; i++) {
      const i3 = i * 3,
        o3 = (base + i) * 3,
        o2 = (base + i) * 2
      const x = pos[i3]!,
        y = pos[i3 + 1]!,
        z = pos[i3 + 2]!
      const px = m0 * x + m4 * y + m8 * z + m12,
        py = m1 * x + m5 * y + m9 * z + m13,
        pz = m2 * x + m6 * y + m10 * z + m14
      p[o3] = px
      p[o3 + 1] = py
      p[o3 + 2] = pz
      const u = normal[i3]!,
        v = normal[i3 + 1]!,
        w = normal[i3 + 2]!
      const nx = n0 * u + n3 * v + n6 * w,
        ny = n1 * u + n4 * v + n7 * w,
        nz = n2 * u + n5 * v + n8 * w
      const unit = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1)
      n[o3] = nx * unit
      n[o3 + 1] = ny * unit
      n[o3 + 2] = nz * unit
      const k = i * colors
      c[o3] = rgb ? r * rgb[k]! : r
      c[o3 + 1] = rgb ? green * rgb[k + 1]! : green
      c[o3 + 2] = rgb ? blue * rgb[k + 2]! : blue
      st[o2] = uv ? uv[i * 2]! : px + pz
      st[o2 + 1] = uv ? uv[i * 2 + 1]! : py + pz * 0.3
    }
    const order = index?.array
    for (let i = 0; i < corners; i++) idx[out.indices + i] = base + (order ? order[i]! : i)
    out.vertices += count
    out.indices += corners
  }
  box(
    p: Point,
    size: Point,
    c: T.ColorRepresentation,
    m: Surface = mat.wood,
    r: Point = [0, 0, 0],
    round = false,
  ) {
    this.part(round ? bevel : cube, p, size, c, m, r)
  }
  ball(p: Point, size: Point, c: T.ColorRepresentation, m: Surface = mat.paint, r: Point = [0, 0, 0]) {
    this.part(sphere, p, size, c, m, r)
  }
  rod(
    start: Point,
    end: Point,
    r: number,
    c: T.ColorRepresentation,
    m: Surface = mat.gold,
    r2 = r,
    segments = 12,
  ) {
    const dir = v(...end).sub(v(...start)),
      length = dir.length()
    const center = v(...start)
      .lerp(v(...end), 0.5)
      .toArray()
    const g = r === r2 && segments === 12 ? cylinder : cone(r2 / r, segments)
    this.part(g, center, [r, length, r], c, m, q.setFromUnitVectors(up, dir.normalize()))
  }
  ring(
    p: Point,
    r: number,
    tube: number,
    c: T.ColorRepresentation,
    m: Surface = mat.gold,
    rotation: Point = [0, 0, 0],
    arc = tau,
  ) {
    this.part(
      new T.TorusGeometry(r, tube, 7, Math.max(18, Math.ceil(r * 60)), arc),
      p,
      unit,
      c,
      m,
      rotation,
    )
  }
  line(points: Point[], r: number, c: T.ColorRepresentation, m: Surface = mat.paint, steps = 16) {
    const path = new T.CatmullRomCurve3(points.map((pt) => v(...pt)))
    this.part(new T.TubeGeometry(path, steps, r, 6), [0, 0, 0], unit, c, m)
  }
  build() {
    const add = (mesh: T.Mesh, material: Surface) => {
      mesh.castShadow = mesh.receiveShadow = material !== mat.glow
      this.root.add(mesh)
    }
    for (const [material, d] of this.batches) {
      const g = new T.BufferGeometry()
      const attribute = (from: Float32Array, size: number) =>
        new T.BufferAttribute(from.slice(0, d.vertices * size), size)
      g.setAttribute('position', attribute(d.p, 3))
      g.setAttribute('normal', attribute(d.n, 3))
      g.setAttribute('color', attribute(d.c, 3))
      g.setAttribute('uv', attribute(d.uv, 2))
      const index = d.idx.subarray(0, d.indices)
      g.setIndex(new T.BufferAttribute(d.vertices > 65535 ? index.slice() : new Uint16Array(index), 1))
      add(new T.Mesh(g, material), material)
    }
    for (const [material, shapes] of this.copies)
      for (const [shape, copies] of shapes) add(repeated(shape, material, copies), material)
    this.copies.clear()
    this.batches.clear()
    return this.root
  }
}

export const panel = (positions: number[], indices: number[], tex?: number[]) => {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  if (tex) geo.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  geo.setIndex(indices)
  smooth(geo)
  return geo
}

const glowTexture = () => {
  const data = new Uint8Array(64 * 64 * 4)
  for (let i = 0; i < 64 * 64; i++) {
    const d = Math.hypot((i % 64) - 31.5, Math.floor(i / 64) - 31.5) / 32
    data.set([255, 255, 255, Math.round(255 * Math.pow(Math.max(0, 1 - d), 3))], 4 * i)
  }
  const texture = new T.DataTexture(data, 64, 64)
  texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}
const halo = glowTexture()
export function radiance(parent: T.Object3D, p: Point, size: number, color: number, opacity: number) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: halo,
      color,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      opacity,
      toneMapped: false,
    }),
  )
  s.position.set(...p)
  s.scale.setScalar(size)
  parent.add(s)
  return s
}
export function action<O extends T.Object3D>(root: O, key: string, label: string) {
  root.userData.action = key
  root.userData.label = label
  return root
}
export const brass = 0xc18946,
  iron = 0x363237,
  oak = 0x815032
