import * as T from 'three'
import { sequence } from '../../world/random'
import { picture } from '../../world/detail'
import { den, doorstep, edge, ground, lie, middleX, middleZ, slope } from './ground'
import { air, airCode, grassCode } from './turf'
import type { Field } from './field'

const { sin, cos, sqrt, atan2, PI } = Math
const { clamp, smoothstep } = T.MathUtils

// Nobody misses single blades in the sea, so only the player's own camera draws
// them. The further away a patch is, the fewer blades it needs, if those are broader.
export class Near extends T.LOD {
  constructor(
    private readonly what: T.Mesh,
    private readonly sphere?: T.Sphere,
    private readonly thin?: (share: number) => void,
  ) {
    super()
    this.add(what)
  }
  override update(camera: T.Camera) {
    this.what.visible = !picture.eye || camera === picture.eye
    if (!this.what.visible || !this.sphere || !this.thin) return
    const e = camera.matrixWorld.elements,
      { center, radius } = this.sphere
    const away = Math.hypot(center.x - e[12]!, center.y - e[13]!, center.z - e[14]!) - 0.6 * radius
    // Pixels in a metre of hill.
    const scale = (camera.projectionMatrix.elements[5]! * picture.height) / (2 * Math.max(1, away))
    this.thin(clamp((scale - 14) / 130, 0.16, 1))
  }
}

const blades = 5
// One tuft: a few blades of two bends each, thin at the tip.
function tuft(seed: number) {
  const r = sequence(seed)
  const at: number[] = [],
    own: number[] = [],
    index: number[] = []
  for (let b = 0; b < blades; b++) {
    const a = r() * 2 * PI,
      d = 0.02 + 0.085 * sqrt(r())
    const mine = [d * cos(a), d * sin(a), 0.58 + 0.62 * r(), r()]
    const base = at.length / 3
    for (const [t, w] of [
      [0, 0.3],
      [0.46, 1],
    ] as const)
      for (const s of [-1, 1]) {
        at.push(s * w, t, 0)
        own.push(...mine)
      }
    at.push(0, 1, 0)
    own.push(...mine)
    index.push(base, base + 1, base + 3, base, base + 3, base + 2, base + 2, base + 3, base + 4)
  }
  return { at, own, index }
}

// Each patch has a material of its own, for the breadth of its blades. They share one program.
function cloth(thick: { value: number }) {
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide })
  m.name = 'Grass'
  m.customProgramCacheKey = () => 'hare-grass'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, air, { thick })
    s.vertexShader =
      `attribute vec4 own, foot, way;
uniform float thick;
varying vec3 stalk; varying vec2 bed; varying float fold;
${airCode}
` +
      s.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
  // Blades are lit like the ground they stand on, and so melt into it.
  vec3 objectNormal = normalize(vec3(-way.y, 1., -way.z));`,
        )
        .replace(
          '#include <begin_vertex>',
          `
  vec2 s = stream(foot.xz);
  float wave = gust(s);
  float t = position.y, tall = foot.w * own.z;
  float a = way.x + (own.w - .5) * .9 + .12 * sin(clock * 2.3 + own.w * 40. + foot.x * 3.);
  vec2 d = vec2(sin(a), cos(a));
  float bend = .72 + .38 * wave + .08 * sin(clock * 3.1 + way.w * 30.);
  vec3 up = objectNormal, along = normalize(vec3(d.x, dot(d, way.yz), d.y));
  vec3 transformed = vec3(foot.x + own.x, foot.y + dot(own.xy, way.yz), foot.z + own.y);
  transformed += tall * (up * (t - .5 * bend * t * t) + along * bend * (.45 * t + .55 * t * t));
  vec3 look = normalize(cameraPosition - transformed);
  vec3 side = normalize(cross(along * .8 + up * .4, look));
  transformed += side * position.x * (1. - .92 * t) * .0072 * thick * (1. + .6 * own.w);
  stalk = vec3(t, wave, own.w);
  bed = foot.xz;
  fold = position.x;`,
        )
    s.fragmentShader =
      `varying vec3 stalk; varying vec2 bed; varying float fold;
uniform float thick;
${airCode}${grassCode}
` +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
  vec3 c = meadow(bed, stream(bed), stalk.y);
  // Close by, every blade is its own. From far away only the strokes of the wind remain.
  float far = clamp((thick - 1.) / 1.3, 0., 1.);
  float own_ = mix(.6, 1.36 + .5 * stalk.y, stalk.x) * (.82 + .42 * stalk.z) * (1. + .16 * fold);
  diffuseColor.rgb = c * mix(own_, .98 + .3 * stalk.y, .72 * far);`,
        )
        // Both sides of a blade are lit alike.
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);')
  }
  return m
}

const sectors = 14
export function grass(root: T.Group, field: Field, software = false) {
  const r = sequence(5150),
    count = software ? 9000 : 104000,
    fringe = software ? 500 : 5200
  const patches = Array.from({ length: sectors * 2 }, () => ({ foot: [] as number[], way: [] as number[] }))
  const plant = (a: number, s: number, foot: number[], way: number[]) => {
    const patch = patches[(Math.floor((a / (2 * PI) + 1) * sectors) % sectors) + (s > 0.62 ? sectors : 0)]!
    patch.foot.push(...foot)
    patch.way.push(...way)
  }
  let n = 0
  for (let guard = 0; n < count && guard < count * 5; guard++) {
    // Even over the ground, but thinner behind the hill, where few ever look.
    let a = r() * 2 * PI
    if (cos(a) < -0.2 && r() < 0.55) a = PI - a
    const far = edge(a),
      s = sqrt(r()) * 1.002
    if (r() > (far / 16.5) ** 2) continue
    const x = middleX + s * far * sin(a),
      z = middleZ + s * far * cos(a)
    if (Math.abs(x - den.x) < den.wide - 0.1 && doorstep(x, z) > -0.1 && doorstep(x, z) < 0.45) continue
    const tall = field.tall(x, z)
    if (tall < 0.3 || r() > tall * 1.2) continue
    const [gx, gz] = slope(x, z),
      [dx, dz] = lie(x, z)
    const rank = 0.5 + 0.5 * sin(x * 0.83 + 1.7 * sin(z * 0.61)) * sin(z * 0.92 + 0.8)
    const length = (0.13 + 0.07 * rank + 0.07 * r() + 0.12 * smoothstep(s, 0.94, 1)) * (0.28 + 0.72 * tall)
    plant(a, s, [x, ground(x, z) - 0.02, z, length], [atan2(dx, dz) + (r() - 0.5) * 0.7, gx, gz, r()])
    n++
  }
  // The rim of the turf hangs over the cliff.
  for (let i = 0; i < fringe; i++) {
    let a = r() * 2 * PI
    if (cos(a) < -0.1 && r() < 0.5) a = PI - a
    const far = edge(a) + 0.02 + 0.12 * r()
    const x = middleX + far * sin(a),
      z = middleZ + far * cos(a)
    const steep = -0.9 - 2.4 * r()
    plant(
      a,
      1,
      [x, ground(x, z) - 0.03 - 0.12 * r(), z, 0.24 + 0.24 * r() ** 2],
      [a + (r() - 0.5) * 1.1, steep * sin(a), steep * cos(a), r()],
    )
  }
  // And over the mouth of the burrow.
  for (let i = 0; i < (software ? 120 : 430); i++) {
    const x = den.x + (r() * 2 - 1) * (den.wide + 0.25),
      z = den.z - 0.16 * ((x - den.x) / 1.5) ** 2 - 0.1 + 0.13 * r()
    const y = ground(x, Math.min(z, den.z - 0.16 * ((x - den.x) / 1.5) ** 2 - 0.08)) - 0.05 * r()
    plant(0, 1, [x, y, z, 0.17 + 0.17 * r() ** 2], [(r() - 0.5) * 1.3, 0, -0.5 - 1.8 * r(), r()])
  }
  const { at, own, index } = tuft(31)
  // From far away only the first ones of a patch are drawn, so mix them well.
  for (const { foot, way } of patches)
    for (let i = foot.length / 4 - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1))
      for (const list of [foot, way])
        for (let k = 0; k < 4; k++) {
          const keep = list[i * 4 + k]!
          list[i * 4 + k] = list[j * 4 + k]!
          list[j * 4 + k] = keep
        }
    }
  for (const { foot, way } of patches) {
    const size = foot.length / 4
    if (!size) continue
    const g = new T.InstancedBufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
    g.setAttribute('own', new T.Float32BufferAttribute(own, 4))
    g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(at.length), 3))
    g.setAttribute('foot', new T.InstancedBufferAttribute(new Float32Array(foot), 4))
    g.setAttribute('way', new T.InstancedBufferAttribute(new Float32Array(way), 4))
    g.setIndex(index)
    g.instanceCount = size
    const box = new T.Box3()
    const p = new T.Vector3()
    for (let i = 0; i < size; i++) box.expandByPoint(p.fromArray(foot, i * 4))
    g.boundingSphere = box.getBoundingSphere(new T.Sphere())
    g.boundingSphere.radius += 0.5
    const thick = { value: 1 }
    const mesh = new T.Mesh(g, cloth(thick))
    mesh.name = 'Grass'
    mesh.receiveShadow = true
    mesh.raycast = () => {}
    root.add(
      new Near(mesh, g.boundingSphere, (k) => {
        if (software) return
        g.instanceCount = Math.ceil(size * k)
        thick.value = 1 / k ** 0.62
      }),
    )
  }
}
