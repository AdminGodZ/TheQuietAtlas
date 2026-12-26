import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { clock } from './air'
import { places } from './places'
import site from './layout.json' with { type: 'json' }

type Point = [number, number, number]
// A point on a house, in the measures of that house.
function wall(id: string, x: number, y: number, z: number) {
  const h = site.houses.find((s) => s.id === id)!
  return new T.Vector3(x, y, z)
    .applyAxisAngle(new T.Vector3(0, 1, 0), h.turn)
    .add(new T.Vector3(...(h.at as Point)))
}
const { at, tall } = places.tower
const gallery = (x: number, z: number) => new T.Vector3(at[0] + x, at[1] + tall - 0.36, at[2] + z)
// From the lighthouse down through the whole village.
const lines = [
  { from: gallery(-1.12, 0.35), to: wall('Marigold', 1.27, 4.55, 1.5), sag: 1.5 },
  { from: gallery(0.1, 1.15), to: wall('Sky', 0, 3.7, 1.14), sag: 0.7 },
  { from: wall('Marigold', -1.27, 5.0, 1.5), to: wall('Cobalt', 1.32, 5.1, 1.5), sag: 0.85 },
  { from: wall('Cobalt', -1.32, 5.1, 1.5), to: wall('Raspberry', 1.4, 4.6, 1.5), sag: 0.24 },
  { from: wall('Raspberry', -1.4, 4.6, 1.5), to: wall('Gatehouse', 1.3, 3.2, 1.2), sag: 0.6 },
  { from: wall('Cobalt', 1.32, 3.1, 1.52), to: wall('Pistachio', -1.2, 1.86, -1.05), sag: 0.7, paper: true },
  { from: wall('Raspberry', -0.4, 2.62, 1.52), to: new T.Vector3(-4.9, 3.5, 6.45), sag: 0.45, paper: true },
]
const cloth = [0xe93a50, 0xf6c64a, 0x3f86d0, 0xfff6e2, 0x43a07a, 0xf07b8e]
const paper = [0xffa24a, 0xff6f61, 0xffd15c, 0xff8fa3, 0x9fd8c6]

// Pennants and paper lanterns, all in one piece. They unfold one after another
// along their strings.
export function bunting(root: T.Group) {
  const p: number[] = [],
    c: number[] = [],
    pin: number[] = [],
    hang: number[] = []
  const tone = new T.Color()
  const put = (v: T.Vector3, from: T.Vector3, order: number, glow: number, hex: number, shade = 1) => {
    p.push(v.x, v.y, v.z)
    pin.push(from.x, from.y, from.z, order)
    hang.push(from.y - v.y, glow)
    tone.setHex(hex).multiplyScalar(shade)
    c.push(tone.r, tone.g, tone.b)
  }
  const a = new T.Vector3(),
    b = new T.Vector3(),
    down = new T.Vector3()
  const order = (v: T.Vector3) => Math.min(0.92, Math.hypot(v.x - at[0], v.z - at[2]) / 26)
  for (const [n, line] of lines.entries()) {
    const long = line.from.distanceTo(line.to)
    const spot = (f: number, target: T.Vector3) => {
      target.lerpVectors(line.from, line.to, f)
      target.y -= line.sag * 4 * f * (1 - f)
      return target
    }
    const steps = Math.ceil(long / 0.18)
    for (let i = 0; i < steps; i++) {
      // Three sides are enough for a string.
      spot(i / steps, a)
      spot((i + 1) / steps, b)
      for (let k = 0; k < 3; k++) {
        const q = (j: number, v: T.Vector3) =>
          v.clone().add(down.set(0, Math.cos(j * 2.094) * 0.012, Math.sin(j * 2.094) * 0.012))
        const [e, f, g, h] = [q(k, a), q(k + 1, a), q(k, b), q(k + 1, b)]
        for (const v of [e, g, f, f, g, h]) put(v, v === e || v === f ? a : b, order(a), 0, 0xe4d3ae)
      }
    }
    const gap = line.paper ? 0.78 : 0.34
    const count = Math.floor((long - 0.3) / gap)
    for (let i = 0; i < count; i++) {
      const f = (0.15 + gap * (i + 0.5)) / long
      spot(f, a)
      const o = order(a)
      if (!line.paper) {
        const half = 0.115 / long
        const left = spot(f - half, new T.Vector3()),
          right = spot(f + half, new T.Vector3())
        const point = a.clone().setY(a.y - 0.34)
        const hex = cloth[(i + n * 2) % cloth.length]!
        put(left, left, o, 0, hex)
        put(point, a, o, 0, hex, 0.94)
        put(right, right, o, 0, hex)
        continue
      }
      // A paper lantern: ribs, a dark ring above and below, and a light inside.
      const hex = paper[(i + n) % paper.length]!
      const wide = 16,
        rows = 14,
        r = 0.17 + 0.03 * ((i * 7) % 3)
      const at = (j: number, k: number) => {
        const u = j / rows,
          w = (k / wide) * Math.PI * 2
        const rib = 1 + 0.05 * Math.cos(u * Math.PI * 12)
        const q = r * (0.36 + 0.64 * Math.sin(Math.PI * u) ** 0.7) * rib
        return new T.Vector3(a.x + Math.cos(w) * q, a.y - 0.1 - u * r * 1.9, a.z + Math.sin(w) * q)
      }
      for (let j = 0; j < rows; j++)
        for (let k = 0; k < wide; k++) {
          const end = j === 0 || j === rows - 1
          for (const v of [
            at(j, k),
            at(j, k + 1),
            at(j + 1, k),
            at(j + 1, k),
            at(j, k + 1),
            at(j + 1, k + 1),
          ])
            put(v, a, o, end ? 0 : 1, end ? 0x5a4038 : hex)
        }
    }
  }
  const loose = new T.BufferGeometry()
  loose.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  loose.setAttribute('color', new T.Float32BufferAttribute(c, 3))
  loose.setAttribute('pin', new T.Float32BufferAttribute(pin, 4))
  loose.setAttribute('hang', new T.Float32BufferAttribute(hang, 2))
  // Shared corners make the paper round instead of folded.
  const g = mergeVertices(loose, 1e-4)
  g.computeVertexNormals()
  const raised = { value: 0 }
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: T.DoubleSide })
  m.name = 'Bunting'
  m.envMapIntensity = 0.8
  m.customProgramCacheKey = () => 'unseen-bunting'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { clock, raised })
    s.vertexShader = `attribute vec4 pin;attribute vec2 hang;
uniform float clock,raised;varying float glow;
${s.vertexShader.replace(
  '#include <begin_vertex>',
  `float open=clamp((raised*1.12-pin.w)/.1,0.,1.);
  open=open*(1.+.5*sin(3.1416*open)*(1.-open));
  vec3 transformed=mix(pin.xyz,position,open);
  float air=sin(clock*2.1+pin.x*1.7+pin.z)+.5*sin(clock*3.7+pin.x*4.1);
  transformed+=vec3(.12,0.,.3)*air*hang.x*mix(1.,.35,hang.y);
  glow=hang.y*open;`,
)}`
    s.fragmentShader = `varying float glow;
${s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*glow*.85;\n#include <opaque_fragment>')}`
  }
  const mesh = new T.Mesh(g, m)
  mesh.name = 'Bunting'
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.raycast = () => {}
  root.add(mesh)
  return (f: number) => {
    raised.value = f
    mesh.visible = f > 0
  }
}
