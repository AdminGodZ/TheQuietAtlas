import * as T from 'three'
import site from './layout.json' with { type: 'json' }
import { action } from '../../world/craft'
import { noiseMap, skyTime } from '../../world/materials'
import { pondLevel } from './ground'
import { dawn } from './day'

// A round dew pond. It holds nothing but the sky: the shader follows the reflected
// ray to the moon and the stars, whatever stands in between on the hill.
export function pond(root: T.Group, moon: T.Vector3) {
  const [x, z, r] = site.pond as [number, number, number]
  const uniforms = {
    moon: { value: moon },
    clock: skyTime,
    grain: { value: noiseMap },
    dawn,
    ring: { value: 9 },
  }
  const m = new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec3 here; varying vec2 st;
void main() {
  st = position.xy / ${(r - 0.02).toFixed(3)};
  here = (modelMatrix * vec4(position, 1.)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(here, 1.);
}`,
    fragmentShader: `varying vec3 here; varying vec2 st;
uniform vec3 moon; uniform float clock, dawn, ring; uniform sampler2D grain;
// The face of the moon: seas, and craters with bright rims.
float pit(vec2 p, vec2 at, float r) {
  float d = length(p - at) / r;
  return .5 * exp(-pow((d - 1.) / .16, 2.)) - .34 * smoothstep(1., .7, d) * (1. + .5 * dot(p - at, vec2(.7, .6)) / r);
}
float craters(vec2 p) {
  float c = pit(p, vec2(.42, .46), .15) + pit(p, vec2(-.12, -.66), .13) + pit(p, vec2(.62, -.1), .11) + pit(p, vec2(.2, -.32), .09);
  c += pit(p, vec2(-.68, -.3), .1) + pit(p, vec2(.36, .1), .07) + pit(p, vec2(.5, -.5), .08) + pit(p, vec2(-.3, .74), .1);
  return c + .7 * (pit(p, vec2(-.42, -.5), .055) + pit(p, vec2(.05, .62), .06) + pit(p, vec2(.74, .24), .06) + pit(p, vec2(.1, -.86), .05));
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  // From far away a pond this small would only ever mirror a finger's breadth of sky.
  // It is seen here as if from the edge of the hollow, and always finds the moon.
  vec3 home = vec3(${x.toFixed(2)}, ${pondLevel.toFixed(3)}, ${z.toFixed(2)});
  vec3 back = normalize(cameraPosition - home), right = normalize(vec3(back.z, 0., -back.x)), over_ = cross(back, right);
  // Barely a breath of wind reaches the hollow.
  vec2 p = here.xz;
  vec2 w = vec2(sin(p.x * 3.1 + 1.7 * sin(p.y * 2.3 + clock * .31) + clock * .5), sin(p.y * 3.7 + 1.4 * sin(p.x * 1.9 - clock * .27) - clock * .43));
  vec2 v = vec2(sin(p.y * 13. + 2. * w.x + clock * .9), sin(p.x * 11. + 2. * w.y - clock * .8));
  // Rings run out from a touch and come back from the bank.
  float r = length(st), wave = 0.;
  for (int i = 0; i < 2; i++) {
    float front = i < 1 ? ring * .8 : 2. - ring * .8;
    wave += sin((r - front) * 46.) * exp(-pow((r - front) / .16, 2.)) * exp(-ring * 1.1) * step(.02, front);
  }
  w += st / max(r, .05) * wave * 9.;
  // Where in the sky the water looks, as angles aside and up from the middle.
  vec2 q = vec2(dot(here - home, right), -dot(here - home, over_)) / 6.5 + .0008 * w + .0002 * v;
  float rise = asin(back.y);
  vec3 to = moon;
  float course = atan(-back.x, -back.z), bearing = atan(to.x, to.z) - course;
  bearing = atan(sin(bearing), cos(bearing));
  // However far round the moon stands, the pond keeps hold of it.
  vec2 at = vec2(-.125 * bearing / (.6 + abs(bearing)), (atan(to.y, length(to.xz)) - .42) * .05 - .008);
  vec3 sky = mix(vec3(.030, .042, .068), vec3(.009, .012, .022), smoothstep(.05, .75, rise + q.y));
  vec2 far = vec2(course - q.x, rise + q.y) * 58.;
  vec2 cell = floor(far), f = far - cell - .5;
  float pick = hash(cell);
  f += .5 * vec2(fract(pick * 37.) - .5, fract(pick * 71.) - .5);
  sky += vec3(.8, .86, 1.) * step(.86, pick) * smoothstep(.09 + .1 * fract(pick * 91.), .0, length(f)) * 1.5;
  float size = .043, miss = length(q - at);
  sky += vec3(.10, .125, .16) * exp(-max(0., miss - size) * 40.);
  if (miss < size) {
    // Upside down, as in every mirror.
    vec2 k = (q - at) / size * vec2(1., -1.);
    float seas = texture2D(grain, k * .115 + vec2(.61, .13)).r + .3 * (texture2D(grain, k * .41).g - .5);
    seas = smoothstep(.42, .64, seas);
    float round_ = sqrt(max(0., 1. - dot(k, k)));
    vec3 face = mix(vec3(1.62, 1.6, 1.5), vec3(.92, .97, 1.1), .75 * seas) * (1. + .26 * craters(k) * (1. - .6 * seas)) * (.7 + .3 * round_);
    sky = mix(sky, face, smoothstep(size, size - .003, miss));
  }
  vec3 morning = mix(vec3(.86, .62, .46), vec3(.20, .33, .50), smoothstep(.1, .8, rise + q.y * 3. + .04 * w.x));
  sky = mix(sky, morning, smoothstep(.1, .8, dawn));
  // The far bank and its grass stand on their heads along the edge.
  vec2 ahead = -normalize(back.xz);
  vec2 lie = vec2(st.x, -st.y);
  float over = dot(lie, ahead), side = dot(lie, vec2(-ahead.y, ahead.x));
  float rim = sqrt(max(0., 1. - side * side)) - over + .012 * w.x;
  float blades = texture2D(grain, vec2(side * 3.1, .3)).r * .16 + texture2D(grain, vec2(side * 11., .7)).g * .1;
  sky = mix(sky, vec3(.008, .014, .016), smoothstep(.02, -.02, rim - .03 - blades));
  float fresnel = .5 + .5 * pow(1. - max(0., back.y), 3.);
  float shore = length(st);
  // Chalk shows through where the water is shallow.
  vec3 deep = mix(vec3(.006, .010, .016), vec3(.10, .125, .14) * (1. + 1.6 * dawn), smoothstep(.7, 1.02, shore + .015 * (v.x + w.y)));
  vec3 c = deep * (1. - fresnel * .6) + sky * fresnel;
  // The skin of the water shines where it climbs up the bank.
  c += vec3(.30, .36, .42) * exp(-pow((shore - .985) / .007, 2.)) * .35;
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`,
  })
  const water = action(new T.Mesh(new T.CircleGeometry(r - 0.02, 96), m), 'dew', 'Dew pond')
  water.name = 'Dew pond'
  water.rotation.x = -Math.PI / 2
  water.position.set(x, pondLevel + 0.012, z)
  root.add(water)
  return uniforms
}
