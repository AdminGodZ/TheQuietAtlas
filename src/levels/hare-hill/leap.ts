import * as T from 'three'
import { sequence } from '../../world/random'
import { noiseMap } from '../../world/materials'
import site from './layout.json' with { type: 'json' }
import { dawn } from './day'
import { ground, thread } from './ground'

const { sin, cos, hypot, PI } = Math
// The hare in the hill, once more, as loose strokes. They lie exactly on the chalk until it
// gets up. From then on it is an upright drawing that gallops: the back curls and uncurls,
// the legs swing from where they are drawn to under the belly and out again.
const pitch = 0.12
// How far to the right and how far up a point of the hill lies in the player's eyes.
const seen = (x: number, z: number) => [x, ground(x, z) * cos(pitch) - z * sin(pitch)] as const
const [middle, height] = seen(-0.5, 4.6)
export const bed = new T.Vector3(-0.5, ground(-0.5, 4.6), 4.6)

// What each stroke of layout.json belongs to: 0 body, 1 ear, 3 foreleg, 4 hind leg. A leg
// follows its neighbour a little later.
const parts = [
  [0, 0],
  [1, 0],
  [1, 0.03],
  [0, 0],
  [3, 0],
  [3, 0.09],
  [0, 0],
  [4, 0.02],
  [4, -0.07],
  [0, 0],
] as const
// Where the last stars shine through: nose, eye, ear, shoulder, hip and paws.
const lights = [
  [4.45, 4.5, 0],
  [3.42, 4.44, 0],
  [0.4, 2.5, 1],
  [1.55, 1.98, 2],
  [2.0, 4.0, 0],
  [-3.6, 3.62, 0],
  [5.4, 4.8, 4],
  [3.3, 6.3, 5],
  [-6.5, 5.52, 7],
  [-5.3, 6.57, 8],
] as const

const gallop = `
attribute vec4 plan; attribute vec3 limb;
uniform float lift, beat, going, lean, size;
uniform vec3 seat;
vec2 curl(vec2 q, float g) {
  float bow = 1. - pow(q.x / 5.4, 2.);
  return vec2(q.x * (1. - .15 * g), q.y + g * (.7 * bow - .12));
}
vec2 turned(vec2 d, float a) { return vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a)); }
// From the drawing on the slope to the drawing in the air.
vec3 leaping(vec3 rest) {
  float g = going * (.5 - .5 * cos(6.2831853 * beat));
  float mine = going * (.5 - .5 * cos(6.2831853 * (beat + limb.z)));
  vec2 q = curl(plan.xy, g);
  if (limb.x > .5) {
    float a = limb.x > 3.5 ? 1.25 + .85 * limb.y : limb.x > 2.5 ? -1.5 - .95 * limb.y : -.34 - .2 * limb.y;
    q = curl(plan.zw, g) + turned(plan.xy - plan.zw, a * mine);
  }
  q = turned(q, lean + .07 * going * sin(6.2831853 * beat + .8)) * size;
  // A drawing always turns its face to whoever looks at it.
  vec3 to = cameraPosition - seat;
  vec3 right = normalize(vec3(to.z, 0., -to.x));
  vec3 up = vec3(0., ${cos(pitch).toFixed(4)}, 0.) - ${sin(pitch).toFixed(4)} * vec3(-right.z, 0., right.x) * -1.;
  vec3 air = seat + right * q.x + up * q.y;
  // The head comes off the ground first, the hind paws last.
  float own = smoothstep(0., 1., lift * 1.7 - .7 * clamp(.5 - plan.x / 11., 0., 1.));
  return mix(rest, air, own);
}
`

export function leap(root: T.Group) {
  const uniforms = {
    lift: { value: 0 },
    beat: { value: 0 },
    going: { value: 0 },
    lean: { value: 0 },
    size: { value: 1 },
    seat: { value: bed.clone() },
    clear: { value: 1 },
    age: { value: 0 },
    shine: { value: 0 },
    tall: { value: 900 },
    dawn,
    grain: { value: noiseMap },
  }
  const at: number[] = [],
    plan: number[] = [],
    limb: number[] = [],
    st: number[] = [],
    index: number[] = []
  const strokes = site.chalk as number[][][]
  const across = [-1, -0.5, 0, 0.5, 1]
  strokes.forEach((stroke, k) => {
    const line = thread(stroke, 0.08),
      [kind, lag] = parts[k]!
    const [px, pz] = line[0]! as [number, number],
      [pu, pw] = seen(px, pz)
    const first = at.length / 3
    line.forEach(([x, z, wide], i) => {
      const [ax, az] = line[Math.max(0, i - 1)]!,
        [bx, bz] = line[Math.min(line.length - 1, i + 1)]!
      const l = hypot(bx! - ax!, bz! - az!) || 1
      for (const e of across) {
        const u = x! - (e * wide! * (bz! - az!)) / l,
          v = z! + (e * wide! * (bx! - ax!)) / l
        const [right, up] = seen(u, v)
        at.push(u, ground(u, v) + 0.02 + 0.07 * (1 - e * e), v)
        plan.push(right - middle, up - height, pu - middle, pw - height)
        limb.push(kind, i / (line.length - 1), lag)
        st.push(e, i * 0.08)
        if (i && e > -1) {
          const q = at.length / 3 - 1
          index.push(q - 6, q - 5, q, q - 6, q, q - 1)
        }
      }
    })
    if (first < 0) return
  })
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  shape.setAttribute('plan', new T.Float32BufferAttribute(plan, 4))
  shape.setAttribute('limb', new T.Float32BufferAttribute(limb, 3))
  shape.setAttribute('st', new T.Float32BufferAttribute(st, 2))
  shape.setIndex(index)
  const show = (o: T.Mesh | T.Points, name: string, order: number) => {
    o.name = name
    o.frustumCulled = false
    o.raycast = () => {}
    o.renderOrder = order
    o.visible = false
    root.add(o)
    return o
  }
  const common = { uniforms, transparent: true, depthWrite: false } as const
  const body = show(
    new T.Mesh(
      shape,
      new T.ShaderMaterial({
        ...common,
        side: T.DoubleSide,
        vertexShader: `attribute vec2 st;
varying vec2 at; varying vec3 rest;
${gallop}
void main() {
  at = st; rest = position;
  gl_Position = projectionMatrix * viewMatrix * vec4(leaping(position), 1.);
}`,
        fragmentShader: `uniform float dawn, clear, lift;
uniform sampler2D grain;
varying vec2 at; varying vec3 rest;
void main() {
  vec3 a = texture2D(grain, vec2(at.x * .11 + rest.x * .13, at.y * .33 + rest.z * .1)).rgb, b = texture2D(grain, rest.xz * .9).rgb;
  float soft = fwidth(at.x) + .04;
  // The brush runs dry at its edges and along the stroke.
  float edge = 1. - smoothstep(-soft, soft, abs(at.x) - .93 + .34 * (a.g - .45) * lift);
  float dry = mix(1., smoothstep(.2, .46, a.r * .6 + b.g * .5 - .12 * abs(at.x)), .55 * lift);
  vec3 c = mix(vec3(.66, .71, .77), mix(vec3(.98, .97, .95), vec3(1.12, 1.03, .92), smoothstep(-.6, .9, -at.x)), dawn);
  c *= (.86 + .2 * b.r + .1 * a.g) * mix(.36, 1., smoothstep(.12, .7, dawn));
  gl_FragColor = vec4(c, edge * dry * clear);
  #include <colorspace_fragment>
}`,
      }),
    ),
    'Leaping hare',
    6,
  )

  // Chalk dust that falls out of the lines when they come off the grass.
  const r = sequence(77),
    grains = 1100,
    dust: number[] = [],
    chance: number[] = []
  for (let i = 0; i < grains; i++) {
    const stroke = strokes[Math.floor(r() * (strokes.length - 1))]!,
      k = Math.floor(r() * (stroke.length - 1)),
      f = r()
    const [x, z, w] = stroke[k]!.map((v, m) => v + (stroke[k + 1]![m]! - v) * f) as [number, number, number]
    const u = x + (r() - 0.5) * 1.8 * w,
      v = z + (r() - 0.5) * 1.8 * w
    dust.push(u, ground(u, v) + 0.05, v)
    chance.push(r(), r(), r(), r())
  }
  const cloud = new T.BufferGeometry()
  cloud.setAttribute('position', new T.Float32BufferAttribute(dust, 3))
  cloud.setAttribute('chance', new T.Float32BufferAttribute(chance, 4))
  const powder = show(
    new T.Points(
      cloud,
      new T.ShaderMaterial({
        ...common,
        vertexShader: `attribute vec4 chance; uniform float age, dawn;
varying float power;
void main() {
  float own = age - .5 * clamp(.5 - position.x / 11., 0., 1.) - .3 * chance.w;
  float t = max(0., own) / (1.3 + 1.5 * chance.x);
  vec3 p = position + vec3(1.5 * t + .8 * (chance.y - .5), (1.1 + 1.6 * chance.z) * t - 1.5 * t * t, .5 + .9 * chance.w) * min(1., 2. * t);
  power = step(0., own) * smoothstep(0., .08, t) * smoothstep(1., .3, t);
  vec4 v = viewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * v;
  gl_PointSize = clamp((.05 + .07 * chance.x) * projectionMatrix[1][1] * 520. / -v.z, 1.5, 12.);
}`,
        fragmentShader: `varying float power; uniform float dawn;
void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  gl_FragColor = vec4(mix(vec3(.6, .65, .72), vec3(1., .95, .88), dawn), .55 * power * smoothstep(1., .2, d));
  #include <colorspace_fragment>
}`,
      }),
    ),
    'Chalk dust',
    7,
  )

  // The last stars of the night find their places in the drawing.
  const spark = new T.BufferGeometry()
  const own = lights.map(([x, z, k]) => ({ at: seen(x, z), k, x, z }))
  spark.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      own.flatMap(({ x, z }) => [x, ground(x, z), z]),
      3,
    ),
  )
  spark.setAttribute(
    'plan',
    new T.Float32BufferAttribute(
      own.flatMap(({ at: [u, w], k }) => {
        const [px, pz] = strokes[k]![0]! as [number, number, number],
          [pu, pw] = seen(px, pz)
        return [u - middle, w - height, pu - middle, pw - height]
      }),
      4,
    ),
  )
  spark.setAttribute(
    'limb',
    new T.Float32BufferAttribute(
      own.flatMap(({ k }) => [parts[k]![0], 1, parts[k]![1]]),
      3,
    ),
  )
  const stars = show(
    new T.Points(
      spark,
      new T.ShaderMaterial({
        ...common,
        blending: T.AdditiveBlending,
        vertexShader: `uniform float shine, tall;
varying float power;
${gallop}
void main() {
  float n = float(gl_VertexID);
  power = smoothstep(n * .07, n * .07 + .3, shine) * (.8 + .2 * sin(shine * 9. + n * 2.4));
  gl_Position = projectionMatrix * viewMatrix * vec4(leaping(position), 1.);
  gl_PointSize = (15. + 9. * fract(n * .618)) * tall / 900.;
}`,
        fragmentShader: `varying float power;
void main() {
  vec2 p = abs(gl_PointCoord - .5) * 2.;
  float core = exp(-dot(p, p) * 26.), rays = exp(-p.x * 26. - p.y * 3.6) + exp(-p.y * 26. - p.x * 3.6);
  gl_FragColor = vec4(vec3(1., .97, .88) * power * (1.5 * core + .8 * rays) * smoothstep(1., .6, max(p.x, p.y)), 1.);
  #include <colorspace_fragment>
}`,
      }),
    ),
    'Morning stars',
    8,
  )
  return {
    uniforms,
    bed,
    show(on: boolean) {
      body.visible = on
      stars.visible = on && uniforms.shine.value > 0
      powder.visible = on && uniforms.age.value > 0 && uniforms.age.value < 4
    },
  }
}
export type Leap = ReturnType<typeof leap>
export const turnOf = (beat: number) => 2 * PI * beat
