import * as T from 'three'
import { picture } from '../../world/detail'
import { noiseMap, skyTime } from '../../world/materials'
import { action } from '../../world/craft'
import site from './layout.json' with { type: 'json' }
import { moonFace } from './moon'
import { river, starList } from './stars'
import { dawn, morningSky, sunAt } from './day'

const { sin, cos, PI } = Math
const { lerp } = T.MathUtils
const rad = PI / 180
// The pole star stands above the tall stone, and the whole night turns around it.
export const pole = new T.Vector3(0, sin(8.6 * rad), -cos(8.6 * rad))
const over = new T.Vector3(0, 1, 0).cross(pole).normalize(),
  aside = pole.clone().cross(over)
// The water of the lake ends long before the horizon. From there on the sky draws the sea,
// up to a level line this far from the eye.
export const brink = 150
const horizon = `
// How far something stands above the horizon, which is level and straight in every picture.
float above(vec3 d) {
  vec2 ahead = -normalize(vec2(viewMatrix[0][2], viewMatrix[2][2]));
  return d.y / max(.05, dot(d.xz, ahead)) + cameraPosition.y / ${brink.toFixed(1)};
}
`
export const shoreless = `${horizon}float clearOf(vec3 d) { float up = above(d), fine = fwidth(up); return smoothstep(-fine, fine, up); }
`
// How far the stars turn from dusk to dawn.
const sweep = 0.92

// Moon and light walk the same arc in the same eleven steps. The moon is infinitely far
// away, so it hangs in the same place for every eye. The light spreads its bearing and
// its height wider: with the true ones it would only ever reach the back of the hill.
export function moonAt(hour: number, to = new T.Vector3()) {
  const { across, low, high } = site.moon
  const f = (hour / 11) * 2 - 1,
    a = f * across * rad,
    // Past the end of the night it sinks into the sea.
    up = (low + high * cos((f * PI) / 2) - 30 * Math.max(0, Math.abs(f) - 1)) * rad
  return to.set(sin(a) * cos(up), sin(up), -cos(a) * cos(up))
}
export function lightFrom(hour: number, to = new T.Vector3()) {
  const f = (hour / 11) * 2 - 1,
    a = f * site.moon.turn * rad,
    up = lerp(0.6, 0.94, cos((f * PI) / 2))
  return to.set(sin(a) * cos(up), sin(up), -cos(a) * cos(up)).multiplyScalar(30)
}

// Half the breadth of the moon, as a share of half the height of the picture. It takes
// up the same part of every window, wide or tall.
export const breadth = `
float breadth() { return min(.205, .27 * projectionMatrix[1][1] / projectionMatrix[0][0]); }
`
// Everything in the sky only knows directions, never a place.
export const away = `
vec4 aloft(vec3 d) { vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * d, 1.); return p.xyww; }
${breadth}`
// A place to point at, that keeps in front of the moon wherever the camera goes, or beside it:
// "aside" counts in half moons.
class Aloft extends T.LOD {
  private readonly right = new T.Vector3()
  constructor(
    private readonly what: T.Mesh,
    private readonly way: T.Vector3,
    private readonly aside = 0,
  ) {
    super()
    this.add(what)
  }
  override update(camera: T.PerspectiveCamera) {
    if (picture.eye && camera !== picture.eye) return
    const e = camera.projectionMatrix.elements
    this.what.position.setFromMatrixPosition(camera.matrixWorld).addScaledVector(this.way, 60)
    const half = (60 * Math.min(0.205, (0.27 * e[5]!) / e[0]!)) / e[5]!
    this.right.setFromMatrixColumn(camera.matrixWorld, 0)
    this.what.position.addScaledVector(this.right, this.aside * half)
    this.what.quaternion.setFromRotationMatrix(camera.matrixWorld)
    this.what.scale.setScalar(half)
    this.what.updateMatrixWorld()
  }
}

export function heaven(root: T.Group, software = false) {
  const uniforms = {
    grain: { value: noiseMap },
    face: { value: moonFace(software ? 256 : 768) },
    clock: skyTime,
    turned: { value: 0 },
    hail: { value: 0 },
    trail: { value: 0 },
    tall: { value: 900 },
    moon: { value: moonAt(0) },
    pole: { value: pole },
    over: { value: over },
    aside: { value: aside },
    dawn,
    sun: { value: sunAt(0) },
  }
  const show = (o: T.Mesh | T.Points, name: string, order: number) => {
    o.name = name
    o.frustumCulled = false
    o.raycast = () => {}
    o.renderOrder = order
    root.add(o)
    return o
  }
  show(
    new T.Mesh(
      new T.SphereGeometry(1, 48, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms,
        vertexShader: `varying vec3 way; varying float small;
${away}
void main() { way = position; small = breadth() / projectionMatrix[1][1]; gl_Position = aloft(position); }`,
        fragmentShader: `varying vec3 way; varying float small;
${shoreless}uniform sampler2D grain;
uniform float turned, dawn, hail;
uniform vec3 moon, sun, pole, over, aside;
${morningSky}
void main() {
  vec3 n = normalize(way);
  // Clear and almost black, with a breath of light along the sea.
  vec3 c = mix(vec3(.0125, .0185, .034), vec3(.0082, .0098, .0165), smoothstep(-.09, .16, n.y));
  c = mix(c, vec3(.0068, .0076, .012), smoothstep(.16, .8, n.y));
  // The milky way: dust of light, with dark lanes in it.
  float u = dot(n, over), v = dot(n, aside), co = cos(turned), si = sin(turned);
  vec3 m = vec3(u * co + v * si, v * co - u * si, dot(n, pole));
  vec3 axis = normalize(vec3(${river.join(',')}));
  float band = dot(m, axis);
  vec3 first = normalize(cross(axis, vec3(0., 0., 1.))), second = cross(axis, first);
  vec2 q = vec2(atan(dot(m, first), dot(m, second)) / 6.2831853, band * .5);
  float dust = textureLod(grain, q * vec2(4., 3.1), 0.).r * .55 + textureLod(grain, q * vec2(11., 8.3), 0.).r * .3 + textureLod(grain, q * vec2(29., 21.), 0.).g * .15;
  float lane = smoothstep(.46, .66, textureLod(grain, q * vec2(6., 4.7) + .4, 0.).r + .25 * (dust - .5)) * exp(-pow((band + .02) / .07, 2.));
  c += vec3(.026, .032, .044) * exp(-pow(band / .15, 2.)) * smoothstep(.34, .7, dust) * (1. - .85 * lane) * smoothstep(-.08, .1, n.y);
  // Only close around the moon does the sky grow light.
  float off = acos(clamp(dot(n, moon), -1., 1.)) / small;
  c += vec3(.092, .112, .142) * exp(-max(0., off - 1.) * 2.6) + vec3(.017, .024, .038) * exp(-off * .36);
  // A ring around the moon, when it waits to be touched.
  c += vec3(.30, .36, .46) * hail * exp(-pow((off - 1.34) / .085, 2.));
  float up = above(n), aside_ = atan(n.x, -n.z) - atan(moon.x, -moon.z);
  float mist = .8 * exp(-abs(up) * thick);
  c = mix(c, misty(abs(aside_) / small), mist);
  // The haze on the water lies in sea.ts.
  vec3 sea = nightSea(cameraPosition.y / ${brink.toFixed(1)} - up);
  if (dawn > 0.) morning(n, up, c, sea);
  c = mix(sea, c, clearOf(n));
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`,
      }),
    ),
    'Night sky',
    9,
  )

  // Seen while time stands still, a star is a point. Its brightness is its size.
  const list = starList(software ? 900 : 7200)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array((list.length / 4) * 3), 3))
  g.setAttribute('star', new T.BufferAttribute(list, 4))
  const common = { transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms }
  const turning = `uniform float clock, turned, trail, tall, dawn;
uniform vec3 pole, over, aside, moon;
${away}${horizon}
vec3 at(float far, float a) { return pole * cos(far) + sin(far) * (over * cos(a) + aside * sin(a)); }
vec3 warmth(float w) { return mix(mix(vec3(.60, .74, 1.), vec3(.96, .97, 1.), smoothstep(0., .4, w)), vec3(1., .70, .44), smoothstep(.45, 1., w)); }
// The bright sky around the moon drowns the small ones.
float seen(vec3 d, float bright) {
  float off = acos(clamp(dot(d, moon), -1., 1.)) * projectionMatrix[1][1] / breadth();
  return smoothstep(.55 + .3 * bright, .1 + .4 * bright, dawn) * smoothstep(.0, .1, above(d)) * smoothstep(1., 1. + 1.6 * (1. - bright), off);
}`
  show(
    new T.Points(
      g,
      new T.ShaderMaterial({
        ...common,
        vertexShader: `attribute vec4 star;
varying vec3 tint; varying float core;
${turning}
void main() {
  vec3 d = at(star.x, star.y + turned);
  float shine = star.z * (1. + .16 * sin(clock * (1.3 + 3. * fract(star.y * 7.)) + star.y * 91.));
  float scale = tall / 900.;
  gl_PointSize = max(2.2, (1.7 + 9.6 * pow(star.z, 1.5)) * scale);
  core = gl_PointSize;
  tint = warmth(star.w) * seen(d, star.z) * mix(.34, 2.8, pow(shine, .8)) * (1. - smoothstep(.02, .2, abs(trail)));
  gl_Position = aloft(d);
}`,
        fragmentShader: `varying vec3 tint; varying float core;
void main() {
  float r = length(gl_PointCoord - .5) * 2.;
  float disc = smoothstep(.62, .62 - 2.6 / core, r) + .16 * pow(max(0., 1. - r), 2.);
  gl_FragColor = vec4(tint * disc, 1.);
  #include <colorspace_fragment>
}`,
      }),
    ),
    'Stars',
    -2,
  )
  // When time runs, each of them draws its arc around the pole.
  const bits = 22,
    corner: number[] = [],
    index: number[] = []
  for (let i = 0; i <= bits; i++) {
    corner.push(i / bits, -1, 0, i / bits, 1, 0)
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1)
  }
  const strip = new T.InstancedBufferGeometry()
  strip.setAttribute('position', new T.Float32BufferAttribute(corner, 3))
  strip.setAttribute('star', new T.InstancedBufferAttribute(list.slice(0, 4 * (software ? 300 : 2600)), 4))
  strip.setIndex(index)
  const arcs = show(
    new T.Mesh(
      strip,
      new T.ShaderMaterial({
        ...common,
        side: T.DoubleSide,
        vertexShader: `attribute vec4 star;
varying vec3 tint; varying vec2 st;
${turning}
void main() {
  float a = star.y + turned - position.x * trail;
  vec3 d = at(star.x, a);
  vec4 p = aloft(d), q = aloft(at(star.x, a + .01));
  vec2 shape = vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.);
  vec2 run = normalize((q.xy / q.w - p.xy / p.w) * shape + 1e-6);
  float wide = max(1.1, (.8 + 2.6 * star.z) * tall / 900.) * 2. / tall;
  p.xy += vec2(-run.y, run.x) / shape * position.y * wide * p.w;
  tint = warmth(star.w) * seen(d, star.z) * mix(.12, 1.5, star.z) * smoothstep(.0, .12, abs(trail));
  st = position.xy;
  gl_Position = p;
}`,
        fragmentShader: `varying vec3 tint; varying vec2 st;
void main() {
  gl_FragColor = vec4(tint * max(0., 1. - st.y * st.y) * pow(max(0., 1. - st.x), .7), 1.);
  #include <colorspace_fragment>
}`,
      }),
    ),
    'Star trails',
    -2,
  )

  // The moon: always a perfect circle, however wide the lens is.
  show(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        uniforms,
        vertexShader: `varying vec2 st; varying vec3 way;
uniform vec3 moon;
${away}
void main() {
  st = position.xy * 1.02;
  vec4 p = aloft(moon);
  p.xy += st * breadth() * vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.) * p.w;
  vec2 at = p.xy / p.w;
  way = transpose(mat3(viewMatrix)) * vec3((at.x + projectionMatrix[2][0]) / projectionMatrix[0][0], (at.y + projectionMatrix[2][1]) / projectionMatrix[1][1], -1.);
  gl_Position = p;
}`,
        fragmentShader: `varying vec2 st; varying vec3 way;
${shoreless}uniform sampler2D face; uniform float dawn;
void main() {
  float r = length(st), soft = fwidth(r);
  if (r > 1. + soft) discard;
  // It leans a little, as it does over the northern sea.
  vec2 p = mat2(.956, -.292, .292, .956) * st;
  vec3 c = texture2D(face, p * .5 + .5).rgb;
  c *= c * 1.2;
  c *= vec3(1.42, 1.42, 1.38) * (1. - .16 * pow(r, 5.));
  gl_FragColor = vec4(c, smoothstep(1., 1. - 1.5 * soft, r) * clearOf(way) * (1. - .8 * dawn));
  #include <colorspace_fragment>
}`,
      }),
    ),
    'Moon',
    -1,
  )
  const unseen = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  const hold = action(new T.Mesh(new T.SphereGeometry(1.1, 16, 12), unseen), 'moon', 'Moon')
  hold.name = 'Moon to hold'
  const lofts = [new Aloft(hold, uniforms.moon.value)]
  // A touch beside the moon moves it on by one beat, to that side.
  const beside = new T.PlaneGeometry(1.7, 2.4)
  for (const [id, name, side] of [
    ['earlier', 'One beat earlier', -1],
    ['later', 'One beat later', 1],
  ] as const) {
    const o = action(new T.Mesh(beside, unseen), id, name)
    o.name = 'Sky beside the moon'
    lofts.push(new Aloft(o, uniforms.moon.value, side * 1.9))
  }
  root.add(...lofts)
  return {
    uniforms,
    moon: uniforms.moon.value,
    sun: uniforms.sun.value,
    // The hour can lie between two beats. A trail is the time that has just rushed by.
    draw(hour: number, trail = 0) {
      moonAt(hour, uniforms.moon.value)
      // The mark for the keyboard is set before the picture is drawn, and follows these.
      if (picture.eye) for (const loft of lofts) loft.update(picture.eye as T.PerspectiveCamera)
      uniforms.turned.value = (-hour / 11) * sweep
      uniforms.trail.value = (-trail / 11) * sweep
      uniforms.tall.value = picture.height
      arcs.visible = Math.abs(trail) > 0.001
    },
  }
}
