import * as T from 'three'
import site from './layout.json' with { type: 'json' }
import { action } from '../../world/craft'
import { noiseMap, skyTime } from '../../world/materials'
import { pondLevel } from './ground'

// A round dew pond. It holds nothing but the sky: the shader follows the reflected
// ray to the moon and the stars, whatever stands in between on the hill.
export function pond(root: T.Group, moon: T.Vector3) {
  const [x, z, r] = site.pond as [number, number, number]
  const uniforms = { moon: { value: moon }, clock: skyTime, grain: { value: noiseMap }, dawn: { value: 0 } }
  const m = new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec3 here; varying vec2 st;
void main() {
  st = position.xy / ${(r + 0.3).toFixed(3)};
  here = (modelMatrix * vec4(position, 1.)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(here, 1.);
}`,
    fragmentShader: `varying vec3 here; varying vec2 st;
uniform vec3 moon; uniform float clock; uniform sampler2D grain;
float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void main() {
  // From far away a pond this small would only ever mirror a finger's breadth of sky.
  // It is seen here as if from the edge of the hollow, and always finds the moon.
  vec3 home = vec3(${x.toFixed(2)}, ${pondLevel.toFixed(3)}, ${z.toFixed(2)});
  vec3 back = normalize(cameraPosition - home);
  vec3 eye = normalize(here - home - back * 6.5);
  // Barely a breath of wind reaches the hollow.
  vec2 w = texture2D(grain, here.xz * .16 + vec2(clock * .006, clock * .004)).rg - .5;
  vec2 v = texture2D(grain, here.xz * .5 - vec2(clock * .012, -clock * .008)).rg - .5;
  vec3 n = normalize(vec3(w.x * .02 + v.x * .008, 1., w.y * .02 + v.y * .008));
  vec3 d = reflect(eye, n);
  d.y = abs(d.y);
  vec3 to = moon - home;
  float course = atan(-back.x, -back.z), bearing = atan(to.x, to.z) - course;
  bearing = atan(sin(bearing), cos(bearing)) * .42;
  float up = asin(back.y) + (atan(to.y, length(to.xz)) - .24) * .55;
  to = 20. * vec3(sin(course + bearing) * cos(up), sin(up), cos(course + bearing) * cos(up));
  vec3 sky = mix(vec3(.105, .098, .27), vec3(.022, .024, .10), smoothstep(.05, .75, d.y));
  vec3 cell = floor(d * 46.);
  vec3 f = d * 46. - cell - .5;
  float star = step(.955, hash(cell)) * smoothstep(.22, .02, length(f));
  sky += vec3(.7, .78, 1.) * star;
  float along = dot(to, d), miss = length(to - d * along), size = ${site.moon.size.toFixed(2)};
  float halo = exp(-max(0., miss - size) * .55);
  sky += vec3(.30, .33, .50) * halo * .55;
  if (miss < size && along > 0.) {
    vec3 at = d * (along - sqrt(size * size - miss * miss)) - to;
    vec3 k = at / size;
    // Face to face with the player, as the real one is.
    vec3 aside = normalize(cross(vec3(0., 1., 0.), to)), over = normalize(cross(to, aside));
    k = vec3(dot(k, aside), dot(k, over), -dot(k, normalize(to)));
    float seas = texture2D(grain, k.xy * .23 + .37).r, pits = texture2D(grain, k.xy * .9 + .1).g;
    float edge = smoothstep(size, size - .12, miss);
    vec3 face = vec3(1.2, 1.2, 1.17) * (.62 + .5 * smoothstep(.35, .62, seas)) * (.86 + .28 * pits) * (.5 + .5 * k.z);
    sky = mix(sky, face, edge);
  }
  float fresnel = .5 + .5 * pow(1. - max(0., dot(-eye, n)), 3.);
  float shore = length(st);
  // Chalk shows through where the water is shallow.
  vec3 deep = mix(vec3(.012, .018, .045), vec3(.16, .20, .24), smoothstep(.62, .98, shore + .1 * (v.x + w.y)));
  vec3 c = deep * (1. - fresnel * .6) + sky * fresnel;
  // The skin of the water shines where it climbs up the bank.
  c += vec3(.30, .36, .46) * exp(-pow((shore - .945) / .012, 2.)) * .5;
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`,
  })
  const water = action(new T.Mesh(new T.CircleGeometry(r + 0.3, 72), m), 'pond', 'Dew pond')
  water.name = 'Dew pond'
  water.rotation.x = -Math.PI / 2
  water.position.set(x, pondLevel, z)
  root.add(water)
  return uniforms
}
