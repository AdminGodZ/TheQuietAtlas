import * as T from 'three'
import { waveSource } from '../../physics/waves'
import { noiseMap } from '../../world/materials'
import type { WorldContext } from '../../game/types'
import site from './layout.json' with { type: 'json' }
import { middleX, middleZ } from './ground'
import { breadth, brink } from './heaven'
import { dawn, morningGlow } from './day'
import { bearing, place } from './landing'

const { side, front, back, lobes } = site.hill
const f = (x: number) => x.toFixed(4)
// What lies on the dark water: one long broken path under the moon, and a thin line of
// surf along the cliffs and around the rocks. The water itself belongs to the lake.
export function sea(root: T.Group, world: WorldContext, moon: T.Vector3, sun: T.Vector3, rocks: T.Vector4[]) {
  const uniforms = {
    moon: { value: moon },
    sun: { value: sun },
    dawn,
    grain: { value: noiseMap },
    time: { value: 0 },
    rocks: { value: rocks },
  }
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    // Light is added to the water, except where the water itself is drawn over.
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.OneFactor,
    uniforms,
    vertexShader: `uniform float time;
varying vec3 site; varying float small;
${breadth}${waveSource()}
void main() {
  small = breadth() / projectionMatrix[1][1];
  site = (modelMatrix * vec4(position, 1.)).xyz;
  site.y += swellAt(site.xz, time);
  // A little nearer to the eye than the water that it lies on.
  vec4 p = viewMatrix * vec4(site, 1.);
  p.xyz *= 1. - .12 / length(p.xyz);
  gl_Position = projectionMatrix * p;
}`,
    fragmentShader: `uniform float time, dawn;
uniform vec3 moon, sun;
uniform vec4 rocks[${rocks.length}];
uniform sampler2D grain;
varying vec3 site; varying float small;
${waveSource()}
${morningGlow}
float edge(float a) {
  float x = sin(a), z = cos(a), k = 1.;
  ${(lobes as [number, number, number][]).map(([s, n, p]) => `k += ${f(s)} * sin(${f(n)} * a + ${f(p)});`).join('\n  ')}
  return k / length(vec2(x / ${f(side)}, z / (z > 0. ? ${f(front)} : ${f(back)})));
}
float line(float d, float at, float wide) { return smoothstep(wide, wide * .25, abs(d - at)); }
void main() {
  vec2 p = site.xz, from = p - cameraPosition.xz;
  float range = length(from);
  // The path lies under the moon and widens towards the eye.
  // In the morning it is the sun that lays it.
  float day = step(.42, dawn), power = day > .5 ? smoothstep(.55, 1., dawn) : smoothstep(.4, .1, dawn);
  vec2 way = normalize(mix(moon.xz, sun.xz, day));
  float ahead = dot(from, way), off = dot(from, vec2(-way.y, way.x));
  float drift = texture2D(grain, vec2(ahead * .021, .3 + time * .004)).r - .5;
  float wide = .5 + .034 * ahead * (.55 + .45 * smoothstep(20., 60., ahead) + 2.1 * smoothstep(48., 120., ahead));
  float d = (off + 1.6 * drift) / wide;
  float path = exp(-d * d) * step(0., ahead);
  // Each wave carries its own glint. Far out they run together into one gleam.
  vec2 q = vec2(off, ahead);
  float a = texture2D(grain, q * vec2(.041, .21) + vec2(time * .003, -time * .013)).g;
  float b = texture2D(grain, q * vec2(.113, .43) + vec2(-time * .006, -time * .021)).g;
  float c = texture2D(grain, q * vec2(.23, 1.03) + vec2(time * .011, time * .017)).g;
  float crest = .5 * a + .32 * b + .18 * c;
  float far = smoothstep(38., 105., range);
  float cut = mix(.66, mix(.47, .43, far), path);
  float glint = smoothstep(cut, cut + .07, crest);
  float shine = path * mix(glint * (1.1 + 1.2 * path), .3 + .3 * smoothstep(.36, .6, crest), far * .85);
  // A few lost sparks to both sides.
  shine += .34 * exp(-d * d * .07) * smoothstep(.61, .70, crest) * (1. - .6 * far) * step(0., ahead);
  vec3 light = mix(vec3(.86, .95, 1.), vec3(1.5, .92, .5), day) * shine * power * .95;
  // Surf: three thin rims that come in one after the other, broken here and there.
  vec2 h = p - vec2(${f(middleX)}, ${f(middleZ)});
  float shore = length(h) - edge(atan(h.x, h.y)) - .74;
  for (int i = 0; i < ${rocks.length}; i++) {
    vec4 r = rocks[i];
    shore = min(shore, length((p - r.xy) / vec2(1., r.w)) - r.z);
  }
  if (shore < 3.4) {
    float n = texture2D(grain, p * .13).r - .5, k = texture2D(grain, p * .61 + time * .006).g - .5, s = texture2D(grain, p * 2.3 - time * .02).g;
    shore += .5 * n + .3 * k;
    float foam = line(shore, .08, .13) * smoothstep(.3, .5, s);
    for (int i = 0; i < 3; i++) {
      float t = fract(time * .055 + float(i) / 3.);
      foam += line(shore, 2.1 - 1.95 * t, .05 + .03 * t) * smoothstep(0., .3, t) * (1. - .4 * t) * smoothstep(.47, .62, s * .5 + .5 * (k + .5) + .1 * t);
    }
    light += mix(vec3(.30, .345, .39), vec3(.6, .56, .52), dawn) * min(1., foam);
  }
  // The path runs on to the horizon.
  float front = dot(site - cameraPosition, -normalize(vec3(viewMatrix[0][2], 0., viewMatrix[2][2])));
  light *= smoothstep(${f(brink)}, ${f(brink - 6)}, front);
  // Haze lies on the water, thickest where it meets the sky.
  // It ends exactly where the sky begins to show, within the same pixel.
  float below = (site.y - cameraPosition.y) / max(front, 1.) + cameraPosition.y / ${f(brink)}, fine_ = fwidth(below);
  float edge_ = 1. - smoothstep(-fine_, fine_, below);
  if (dawn < .5 && front > 1.) {
    float off = atan(from.x, -from.y) - atan(moon.x, -moon.z);
    float mist = .8 * exp(min(0., below) * thick) * smoothstep(.5, 0., dawn);
    light = mix(light, max(vec3(0.), misty(abs(off) / small) - darkness), mist * edge_);
  }
  if (dawn > 0. && front > 1.) {
    float late = smoothstep(.45, 1., dawn), near = .5 + .5 * dot(normalize(from), normalize(sun.xz));
    float haze = .75 * exp(min(0., below) * 30.) * smoothstep(0., .5, dawn);
    light = mix(light, max(vec3(0.), glowing(near, late) - faraway(late)), haze * edge_);
  }
  // The boat is dry inside.
  vec2 hull = mat2(${f(Math.cos(bearing))}, ${f(Math.sin(bearing))}, ${f(-Math.sin(bearing))}, ${f(Math.cos(bearing))}) * (p - vec2(${f(place[0])}, ${f(place[1])}));
  hull = pow(abs(hull) / vec2(.64, 1.66), vec2(2.6));
  light *= smoothstep(.9, 1.05, hull.x + hull.y);
  // The lake ends far out. Before it does, it turns into the still sea that the sky draws.
  float rim = max(abs(p.x), abs(p.y)), still_ = smoothstep(46., 80., rim) * step(rim, 84.5);
  light += still_ * mix(nightSea(-below + cameraPosition.y / ${f(brink)}), faraway(smoothstep(.45, 1., dawn)), smoothstep(0., .5, dawn));
  gl_FragColor = vec4(light, still_);
  #include <colorspace_fragment>
}`,
  })
  // One piece on the moving water of the lake, and a flat one all around it.
  const reach = 84,
    wide = brink + 200
  const square = (r: number) => [-1, 1, 1, -1].map((x, i) => new T.Vector2(x * r, (i < 2 ? -1 : 1) * r))
  const around = new T.Shape(square(wide))
  around.holes.push(new T.Path(square(reach)))
  for (const shape of [new T.PlaneGeometry(reach * 2, reach * 2, 60, 60), new T.ShapeGeometry(around)]) {
    const plane = new T.Mesh(shape.rotateX(-Math.PI / 2), m)
    plane.name = 'Moonlight on the sea'
    plane.raycast = () => {}
    plane.renderOrder = -3
    root.add(plane)
  }
  return () => (uniforms.time.value = world.lake.time)
}
