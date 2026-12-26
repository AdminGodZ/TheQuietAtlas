import * as T from 'three'
import { action } from '../../world/craft'
import { noiseMap, skyTime } from '../../world/materials'
import type { Models } from '../../world/models'
import site from './layout.json' with { type: 'json' }
import { slope } from './ground'
import { air, tints } from './ghost'
import { picture } from '../../world/detail'
import { warren, type Hare } from './hares'
import { hares, stones, type Nights } from './rules'
import { stance, type Stance } from './stride'

const { sin, cos, PI, exp } = Math
const { lerp } = T.MathUtils
const ease = (a: number, b: number, x: number) => T.MathUtils.smoothstep(x, a, b)
const bed = site.burrow.floor - 0.05
// Ghosts leave a little of themselves behind wherever they go.
const motes = 64

export function cast(root: T.Group, parts: Models, software = false) {
  const { hare } = warren(parts, software)
  const live = Array.from({ length: hares }, (_, i) => hare(i))
  // The last hare never turns into a ghost.
  const ghosts = Array.from({ length: hares - 1 }, (_, i) => hare(i, true))
  live.forEach((h, i) => action(h.root, 'hare-' + i, 'Hare'))
  ghosts.forEach((h, i) => action(h.root, 'ghost-' + i, 'Ghost hare'))
  root.add(...[...live, ...ghosts].map((h) => h.root))

  // Seeds of light. Each circles slowly upwards and away with the wind.
  const at = { value: ghosts.map(() => new T.Vector4()) }
  const chance = new Float32Array((hares - 1) * motes * 4)
  for (let i = 0; i < chance.length; i++) chance[i] = (sin(i * 127.1 + 3.7) * 43758.5453) % 1
  const seeds = new T.BufferGeometry()
  seeds.setAttribute('position', new T.Float32BufferAttribute(new Float32Array((chance.length / 4) * 3), 3))
  seeds.setAttribute('chance', new T.BufferAttribute(chance, 4))
  seeds.setAttribute(
    'whose',
    new T.Float32BufferAttribute(
      Array.from({ length: chance.length / 4 }, (_, i) => Math.floor(i / motes)),
      1,
    ),
  )
  const drift = new T.Points(
    seeds,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { at, tints: { value: tints }, clock: skyTime, grain: { value: noiseMap } },
      vertexShader: `attribute vec4 chance; attribute float whose;
uniform vec4 at[${hares - 1}]; uniform vec3 tints[${hares - 1}]; uniform float clock;
varying float glow; varying vec3 tone;
void main() {
  vec4 home = at[int(whose + .5)];
  vec4 k = abs(chance);
  tone = mix(tints[int(whose + .5)], vec3(1.), .25);
  float life = fract(k.x + clock * (.055 + .05 * k.y));
  float a = k.z * 6.283 + life * (1.5 + 2. * k.w);
  vec3 p = home.xyz + vec3(cos(a) * (.2 + .24 * k.w), .15 + .85 * k.y + life * .75, sin(a) * (.2 + .3 * k.w));
  // The same wind that combs the grass.
  p += vec3(1.1, .1, .35) * life * life * (.6 + .8 * k.z);
  glow = home.w * smoothstep(0., .16, life) * smoothstep(1., .45, life) * (.5 + .5 * sin(clock * 2. + k.z * 40.));
  vec4 v = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * v;
  gl_PointSize = clamp((.028 + .03 * k.w) * projectionMatrix[1][1] * 620. / -v.z, 1.3, 9.);
}`,
      fragmentShader: `varying float glow; varying vec3 tone;
void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  gl_FragColor = vec4(tone * glow * smoothstep(1., .1, d), 1.);
  #include <colorspace_fragment>
}`,
    }),
  )
  drift.frustumCulled = false
  drift.raycast = () => {}
  drift.renderOrder = 8
  root.add(drift)

  const up = new T.Vector3(),
    turn = new T.Quaternion(),
    tip = new T.Quaternion(),
    above = new T.Vector3(0, 1, 0)
  function stand(h: Hare, p: Stance, t: number, still: boolean, number: number) {
    h.root.visible = true
    h.root.position.set(p.x, p.y - 0.012, p.z)
    const [gx, gz] = stones.includes(p.place) && p.run < 0 ? [0, 0] : slope(p.x, p.z, 0.3)
    // A sitting hare keeps itself upright. A running one follows the slope ahead, but hardly
    // leans to the side.
    const ahead = (gx * sin(p.yaw) + gz * cos(p.yaw)) * (p.run < 0 ? 0.3 : 0.75),
      aside = (gx * cos(p.yaw) - gz * sin(p.yaw)) * (p.run < 0 ? 0.3 : 0.2)
    up.set(-ahead * sin(p.yaw) - aside * cos(p.yaw), 1, -ahead * cos(p.yaw) + aside * sin(p.yaw)).normalize()
    tip.setFromUnitVectors(above, up)
    turn.setFromAxisAngle(above, p.yaw)
    h.root.quaternion.copy(tip).multiply(turn)
    if (p.run < 0) sit(h, t, still, number, +stones.includes(p.place))
    else run(h, p)
  }
  function sit(h: Hare, t: number, still: boolean, i: number, alert: number) {
    h.pose('Sit')
    const time = still ? 0.9 : t + i * 7.3
    const breath = still ? 0 : sin(time * 2.1)
    const b = h.bones()
    b.get('chest')!.scale.set(1 + 0.012 * breath, 1 + 0.006 * breath, 1 + 0.016 * breath)
    // It listens this way and that, in small quick turns.
    const slow = time * 0.31,
      step = Math.floor(slow),
      f = ease(0, 0.12, slow - step)
    const look = (n: number) => sin(n * 12.9898 + i * 4.1) * 0.5
    const yaw = still ? 0.14 * sin(i * 2.1) : lerp(look(step), look(step + 1), f)
    // Whoever keeps a stone rises to look out, with its forepaws hanging down.
    b.get('chest')!.rotation.x = -0.42 * alert
    for (const [s, n] of [
      ['L', -1],
      ['R', 1],
    ] as const) {
      b.get('arm' + s)!.rotation.set(-0.25 * alert, 0, 0)
      b.get('hand' + s)!.rotation.set((1.5 + 0.1 * n) * alert, 0, 0)
    }
    b.get('neck')!.rotation.set(0.02 + 0.03 * breath + 0.16 * alert, yaw * 0.45, 0)
    h.head.rotation.set(-0.03 + 0.05 * look(step + 9) + 0.22 * alert, yaw * 0.55, yaw * 0.12)
    ears(h, 0.04 * sin(time * 0.7), (n) =>
      still ? 0.05 * n : 0.34 * exp(-(((slow - step - 0.3 - 0.2 * n) / 0.09) ** 2)) * n,
    )
    h.blink(still ? 1 : 1 - Math.max(0, cos(time * 1.27)) ** 90)
  }
  function ears(h: Hare, back: number, twist: (side: number) => number) {
    for (const [side, n] of [
      ['L', -1],
      ['R', 1],
    ] as const) {
      h.ears.get('ear' + side)!.rotation.set(-back, twist(n), n * -0.06 * back)
      h.ears.get('tip' + side)!.rotation.set(-back * 0.55, 0, 0)
    }
  }
  // One bound: the back uncoils, the hare flies stretched, and folds up to land.
  function run(h: Hare, p: Stance) {
    h.pose('Stand')
    const reach = sin((p.bound - 0.02) * 2 * PI) * 0.5 + 0.5,
      fold = 1 - reach
    const near = Math.min(1, p.air * 6)
    const b = h.bones()
    const set = (name: string, x: number, y = 0, z = 0) => b.get(name)!.rotation.set(x, y, z)
    set('loin', -0.05 + 0.12 * cos(p.bound * 2 * PI))
    set('hips', lerp(0.62, -0.2, reach))
    set('chest', lerp(0.34, -0.12, reach))
    set('neck', lerp(-0.1, 0.34, reach))
    h.head.rotation.set(lerp(-0.3, -0.36, reach), 0, 0)
    set('scut', 0.3 * fold)
    for (const [s, n] of [
      ['L', -1],
      ['R', 1],
    ] as const) {
      const lag = 0.1 * n
      set('arm' + s, lerp(0.75, -1.12, reach) + lag)
      set('hand' + s, lerp(0.7, -0.18, reach))
      set('thigh' + s, lerp(-0.95, 0.72, reach) + lag * 0.7)
      set('shank' + s, lerp(0.25, -0.62, reach))
      set('foot' + s, lerp(-0.4, 1.12, reach) * (0.5 + 0.5 * near))
    }
    ears(h, 0.72 + 0.16 * fold, () => 0)
    h.blink(1)
  }
  function sleep(h: Hare, i: number, t: number, still: boolean) {
    const [x, z, yaw] = site.nests[i] as [number, number, number]
    h.root.visible = true
    h.root.position.set(x, bed, z)
    h.root.rotation.set(0, (yaw * PI) / 180, 0)
    h.pose('Sleep')
    const breath = still ? 0 : sin(t * 1.25 + i * 1.9)
    const b = h.bones()
    b.get('chest')!.scale.set(1 + 0.012 * breath, 1 + 0.026 * breath, 1 + 0.01 * breath)
    b.get('neck')!.rotation.set(0.05, 0, 0)
    h.head.rotation.set(0.02 + 0.012 * breath, 0, 0.05 * (i % 2 ? 1 : -1))
    ears(h, 1.3 + 0.1 * (i % 3), (n) => -0.3 * n)
    h.blink(0)
  }
  return {
    live,
    ghosts,
    // The state of the night at an hour. The last run belongs to the hare that is awake.
    draw(s: Nights, hour: number, t: number, still: boolean) {
      air.tall.value = picture.height
      live.forEach((h, i) => {
        if (i >= s.length) sleep(h, i, t, still)
        else if (i === s.length - 1) stand(h, stance(s, i, hour), t, still, i)
        else h.root.visible = false
      })
      ghosts.forEach((h, i) => {
        h.root.visible = i < s.length - 1
        const { x, y, z, w } = at.value[i]!
        if (!h.root.visible) {
          at.value[i]!.set(x, y, z, 0 * w)
          return
        }
        const p = stance(s, i, hour)
        stand(h, p, t, still, i)
        at.value[i]!.set(p.x, p.y, p.z, 1)
      })
    },
  }
}
