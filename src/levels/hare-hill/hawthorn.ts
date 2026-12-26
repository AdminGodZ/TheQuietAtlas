import * as T from 'three'
import { sequence } from '../../world/random'
import { smooth } from '../../world/normals'
import { noiseMap, skyTime } from '../../world/materials'
import { trails } from './rules'

const { sin, cos, PI } = Math
// Everything that grows as hawthorn: twelve gates that open and close, and a few old
// trees. All wood is one mesh, all leaves are one shape, and so is all the blossom.
export const swing = 1.92
export const gateCount = trails.filter(([, , sign]) => sign >= 0).length
// One number more than there are gates: the trees are always in bloom.
export const wide = { value: new Float32Array(gateCount + 1).fill(1) }
export const shiver = { value: new Float32Array(gateCount + 1) }

// Wings turn around their post. Each point knows how high the hill is under it when
// the gate is shut (already in its height) and how much that changes when it opens.
const swinging = `
uniform float wide[${gateCount + 1}], shiver[${gateCount + 1}];
uniform float clock;
// hinge: post in the world, and the change of height. part: hedge, side (0 stands still), chance, size.
vec3 swung(vec3 p, vec3 hinge, vec4 part, out float turn) {
  int k = int(part.x + .5);
  float shake = shiver[k];
  turn = part.y * (wide[k] * ${swing.toFixed(2)} + shake * .055 * sin(clock * 47. + part.z * 2.));
  vec2 d = p.xz - hinge.xz;
  float c = cos(turn), s = sin(turn);
  p.xz = hinge.xz + vec2(d.x * c + d.y * s, d.y * c - d.x * s);
  p.y += hinge.y * wide[k] * abs(part.y);
  p.x += .008 * sin(clock * 1.3 + p.y * 2. + p.z) + shake * .012 * sin(clock * 53. + p.y * 9.);
  return p;
}
`
type Spray = { at: number[]; hinge: number[]; part: number[]; out: number[] }
type Spot = { p: number[]; h: number[] }
// Puts a point of a drawing onto the hill. "side" names the wing it belongs to, if any.
type Lay = (x: number, y: number, z: number, side: number) => Spot
const spray = (): Spray => ({ at: [], hinge: [], part: [], out: [] })

export class Hawthorn {
  readonly r = sequence(1893)
  private readonly wood = { at: [], hinge: [], part: [], tone: [], index: [] } as Record<string, number[]>
  readonly leaf = spray()
  readonly bloom = spray()
  private lay: Lay = (x, y, z) => ({ p: [x, y, z], h: [x, 0, z] })
  private turn = (x: number, y: number, z: number) => [x, y, z]
  private id = gateCount
  private readonly c = new T.Color()

  // The next strokes belong to this plant.
  plant(id: number, lay: Lay, turn?: (x: number, y: number, z: number) => number[]) {
    this.id = id
    this.lay = lay
    this.turn = turn ?? ((x, y, z) => [x, y, z])
  }
  limb(line: number[][], radius: (t: number) => number, side: number, sides = 6, tint = 0x6f6a63) {
    const { wood, r, c } = this
    const first = wood.at!.length / 3
    const p = line.map(([x, y, z]) => new T.Vector3(x, y, z))
    const u = new T.Vector3(),
      w = new T.Vector3(),
      way = new T.Vector3()
    p.forEach((q, i) => {
      way
        .copy(p[Math.min(p.length - 1, i + 1)]!)
        .sub(p[Math.max(0, i - 1)]!)
        .normalize()
      if (!i) u.set(Math.abs(way.y) < 0.9 ? 0 : 1, Math.abs(way.y) < 0.9 ? 1 : 0, 0)
      w.crossVectors(way, u).normalize()
      u.crossVectors(w, way).normalize()
      const f = i / (p.length - 1),
        rad = radius(f)
      for (let j = 0; j < sides; j++) {
        const a = (j / sides) * 2 * PI
        const g = this.lay(
          q.x + rad * (u.x * cos(a) + w.x * sin(a)),
          q.y + rad * (u.y * cos(a) + w.y * sin(a)),
          q.z + rad * (u.z * cos(a) + w.z * sin(a)),
          side,
        )
        wood.at!.push(...g.p)
        wood.hinge!.push(...g.h)
        wood.part!.push(this.id, side, f, 1)
        c.set(tint).multiplyScalar(0.8 + 0.4 * r())
        wood.tone!.push(c.r, c.g, c.b)
        if (i) {
          const a0 = first + (i - 1) * sides + j,
            a1 = first + (i - 1) * sides + ((j + 1) % sides)
          wood.index!.push(a0, a1, a1 + sides, a0, a1 + sides, a0 + sides)
        }
      }
    })
  }
  spine(x: number, y: number, z: number, side: number, long: number) {
    const a = this.r() * 2 * PI,
      b = (this.r() - 0.35) * 1.4
    const way = [cos(a) * cos(b), sin(b), sin(a) * cos(b)]
    this.limb(
      [0, 0.5, 1].map((t) => [x + way[0]! * long * t, y + way[1]! * long * t, z + way[2]! * long * t]),
      (t) => 0.0105 * (1 - t) + 0.0008,
      side,
      3,
      0xd9d3c4,
    )
  }
  grow(to: Spray, x: number, y: number, z: number, side: number, out: number[], big: number) {
    const { r } = this,
      g = this.lay(x, y, z, side)
    to.at.push(...g.p)
    to.hinge.push(...g.h)
    to.part.push(this.id, side, r(), big)
    to.out.push(
      ...this.turn(out[0]! + (r() - 0.5) * 0.9, out[1]! + (r() - 0.4) * 0.9, out[2]! + (r() - 0.5) * 0.9),
    )
  }
  // May grows in small flat bunches.
  cluster(x: number, y: number, z: number, side: number, out: number[], big: number) {
    const { r } = this
    for (let i = 0; i < 8; i++)
      this.grow(
        this.bloom,
        x + 0.13 * (r() - 0.5),
        y + 0.11 * (r() - 0.5),
        z + 0.08 * (r() - 0.5),
        side,
        out,
        big * (0.75 + 0.5 * r()),
      )
  }

  finish(root: T.Group) {
    const { wood, leaf, bloom } = this
    const uniforms = { wide, shiver, clock: skyTime, grain: { value: noiseMap } }
    const wire = (m: T.Material, name: string, head: string, normal: string, place: string, paint = '') => {
      m.customProgramCacheKey = () => 'hare-' + name
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, uniforms)
        s.vertexShader =
          head +
          swinging +
          s.vertexShader
            .replace('#include <beginnormal_vertex>', normal)
            .replace('#include <begin_vertex>', place)
        if (paint)
          s.fragmentShader =
            'varying vec3 tone; varying float lift;\nuniform sampler2D grain;\n' +
            s.fragmentShader
              .replace('#include <map_fragment>', paint)
              .replace(
                '#include <normal_fragment_begin>',
                // Both sides of a leaf are lit alike.
                '#include <normal_fragment_begin>\n  normal = normalize(vNormal);',
              )
              .replace(
                '#include <opaque_fragment>',
                `outgoingLight += diffuseColor.rgb * vec3(.2, .23, .34);
  #include <opaque_fragment>`,
              )
      }
      return m
    }

    // Wood, one mesh for all twelve.
    const bark = new T.BufferGeometry()
    bark.setAttribute('position', new T.Float32BufferAttribute(wood.at!, 3))
    bark.setAttribute('hinge', new T.Float32BufferAttribute(wood.hinge!, 3))
    bark.setAttribute('part', new T.Float32BufferAttribute(wood.part!, 4))
    bark.setAttribute('color', new T.Float32BufferAttribute(wood.tone!, 3))
    bark.setIndex(wood.index!)
    smooth(bark)
    const woodHead = 'attribute vec3 hinge; attribute vec4 part;\nvarying vec3 tone; varying float lift;\n'
    const woodPlace = `float bend; vec3 transformed = swung(position, hinge, part, bend); lift = part.z;`
    const stems = new T.Mesh(
      bark,
      wire(
        new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }),
        'bark',
        woodHead,
        `int gate_ = int(part.x + .5); float a_ = part.y * wide[gate_] * ${swing.toFixed(2)};
  vec3 objectNormal = vec3(normal.x * cos(a_) + normal.z * sin(a_), normal.y, normal.z * cos(a_) - normal.x * sin(a_));`,
        woodPlace + ' tone = position;',
        `#include <map_fragment>
  diffuseColor.rgb *= .62 + .7 * texture2D(grain, tone.xy * 3.1 + tone.z).g;`,
      ),
    )
    stems.customDepthMaterial = wire(
      new T.MeshDepthMaterial(),
      'bark-depth',
      woodHead,
      '#include <beginnormal_vertex>',
      woodPlace,
    )
    stems.castShadow = stems.receiveShadow = true
    stems.name = 'Thorn wood'
    stems.frustumCulled = false
    stems.raycast = () => {}

    function sprays(
      from: Spray,
      shape: number[],
      index: number[],
      m: T.MeshStandardMaterial,
      name: string,
      scale: string,
      paint: string,
    ) {
      const g = new T.InstancedBufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(shape, 3))
      g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(shape.length), 3))
      g.setIndex(index)
      g.setAttribute('at', new T.InstancedBufferAttribute(new Float32Array(from.at), 3))
      g.setAttribute('hinge', new T.InstancedBufferAttribute(new Float32Array(from.hinge), 3))
      g.setAttribute('part', new T.InstancedBufferAttribute(new Float32Array(from.part), 4))
      g.setAttribute('out_', new T.InstancedBufferAttribute(new Float32Array(from.out), 3))
      g.instanceCount = from.at.length / 3
      const head =
        'attribute vec3 at, hinge, out_; attribute vec4 part;\nvarying vec3 tone; varying float lift;\n'
      const place = `
  float bend; vec3 stem = swung(at, hinge, part, bend);
  vec3 face = normalize(vec3(out_.x * cos(bend) + out_.z * sin(bend), out_.y, out_.z * cos(bend) - out_.x * sin(bend)));
  vec3 right = normalize(cross(face, vec3(sin(part.z * 40.), cos(part.z * 40.), .3))), above = cross(right, face);
  float open = wide[int(part.x + .5)];
  float big = part.w * (${scale});
  vec3 transformed = stem + big * (right * position.x + above * position.y + face * position.z);
  tone = vec3(part.z, open, position.y); lift = length(position.xy);`
      const mesh = new T.Mesh(
        g,
        wire(m, name, head, 'vec3 objectNormal = normalize(out_ + vec3(0., .35, 0.));', place, paint),
      )
      mesh.customDepthMaterial = wire(
        new T.MeshDepthMaterial({ side: T.DoubleSide }),
        name + '-depth',
        head,
        '#include <beginnormal_vertex>',
        place,
      )
      mesh.castShadow = mesh.receiveShadow = true
      mesh.frustumCulled = false
      mesh.raycast = () => {}
      mesh.name = name
      root.add(mesh)
      return mesh
    }
    // The leaf of a hawthorn has deep rounded lobes.
    const outline = [
      [0, 0],
      [0.36, 0.3],
      [0.3, 0.5],
      [0.4, 0.78],
      [0, 1],
      [-0.4, 0.78],
      [-0.3, 0.5],
      [-0.36, 0.3],
    ]
    const leafShape = [0, 0.5, -0.09, ...outline.flatMap(([x, y]) => [x!, y!, 0.12 * Math.abs(x!)])]
    const fan = (n: number) => Array.from({ length: n }, (_, i) => [0, 1 + i, 1 + ((i + 1) % n)]).flat()
    sprays(
      leaf,
      leafShape,
      fan(outline.length),
      new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.66 }),
      'Thorn leaves',
      '.058',
      `diffuseColor.rgb = mix(vec3(.022, .06, .058), vec3(.098, .172, .125), tone.x * tone.x) * (.62 + .6 * lift);`,
    )
    // Five round petals, folded into a bud while the gate is shut.
    const petals: number[] = [0, 0, 0.03]
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * 2 * PI,
        round = 0.62 + 0.38 * Math.abs(cos((a * 5) / 2)) ** 0.7
      petals.push(round * sin(a), round * cos(a), 0.2 * round)
    }
    sprays(
      bloom,
      petals,
      fan(20),
      new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.8 }),
      'May blossom',
      '.036 * mix(.17 * step(.55, fract(part.z * 7.)), 1., smoothstep(part.z * .5, .5 + part.z * .5, open))',
      `diffuseColor.rgb = mix(mix(vec3(.20, .27, .22), vec3(.92, .92, .95), smoothstep(.1, .7, tone.y)), vec3(.78, .60, .52), smoothstep(.22, .05, lift) * .6);
  diffuseColor.rgb *= 1. + .5 * tone.y;`,
    )
    root.add(stems)
  }
}
