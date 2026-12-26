import * as T from 'three'
import { sequence } from '../../world/random'
import { skyTime } from '../../world/materials'
import { ground, share, slope } from './ground'
import type { Field } from './field'

const { sin, cos, PI, sqrt } = Math
// Drifts of poppies: x, z, how far they spread and how many there are.
const drifts = [
  [9.7, 5.0, 0.9, 26],
  [12.6, 4.4, 0.5, 10],
  [3.9, 10.9, 0.8, 22],
  [-6.6, 9.3, 0.9, 24],
  [-10.9, 4.9, 1.0, 24],
  [-7.2, 5.1, 0.6, 10],
  [6.9, 8.0, 0.6, 14],
  [3.4, 5.2, 0.6, 10],
  [-11.6, 1.4, 0.9, 16],
  [10.8, 1.1, 0.7, 12],
  [-2.4, 11.0, 0.5, 9],
] as const
const petals = 4,
  across = 10,
  up = 8,
  bends = 11

// Poppies fold their petals at nightfall. They will open when the sun comes.
export function poppies(root: T.Group, field: Field) {
  const r = sequence(417)
  const foot: number[] = [],
    way: number[] = []
  for (const [x0, z0, wide, count] of drifts)
    for (let i = 0; i < count; i++) {
      const a = r() * 2 * PI,
        d = wide * sqrt(r()) * (0.6 + 0.9 * r())
      const x = x0 + d * cos(a),
        z = z0 + d * sin(a) * 0.8
      if (share(x, z) > 0.97) continue
      if (field.figure(x, z) > -0.12 || field.path(x, z) > -0.12 || field.tall(x, z) < 0.9) continue
      const [gx, gz] = slope(x, z)
      foot.push(x, ground(x, z), z, 0.36 + 0.26 * r())
      way.push(r() * 2 * PI, 0.12 + 0.2 * r(), r(), gx + gz)
    }
  const at: number[] = [],
    kind: number[] = [],
    index: number[] = []
  // The stalk is a thin three-sided tube.
  for (let i = 0; i <= bends; i++)
    for (let j = 0; j < 3; j++) {
      at.push(cos((j / 3) * 2 * PI), 1 - (1 - i / bends) ** 1.7, sin((j / 3) * 2 * PI))
      kind.push(0, 0)
      if (i) {
        const q = i * 3 + j,
          p = i * 3 + ((j + 1) % 3)
        index.push(q - 3, p - 3, p, q - 3, p, q)
      }
    }
  for (let k = 0; k < petals; k++) {
    const first = at.length / 3
    for (let j = 0; j <= up; j++)
      for (let i = 0; i <= across; i++) {
        at.push((i / across) * 2 - 1, j / up, k)
        kind.push(1, k % 2)
        if (i && j) {
          const q = first + j * (across + 1) + i
          index.push(q - across - 2, q - across - 1, q, q - across - 2, q, q - 1)
        }
      }
  }
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(at.length), 3))
  g.setAttribute('kind', new T.Float32BufferAttribute(kind, 2))
  g.setAttribute('foot', new T.InstancedBufferAttribute(new Float32Array(foot), 4))
  g.setAttribute('way', new T.InstancedBufferAttribute(new Float32Array(way), 4))
  g.setIndex(index)
  g.instanceCount = foot.length / 4
  const open = { value: 0 }
  const shape = `
attribute vec2 kind; attribute vec4 foot, way;
uniform float open, clock;
varying vec3 tone; varying vec3 leaf;
vec3 petal(vec2 p, float k, float inner, float wake) {
  float v = p.y, a = k * 1.5708 + p.x * mix(1.12, .92, wake) * (inner > .5 ? .92 : 1.);
  // Shut, the petals lean together into a loose cup, two over two, each with a round
  // and crumpled edge. Open, they make a wide bowl.
  float fold = sin(p.x * 11. + k * 2.1) * .5 + sin(p.x * 19. - k * 1.3) * .3;
  float shut = .5 * pow(max(0., sin(3.1416 * (.05 + .72 * pow(v, .8)))), .62) * (1. - .16 * v * v);
  shut += .035 * fold * v * v + (inner > .5 ? -.05 : .05 * p.x * p.x * v);
  float bowl = .12 + 1.05 * pow(max(0., v), .8);
  float rad = mix(max(.02, shut), bowl, wake);
  float high = mix(v * (inner > .5 ? 1.3 : 1.12) - .42 * pow(abs(p.x), 2.4) * v * v + .03 * fold * v * v, .52 * v * v + .05 * sin(p.x * 9. + k) * v, wake);
  high -= mix(.0, .16, wake) * p.x * p.x * v;
  return vec3(rad * cos(a), high, rad * sin(a));
}
`
  const bend = `
  float wake = smoothstep(way.z * .5, .5 + way.z * .5, open);
  float lean = way.y * (1. - .6 * wake) + .05 * sin(clock * 1.4 + foot.x * 2. + way.z * 6.);
  vec2 d = vec2(cos(way.x), sin(way.x));
  // A shut flower nods on its stalk.
  float t = kind.x > .5 ? 1. : position.y;
  float nod = (1. - wake) * smoothstep(.4, 1., t);
  vec3 stalk = foot.xyz + vec3(d.x * lean * t * t * foot.w, (t - .1 * nod) * foot.w, d.y * lean * t * t * foot.w);
  stalk.xz += d * nod * .07;
  float tilt_ = lean * 1.4 + (1. - wake) * .62;
  vec3 axis = vec3(d.x * sin(tilt_), cos(tilt_), d.y * sin(tilt_));
  vec3 e1 = normalize(cross(axis, vec3(-d.y, 0., d.x))), e2 = cross(axis, e1);
  float size = .072 * (.8 + .45 * way.z);`
  const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.75 })
  m.customProgramCacheKey = () => 'hare-poppies'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { open, clock: skyTime })
    s.vertexShader =
      shape +
      s.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `${bend}
  vec3 objectNormal = vec3(position.x, .2, position.z);
  vec3 q = vec3(0.);
  if (kind.x > .5) {
    q = petal(position.xy, position.z, kind.y, wake);
    vec3 u = petal(position.xy + vec2(.05, 0.), position.z, kind.y, wake) - q, w = petal(position.xy + vec2(0., .05), position.z, kind.y, wake) - q;
    vec3 n = normalize(cross(w, u) + 1e-5);
    objectNormal = e1 * n.x + axis * n.y + e2 * n.z;
  }`,
        )
        .replace(
          '#include <begin_vertex>',
          `vec3 transformed = stalk + vec3(position.x, 0., position.z) * .0055;
  tone = vec3(.035, .075, .04);
  leaf = vec3(0., 0., -1.);
  if (kind.x > .5) {
    transformed = stalk + (e1 * q.x + axis * q.y + e2 * q.z) * size;
    tone = mix(vec3(.10, .006, .018), vec3(.60, .035, .04), smoothstep(.0, .8, position.y)) * (.75 + .5 * way.z);
    // Darker where one petal slips under the next.
    if (kind.y > .5) tone *= .62 + .38 * wake;
    leaf = vec3(position.xy, position.z);
    tone = mix(tone, vec3(.02, .01, .02), wake * smoothstep(.3, .1, position.y));
  }`,
        )
    s.fragmentShader =
      'varying vec3 tone; varying vec3 leaf;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
  // Fine veins fan out through every petal, and its rim is thin and light.
  float vein = sin(leaf.x * 34. + 3. * sin(leaf.y * 4. + leaf.z)) * .5 + .5;
  float hem = leaf.z < 0. ? 0. : smoothstep(.86, 1., max(leaf.y, abs(leaf.x)));
  diffuseColor.rgb = tone * (leaf.z < 0. ? 1. : .78 + .3 * vein * leaf.y + .55 * hem);`,
        )
        .replace(
          '#include <opaque_fragment>',
          'outgoingLight += diffuseColor.rgb * vec3(.34, .3, .36);\n  #include <opaque_fragment>',
        )
  }
  const mesh = new T.Mesh(g, m)
  mesh.name = 'Poppies'
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  mesh.raycast = () => {}
  root.add(mesh)
  return open
}
