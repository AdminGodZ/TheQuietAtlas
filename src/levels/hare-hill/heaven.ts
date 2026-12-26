import * as T from 'three'
import { sequence } from '../../world/random'
import { noiseMap, skyTime } from '../../world/materials'
import type { Models } from '../../world/models'
import site from './layout.json' with { type: 'json' }
import { middleX, middleZ } from './ground'

const { sin, cos, PI } = Math
const { smoothstep, lerp } = T.MathUtils
// Everything up there turns around a point above the hill.
export const pole = new T.Vector3(0.2, 0.5, -0.84).normalize()
const over = new T.Vector3(0, 1, 0).cross(pole).normalize(),
  aside = pole.clone().cross(over)
// How far the stars turn from dusk to dawn.
const sweep = 0.92

// Where the moon stands at an hour between 0 and 11, and how it shines. Its bearing
// is the true one, so that every shadow points away from it. It lights the hill from
// higher up than it hangs, or the near slope would lie in the dark all night.
export function moonAt(hour: number, to = new T.Vector3()) {
  const { turn, near, far, low, high } = site.moon
  const f = (hour / 11) * 2 - 1,
    a = (f * turn * PI) / 180
  const r = near + (far - near) * f * f
  return to.set(middleX + r * sin(a), low + high * cos(f * 1.36), middleZ - r * cos(a))
}
export function lightFrom(hour: number, to = new T.Vector3()) {
  const f = (hour / 11) * 2 - 1,
    a = (f * site.moon.turn * PI) / 180
  const up = lerp(0.85, 0.72, Math.abs(f) ** 1.6)
  return to.set(sin(a) * cos(up), sin(up), -cos(a) * cos(up)).multiplyScalar(30)
}

export function heaven(root: T.Group, parts: Models) {
  const uniforms = {
    grain: { value: noiseMap },
    clock: skyTime,
    turned: { value: 0 },
    trail: { value: 0 },
    moon: { value: new T.Vector3() },
    pole: { value: pole },
    over: { value: over },
    aside: { value: aside },
    dawn: { value: 0 },
  }
  const dome = new T.Mesh(
    new T.SphereGeometry(52, 96, 56),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 site;
void main() { site = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying vec3 site;
uniform sampler2D grain;
uniform float clock, turned, dawn;
uniform vec3 moon, pole, over, aside;
void main() {
  vec3 n = normalize(site);
  float y = n.y;
  vec3 low = vec3(.105, .108, .285), middle = vec3(.034, .032, .15), high = vec3(.008, .007, .048);
  vec3 c = mix(low, middle, smoothstep(-.02, .2, y));
  c = mix(c, high, smoothstep(.16, .72, y));
  // Around the pole the night is laid on in long curved strokes.
  float far = acos(clamp(dot(n, pole), -1., 1.));
  float round = atan(dot(n, aside), dot(n, over)) - turned;
  float turnings = round / 6.2831853;
  float stroke = textureLod(grain, vec2(turnings * 3., far * 2.6), 0.).g * .6 + textureLod(grain, vec2(turnings * 7., far * 9.1), 0.).g * .4;
  c *= .82 + .36 * stroke;
  // The milky way, between two arcs of the same circle.
  vec3 axis = normalize(vec3(.72, -.33, .61));
  vec3 m = vec3(dot(n, over) * cos(turned) + dot(n, aside) * sin(turned), dot(n, aside) * cos(turned) - dot(n, over) * sin(turned), dot(n, pole));
  float band = dot(m, axis);
  vec3 first = normalize(cross(axis, vec3(0., 0., 1.))), second = cross(axis, first);
  vec2 q = vec2(atan(dot(m, first), dot(m, second)) / 6.2831853, band * .5);
  float dust = textureLod(grain, q * vec2(3., 2.4), 0.).r * .6 + textureLod(grain, q * vec2(8., 6.6), 0.).r * .4;
  float river = exp(-pow(band / .19, 2.)) * smoothstep(.3, .75, dust) - .5 * exp(-pow((band + .02) / .05, 2.)) * smoothstep(.45, .7, textureLod(grain, q * vec2(5., 3.8) + .4, 0.).r);
  c += vec3(.15, .16, .27) * max(0., river) * smoothstep(.02, .3, y);
  // Low bars of thin cloud, bright where the moon stands behind them.
  float bearing = atan(n.x, -n.z) / 6.2831853;
  vec2 w = vec2(bearing + clock * .0011, y * 3.1);
  float cloud = textureLod(grain, w, 0.).r * .62 + textureLod(grain, w * vec2(3., 2.3) + .2, 0.).r * .38;
  float bar = smoothstep(.5, .74, cloud) * smoothstep(.3, .1, y) * smoothstep(-.02, .05, y);
  vec3 ray = normalize(site - cameraPosition), way = normalize(moon - cameraPosition);
  float off = acos(clamp(dot(ray, way), -1., 1.));
  c = mix(c, vec3(.17, .17, .37), bar * .5);
  c += vec3(.40, .40, .44) * exp(-off * 9.) * (.6 + .8 * bar) + vec3(.07, .075, .16) * exp(-off * 2.4);
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`,
    }),
  )
  dome.name = 'Night sky'
  dome.raycast = () => {}
  root.add(dome)

  // A star is a short stroke along its own circle. When time runs, it grows long.
  const r = sequence(977),
    count = 3600,
    bits = 18
  const strip = new T.InstancedBufferGeometry()
  const corner: number[] = [],
    index: number[] = []
  for (let i = 0; i <= bits; i++) {
    corner.push(i / bits, -1, 0, i / bits, 1, 0)
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1)
  }
  strip.setAttribute('position', new T.Float32BufferAttribute(corner, 3))
  strip.setIndex(index)
  const star = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) star.set([Math.acos(1 - 1.82 * r()), r() * 2 * PI, r() ** 7, r()], i * 4)
  strip.setAttribute('star', new T.InstancedBufferAttribute(star, 4))
  strip.instanceCount = count
  const stars = new T.Mesh(
    strip,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      uniforms,
      vertexShader: `attribute vec4 star;
uniform float clock, turned, trail;
uniform vec3 pole, over, aside;
varying vec3 tint; varying vec2 st;
vec3 at(float far, float a) { return pole * cos(far) + sin(far) * (over * cos(a) + aside * sin(a)); }
void main() {
  float arc = (.007 + .017 * star.z) / max(.18, sin(star.x)) + abs(trail);
  float a = star.y + turned - position.x * arc * (trail < 0. ? -1. : 1.);
  float wide = .03 + .058 * star.z;
  vec3 d = at(star.x + position.y * wide / 50., a);
  float shine = .46 + 2.1 * star.z;
  shine *= 1. - .3 * step(.5, star.w) * (.5 + .5 * sin(clock * (1.7 + 2. * star.w) + 91. * star.w));
  tint = mix(mix(vec3(.62, .74, 1.), vec3(1.), smoothstep(0., .5, star.w)), vec3(1., .83, .62), smoothstep(.72, 1., star.w));
  tint *= shine * smoothstep(.02, .16, d.y) * mix(1., .55, smoothstep(0., .5, abs(trail)));
  st = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(d * 50., 1.);
}`,
      fragmentShader: `varying vec3 tint; varying vec2 st;
uniform float trail;
void main() {
  // Brightest at the head, and drawn out to nothing behind it.
  float tail = smoothstep(0., .12, st.x) * (1. - st.x), fat = mix(1., .35, st.x);
  gl_FragColor = vec4(tint * 1.5 * max(0., 1. - st.y * st.y / (fat * fat)) * tail, 1.);
  #include <colorspace_fragment>
}`,
    }),
  )
  stars.name = 'Stars'
  stars.frustumCulled = false
  stars.raycast = () => {}
  stars.renderOrder = -1
  root.add(stars)

  // White cliffs of the mainland, far off in the haze: one round hill after another,
  // cut off by the sea.
  const shore: number[] = [],
    top: number[] = [],
    bank: number[] = []
  const parts_ = 900
  for (let i = 0; i <= parts_; i++) {
    const a = (i / parts_) * 2 * PI
    const envelope = 0.5 + 0.5 * sin(a * 3 + 0.6) * cos(a * 2 - 1.1)
    // Round heads, and narrow valleys between them.
    const heads = Math.abs(sin(a * 7.5 + 1.1 * sin(a * 2 + 0.4))) ** 0.7
    const down = 0.5 + 1.5 * envelope + (0.45 + 1.15 * envelope) * heads + 0.07 * sin(a * 41)
    const gap = smoothstep(Math.abs(Math.atan2(sin(a - PI), cos(a - PI))), 0.1, 0.55)
    const high = Math.max(-0.4, down * lerp(0.2, 1, gap) - 0.5)
    for (const k of [0, 1]) {
      shore.push(47.5 * sin(a), k ? high : -0.6, 47.5 * cos(a))
      top.push(high)
    }
    if (i) bank.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1)
  }
  const line = new T.BufferGeometry()
  line.setAttribute('position', new T.Float32BufferAttribute(shore, 3))
  line.setAttribute('top', new T.Float32BufferAttribute(top, 1))
  line.setIndex(bank)
  const mainland = new T.Mesh(
    line,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms,
      vertexShader: `attribute float top;
varying vec3 site; varying float crest;
void main() { site = position; crest = top; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying vec3 site; varying float crest;
uniform sampler2D grain;
void main() {
  float a = atan(site.x, site.z);
  float n = textureLod(grain, vec2(a * .9, .3), 0.).r, f = textureLod(grain, vec2(a * 5.3, .7), 0.).r, g = textureLod(grain, vec2(a * 17., .2), 0.).g;
  // Stains, falls and beds of flint, so that no face is plain.
  vec3 stain = texture2D(grain, vec2(a * 3.1 + site.y * .05, site.y * .16)).rgb;
  // The green down reaches a little way over the edge. Here and there it runs out into the sea.
  float brow = (crest - .06 - .34 * f - .16 * g) * smoothstep(.3, .5, n + .12 * f) - .5 * smoothstep(.42, .3, n);
  float cliff = smoothstep(brow + .03, brow - .03, site.y);
  // Buttresses, one side towards the moon and one away.
  float turn = a * 9. + 1.6 * n + .3 * site.y + .5 * (stain.r - .5), side = abs(fract(turn) - .5) * 2.;
  float rock = .62 + .34 * smoothstep(.25, .8, side) + .1 * (f - .5) + .55 * (stain.r - .5) + .3 * (stain.g - .5);
  rock -= .1 * smoothstep(.62, .5, abs(fract(site.y * 1.9 + .4 * n) - .5) * 2.) * stain.b;
  rock *= .82 + .24 * smoothstep(-.4, 1.4, site.y);
  vec3 green = mix(vec3(.034, .04, .125), vec3(.06, .075, .175), smoothstep(-.5, .0, site.y - crest));
  vec3 c = mix(green, vec3(.25, .265, .44) * rock, cliff);
  c = mix(vec3(.075, .08, .225), c, smoothstep(-.5, .25, site.y));
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`,
    }),
  )
  mainland.name = 'Mainland'
  mainland.raycast = () => {}
  root.add(mainland)

  const moon = parts.piece('Moon')
  moon.scale.setScalar(site.moon.size)
  moon.rotation.set(0.12, -0.35, 0.2)
  moon.traverse((o) => {
    o.castShadow = o.receiveShadow = false
  })
  return {
    moon,
    // The hour can lie between two beats. A trail is the time that has just rushed by.
    draw(hour: number, trail = 0) {
      moonAt(hour, moon.position)
      uniforms.moon.value.copy(moon.position)
      uniforms.turned.value = (-hour / 11) * sweep
      uniforms.trail.value = (-trail / 11) * sweep
    },
  }
}
