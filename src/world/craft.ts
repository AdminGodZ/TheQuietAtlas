import { weathered } from './materials'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const { sin, cos, PI, sqrt, pow } = Math
export const tau = PI * 2
export type Point = [number, number, number]
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export function sequence(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

// Tileable value noise, reused for the pigments and fine relief of the materials.
function grain(wood: boolean) {
  const size = 512,
    rand = sequence(779),
    bytes = new Uint8Array(size * size * 4)
  const noise = Float32Array.from({ length: 256 * 256 }, () => rand() - 0.5)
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
  for (let i = 0; i < size * size; i++) {
    const x = (i % size) / size,
      y = Math.floor(i / size) / size
    const n = layer(x, y, 5) + 0.48 * layer(x, y, 14) + 0.25 * layer(x, y, 38)
    const u = y + 0.06 * n + 0.012 * sin(x * tau * 2)
    const t = wood
      ? 0.52 * layer(x, u, 4, 54) + 0.36 * layer(x, u, 10, 167) + 0.12 * sin(u * 145 * tau) + 0.1 * n
      : 0.4 * n + 0.37 * layer(x, y, 64) + 0.29 * layer(x, y, 149)
    const b = Math.max(30, Math.min(255, 187 + 155 * t + 42 * (rand() - 0.5)))
    bytes.set([b, b, b, 255], i * 4)
  }
  const texture = new T.DataTexture(bytes, size, size)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = T.LinearMipMapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

const wood = grain(true),
  rock = grain(false)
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
type Batch = { p: number[]; n: number[]; c: number[]; uv: number[]; idx: number[] }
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
const axes = new T.Euler()
const unit: Point = [1, 1, 1]

// Bake the parts of each rigid object into one indexed mesh per surface.
// Hinges, shutters, lamps, etc. have their own local coordinate systems.
export class Craft {
  readonly root = new T.Group()
  private batches = new Map<Surface, Batch>()
  constructor(parent: T.Object3D, name: string, origin: Point = [0, 0, 0]) {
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
    if (!this.batches.has(m)) this.batches.set(m, { p: [], n: [], c: [], uv: [], idx: [] })
    const out = this.batches.get(m)!
    const tint = new T.Color(color)
    const base = out.p.length / 3
    xform.compose(
      a.set(...position),
      rotation instanceof T.Quaternion ? rotation : q.setFromEuler(axes.set(...rotation)),
      b.set(...scale),
    )
    nform.getNormalMatrix(xform)
    const pos = g.getAttribute('position'),
      normal = g.getAttribute('normal'),
      uv = g.getAttribute('uv'),
      rgb = g.getAttribute('color')
    for (let i = 0; i < pos.count; i++) {
      a.fromBufferAttribute(pos, i).applyMatrix4(xform)
      b.fromBufferAttribute(normal, i).applyNormalMatrix(nform)
      out.p.push(a.x, a.y, a.z)
      out.n.push(b.x, b.y, b.z)
      if (rgb) out.c.push(tint.r * rgb.getX(i), tint.g * rgb.getY(i), tint.b * rgb.getZ(i))
      else out.c.push(tint.r, tint.g, tint.b)
      if (uv) out.uv.push(uv.getX(i), uv.getY(i))
      else out.uv.push(a.x + a.z, a.y + a.z * 0.3)
    }
    const index = g.index
    for (let i = 0, count = index?.count ?? pos.count; i < count; i++)
      out.idx.push(base + (index ? index.getX(i) : i))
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
    const g = r === r2 && segments === 12 ? cylinder : new T.CylinderGeometry(r2 / r, 1, 1, segments)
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
    for (const [material, d] of this.batches) {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(d.p, 3))
      g.setAttribute('normal', new T.Float32BufferAttribute(d.n, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(d.c, 3))
      g.setAttribute('uv', new T.Float32BufferAttribute(d.uv, 2))
      g.setIndex(d.idx)
      const mesh = new T.Mesh(g, material)
      mesh.castShadow = mesh.receiveShadow = material !== mat.glow
      this.root.add(mesh)
    }
    this.batches.clear()
    return this.root
  }
}

export const panel = (positions: number[], indices: number[], tex?: number[]) => {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  if (tex) geo.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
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
export const posts = [-4.65, -2.79, -0.93, 0.93, 2.79, 4.65]
export const pattern = [true, false, true, false, false, true]
