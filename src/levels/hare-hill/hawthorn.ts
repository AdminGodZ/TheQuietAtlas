import * as T from 'three'
import { sequence } from '../../world/random'
import { smooth } from '../../world/normals'
import { noiseMap, skyTime } from '../../world/materials'
import { dawn } from './day'
import { bunch, sprig } from './foliage'
import { trails } from './rules'
import { Thrift, type Spray } from './thrift'

const { sin, cos, PI } = Math
// Everything that grows as hawthorn: the weave of twelve gates, and a few old trees.
// All its wood is one mesh, all its leaves are one sprig, and all its may is one bunch.
export const gateCount = trails.filter(([, , sign]) => sign >= 0).length
// One number more than there are gates: the trees are always in bloom.
export const wide = { value: new Float32Array(gateCount + 1).fill(1) }
export const shiver = { value: new Float32Array(gateCount + 1) }

// A gate is shut by rods that hold on to the trunks at both sides. When it opens, every
// rod lets go in its own time and swings back around its trunk. Whatever belongs to no
// side moves straight along its hinge instead, as the sign does, up into the crown.
export const swing = 1.62,
  loose = 0.7
const swinging = `
uniform float wide[${gateCount + 1}], shiver[${gateCount + 1}];
uniform float clock;
// part: gate, side, chance, size.
vec3 swung(vec3 p, vec3 hinge, vec4 part, out float turn) {
  int k = int(part.x + .5);
  float open = wide[k], shake = shiver[k];
  open = smoothstep(.22 * part.z, .78 + .22 * part.z, open);
  turn = part.y * (open * (${swing.toFixed(2)} + ${loose.toFixed(2)} * part.z) + shake * .05 * sin(clock * 47. + part.z * 9.));
  if (abs(part.y) > .5) {
    vec2 d = p.xz - hinge.xz;
    float c = cos(turn), s = sin(turn);
    p.xz = hinge.xz + vec2(d.x * c + d.y * s, d.y * c - d.x * s);
    p.y += open * (hinge.y + .34 * part.z * length(d));
  } else p += hinge * open;
  p.x += .007 * sin(clock * 1.3 + p.y * 2. + p.z) + shake * .012 * sin(clock * 53. + p.y * 9.);
  return p;
}
`
type Spot = { p: number[]; h: number[] }
// Puts a point of a drawing onto the hill. "side" names the wing it belongs to, if any.
type Lay = (x: number, y: number, z: number, side: number) => Spot
const spray = (): Spray => ({ at: [], hinge: [], part: [], out: [] })

export class Hawthorn {
  readonly r = sequence(1893)
  private readonly wood = { at: [], hinge: [], part: [], tone: [], index: [] } as Record<string, number[]>
  readonly leaves = spray()
  readonly may = spray()
  // Where the leaves and the may of each plant begin.
  private readonly beds = { leaves: [] as number[], may: [] as number[] }
  private lay: Lay = (x, y, z) => ({ p: [x, y, z], h: [0, 0, 0] })
  private turn = (x: number, y: number, z: number) => [x, y, z]
  private id = gateCount
  private readonly c = new T.Color()

  // The next strokes belong to this plant.
  plant(id: number, lay: Lay, turn?: (x: number, y: number, z: number) => number[]) {
    this.id = id
    this.beds.leaves.push(this.leaves.at.length / 3)
    this.beds.may.push(this.may.at.length / 3)
    this.lay = lay
    this.turn = turn ?? ((x, y, z) => [x, y, z])
  }
  // A rod, a bough or a thorn. Peeled wood is pale and shines with the sign.
  limb(
    line: number[][],
    radius: (t: number) => number,
    side: number,
    { sides = 6, tint = 0x4b443c, peeled = 0, chance = this.r(), ribs = 0 } = {},
  ) {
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
      const f = i / (p.length - 1)
      for (let j = 0; j < sides; j++) {
        const a = (j / sides) * 2 * PI,
          rad = radius(f) * (1 + ribs * sin(3 * a + 5 * f))
        const g = this.lay(
          q.x + rad * (u.x * cos(a) + w.x * sin(a)),
          q.y + rad * (u.y * cos(a) + w.y * sin(a)),
          q.z + rad * (u.z * cos(a) + w.z * sin(a)),
          side,
        )
        wood.at!.push(...g.p)
        wood.hinge!.push(...g.h)
        wood.part!.push(this.id, side === 2 ? 0 : side, chance, peeled)
        c.set(tint).multiplyScalar(0.82 + 0.36 * r())
        wood.tone!.push(c.r, c.g, c.b)
        if (i) {
          const a0 = first + (i - 1) * sides + j,
            a1 = first + (i - 1) * sides + ((j + 1) % sides)
          wood.index!.push(a0, a1, a1 + sides, a0, a1 + sides, a0 + sides)
        }
      }
    })
  }
  thorn(x: number, y: number, z: number, side: number, long: number, chance: number, front = 0) {
    const a = this.r() * 2 * PI,
      b = (this.r() - 0.4) * 1.5
    const way = [cos(a) * cos(b), sin(b), sin(a) * cos(b) + front]
    this.limb(
      [0, 0.5, 1].map((t) => [x + way[0]! * long * t, y + way[1]! * long * t, z + way[2]! * long * t]),
      (t) => 0.0085 * (1 - t) + 0.0006,
      side,
      { sides: 3, tint: 0x8f8674, chance },
    )
  }
  // A sprig or a bunch: where it starts, and which way it grows.
  grow(
    to: Spray,
    x: number,
    y: number,
    z: number,
    side: number,
    out: number[],
    big: number,
    chance = this.r(),
  ) {
    const { r } = this,
      g = this.lay(x, y, z, side)
    to.at.push(...g.p)
    to.hinge.push(...g.h)
    to.part.push(this.id, side, chance, big)
    to.out.push(
      ...this.turn(out[0]! + (r() - 0.5) * 0.7, out[1]! + (r() - 0.5) * 0.7, out[2]! + (r() - 0.5) * 0.7),
    )
  }

  finish(root: T.Group) {
    const { wood, leaves, may, beds } = this
    const uniforms = { wide, shiver, clock: skyTime, grain: { value: noiseMap }, dawn }
    const wire = (
      m: T.Material,
      name: string,
      head: string,
      normal: string,
      place: string,
      paint?: [string, string],
    ) => {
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
            'varying vec4 tone; varying vec3 spot;\nuniform sampler2D grain; uniform float dawn;\n' +
            s.fragmentShader
              .replace('#include <map_fragment>', paint[0])
              // Between the twigs single pixels would glint like snow.
              .replace(
                '#include <lights_fragment_end>',
                '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= .15;',
              )
              .replace('#include <opaque_fragment>', paint[1] + '\n  #include <opaque_fragment>')
      }
      return m
    }

    const bark = new T.BufferGeometry()
    bark.setAttribute('position', new T.Float32BufferAttribute(wood.at!, 3))
    bark.setAttribute('hinge', new T.Float32BufferAttribute(wood.hinge!, 3))
    bark.setAttribute('part', new T.Float32BufferAttribute(wood.part!, 4))
    bark.setAttribute('color', new T.Float32BufferAttribute(wood.tone!, 3))
    bark.setIndex(wood.index!)
    smooth(bark)
    const woodHead = 'attribute vec3 hinge; attribute vec4 part;\nvarying vec4 tone; varying vec3 spot;\n'
    const woodPlace = `float bend; vec3 transformed = swung(position, hinge, part, bend);
  tone = vec4(part.w, wide[int(part.x + .5)], part.z, 0.); spot = position;`
    const stems = new T.Mesh(
      bark,
      wire(
        new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }),
        'bark',
        woodHead,
        `float turn_; vec3 ignored_ = swung(position, hinge, part, turn_);
  vec3 objectNormal = vec3(normal.x * cos(turn_) + normal.z * sin(turn_), normal.y, normal.z * cos(turn_) - normal.x * sin(turn_));`,
        woodPlace,
        [
          `#include <map_fragment>
  float fibre = texture2D(grain, vec2(spot.x + spot.z, spot.y) * 5.3).g;
  diffuseColor.rgb *= mix(.5 + .95 * fibre, .8 + .36 * fibre, step(.5, tone.x));`,
          // Peeled branches keep a little light of their own, and more of it once they are called.
          `outgoingLight += diffuseColor.rgb * mix(vec3(.10, .12, .16), mix(vec3(.34, .38, .44), mix(vec3(1.2, 1.3, 1.4), vec3(.3), dawn), tone.y), step(.5, tone.x));`,
        ],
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
    root.add(stems)

    function sprays(
      from: Spray,
      starts: number[],
      shape: (plain: boolean) => T.InstancedBufferGeometry,
      pixels: number,
      m: T.MeshStandardMaterial,
      name: string,
      size: string,
      paint: [string, string],
    ) {
      const head = `attribute vec3 at, hinge, out_; attribute vec4 part, core;
varying vec4 tone; varying vec3 spot;
// Along the sprig, and the side that its leaves turn to the light.
mat3 set_(float turn, float chance) {
  float c = cos(turn), s = sin(turn);
  vec3 up_ = normalize(vec3(out_.x * c + out_.z * s, out_.y, out_.z * c - out_.x * s));
  vec3 face = vec3(.5 * sin(chance * 40.), .55, .75 + .4 * cos(chance * 31.));
  face = normalize(face - up_ * dot(face, up_));
  return mat3(cross(up_, face), up_, face);
}
`
      const place = `
  float bend; vec3 stem = swung(at, hinge, part, bend);
  mat3 basis_ = set_(bend, part.z);
  float open = wide[int(part.x + .5)], ripe = smoothstep(part.z * .45, .55 + part.z * .45, open);
  // A bud is a flower drawn together around its heart.
  vec3 shape_ = mix(core.xyz, position, mix(.3, 1., ripe));
  float big = part.w * (${size});
  shape_.x += .05 * sin(clock * 2.1 + part.z * 50. + at.x) * position.y;
  vec3 transformed = stem + big * (basis_ * shape_);
  tone = vec4(core.w, ripe, part.z, length(position - core.xyz)); spot = position;`
      const dress = wire(
        m,
        name,
        head,
        `float turn_; vec3 ignored_ = swung(at, hinge, part, turn_);
  vec3 objectNormal = normalize(set_(turn_, part.z) * normal);`,
        place,
        paint,
      )
      const depth = wire(
        new T.MeshDepthMaterial({ side: T.DoubleSide }),
        name + '-depth',
        head,
        '#include <beginnormal_vertex>',
        place,
      )
      const [fine, plain] = [false, true].map((plain) => {
        const mesh = new T.Mesh(shape(plain), dress)
        mesh.customDepthMaterial = depth
        mesh.castShadow = mesh.receiveShadow = true
        mesh.frustumCulled = false
        mesh.raycast = () => {}
        mesh.name = name
        return mesh
      })
      root.add(new Thrift(from, starts, fine!, plain!, 0.2, pixels))
    }
    sprays(
      leaves,
      beds.leaves,
      (plain) => sprig(12, plain),
      26,
      new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.55 }),
      'Thorn leaves',
      '1.',
      [
        `float vein = texture2D(grain, spot.xy * 3. + tone.z).g;
  diffuseColor.rgb = mix(mix(vec3(.022, .040, .033), vec3(.085, .125, .085), tone.z * tone.z), vec3(.07, .06, .05), step(.5, tone.x)) * (.7 + .6 * vein);
  diffuseColor.rgb *= mix(vec3(1.), vec3(2.1, 2.3, 1.15), dawn);`,
        'outgoingLight += diffuseColor.rgb * vec3(.16, .19, .23);',
      ],
    )
    sprays(
      may,
      beds.may,
      (plain) => bunch(5, plain),
      26,
      new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.8 }),
      'May blossom',
      'mix(.62, 1., ripe)',
      [
        `float kind_ = floor(tone.x + .5);
  vec3 petal_ = mix(vec3(.15, .20, .14), mix(vec3(.42, .48, .40), vec3(.90, .91, .89), smoothstep(.02, .10, tone.w)), tone.y);
  vec3 rest_ = kind_ > 3.5 ? vec3(.40, .46, .25) : kind_ > 2.5 ? vec3(.42, .10, .12) : vec3(.10, .14, .09);
  diffuseColor.rgb = kind_ > 1.5 && kind_ < 2.5 ? petal_ : rest_;`,
        'outgoingLight += diffuseColor.rgb * mix(vec3(.14, .17, .21), vec3(.40, .43, .47), tone.y);',
      ],
    )
  }
}
