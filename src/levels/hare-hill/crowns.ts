import * as T from 'three'
import { picture } from '../../world/detail'
import { ground, spots } from './ground'
import { tints } from './ghost'
import { beats, hares, stones, type Nights } from './rules'
import { placeAt } from './stride'
import { seatTop } from './stones'

// Over every stone that somebody sits on in this night stands a small picture of the path of
// the moon, with a pearl for each hour. A large pearl means that a hare sits there, and hares
// that come at other hours have rows of their own. A ring runs along with the moon. So a
// single look tells when the hedges of this stone are open.
const radius = 1.02,
  row = 0.23,
  // Half of the arc, in degrees from its top.
  reach = 100
export function crowns(root: T.Group) {
  const rows = Array.from({ length: stones.length * hares }, () => new T.Vector2(0, -1))
  const uniforms = {
    rows: { value: rows },
    tints: { value: tints },
    hour: { value: 0 },
    tall: { value: 900 },
    strength: { value: 1 },
    chosen: { value: -1 },
    called: { value: -1 },
    // The hare that is awake. Its pearls appear as the night goes on.
    awake: { value: 0 },
  }
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3))
  g.setIndex([0, 1, 2, 2, 1, 3])
  const spot = new T.InstancedBufferAttribute(new Float32Array(stones.length * 4), 4)
  stones.forEach((place, i) => {
    const [x, z] = spots[place]!
    spot.setXYZW(i, x, ground(x, z) + seatTop + 0.5, z, i)
  })
  g.setAttribute('spot', spot)
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      // They are the last to be drawn, and what lies behind them must not cast its shade on them.
      depthWrite: true,
      // Light on top of a breath of shade, or it would be lost in front of blossoms.
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 spot; uniform float tall;
varying vec2 st; varying float size; flat varying int stone;
void main() {
  stone = int(spot.w + .5);
  vec4 p = modelViewMatrix * vec4(spot.xyz, 1.);
  // Never too small to be read, however far away.
  float metre = projectionMatrix[1][1] * tall / (-2. * p.z);
  size = max(1., .024 * tall / (${radius} * metre));
  st = position.xy * ${(radius + row * (hares - 1) + 0.3).toFixed(2)};
  vec4 near = p * (1. - 1.1 / length(p.xyz));
  near.w = 1.;
  near = projectionMatrix * near;
  p.xy += st * size;
  gl_Position = projectionMatrix * p;
  // Twigs in front of it do not hide it.
  gl_Position.z = near.z / near.w * gl_Position.w;
}`,
      fragmentShader: `uniform vec2 rows[${stones.length * hares}]; uniform vec3 tints[${tints.length}];
uniform float hour, strength, chosen, called, awake;
varying vec2 st; varying float size; flat varying int stone;
const float turn = ${((reach * Math.PI) / 180).toFixed(5)}, step_ = turn * 2. / ${beats}.;
bool has(int mask, float h) { return h > -.5 && h < ${beats}.5 && ((mask >> int(h + .5)) & 1) == 1; }
void main() {
  float far = length(st), at = (atan(st.x, st.y) / turn + 1.) * ${(beats / 2).toFixed(2)};
  float k = floor((far - ${radius}) / ${row} + .5);
  float pixel = fwidth(far), edge = pixel * .7;
  vec3 light = vec3(0.);
  float shade = 0.;
  int n = 0;
  for (int i = 0; i < ${hares}; i++) if (rows[stone * ${hares} + i].y > -.5) n++;
  if (n == 0) discard;
  // The nearest pearl of the nearest row.
  float line = clamp(k, 0., float(n - 1)), h = clamp(floor(at + .5), 0., ${beats}.);
  float away = far - ${radius} - line * ${row};
  vec2 r = rows[stone * ${hares} + int(line + .5)];
  int mask = int(r.x + .5);
  float along = (at - h) * step_ * far, d = length(vec2(along, away));
  bool own = abs(r.y - awake) < .5;
  bool on = has(mask, h) && (!own || h < hour + .3);
  float now = smoothstep(.6, .2, abs(h - hour)), past = own ? 0. : step(h + .5, hour);
  float power = mix(1., .4, past);
  if (chosen > -.5) power *= abs(r.y - chosen) < .5 ? 1.2 : .25;
  if (called > -.5 && r.y > called - .5) power *= .2;
  vec3 tone = tints[int(r.y + .5)];
  // Hours that follow each other hang on one thread. A faint one runs through all of them.
  float low = floor(at), inside = step(0., at) * step(at, ${beats}.);
  bool tied = has(mask, low) && has(mask, low + 1.) && (!own || low + 1. < hour + .3);
  float fine = max(.016, pixel * .8), line_ = smoothstep(fine + edge, fine - edge, abs(away)) * inside;
  light = line_ * (tied ? tone * .75 * power : vec3(.16, .2, .27));
  shade = tied ? max(line_, .3 * inside * smoothstep(.12, .02, abs(away))) : .5 * line_;
  if (on) {
    float big = clamp(pixel * 2.1, .1, .15) * mix(1., .74, past) * (1. + .16 * now);
    float pearl = smoothstep(big + edge, big - edge, d);
    // A pearl in the light of the moon: bright above, a thin light rim below.
    vec2 q = vec2(st.x * away / far + st.y * along / far, st.y * away / far - st.x * along / far) / big;
    float bulge = sqrt(max(0., 1. - dot(q, q)));
    float glow = .34 + .7 * max(0., dot(vec3(q, bulge), vec3(-.3, .67, .68))) + .22 * pow(1. - bulge, 3.);
    float glint = smoothstep(.34, .1, length(q - vec2(-.24, .4)));
    vec3 body = mix(tone * tone, vec3(1.), .16 + .5 * now) * glow * (1.05 + .5 * now) + .5 * glint;
    light = mix(light, body * power, pearl);
    float halo = exp(-max(0., d - big) * mix(26., 12., now)) * (1. - pearl);
    light += tone * halo * mix(.2, .55, now) * power;
    shade = max(shade, max(pearl * mix(1., .7, past), .4 * smoothstep(big + .1, big, d)));
  } else {
    float small = max(.03, pixel * .8), speck = smoothstep(small + edge, small - edge, d);
    light = mix(light, vec3(.36, .43, .54), speck);
    shade = max(shade, .8 * speck);
  }
  // The moon itself, on its way across all rows.
  float swing = (hour / ${(beats / 2).toFixed(2)} - 1.) * turn;
  vec2 to = vec2(sin(swing), cos(swing));
  float up = clamp(dot(st, to), ${radius}, ${radius} + float(n - 1) * ${row});
  float rim = length(st - to * up);
  float ring = smoothstep(fine + edge, fine - edge, abs(rim - .175));
  light += vec3(.62, .72, .9) * (ring * .8 + .16 * smoothstep(.3, .12, rim) * step(.175, rim));
  shade = max(shade, .5 * ring);
  if (max(shade, light.g) * strength < .03) discard;
  gl_FragColor = vec4(light * strength, shade * strength);
  #include <colorspace_fragment>
}`,
    }),
  )
  mesh.name = 'Crowns'
  mesh.frustumCulled = false
  mesh.renderOrder = 8
  mesh.raycast = () => {}
  root.add(mesh)
  return {
    show(s: Nights) {
      uniforms.awake.value = s.length - 1
      let some = false
      stones.forEach((stone, i) => {
        const here: T.Vector2[] = []
        s.forEach((run, hare) => {
          let mask = 0
          for (let h = 0; h <= beats; h++)
            if ((hare < s.length - 1 || h < run.length) && placeAt(run, h) === stone) mask |= 1 << h
          if (mask) here.push(new T.Vector2(mask, hare))
        })
        for (let k = 0; k < hares; k++) rows[i * hares + k]!.copy(here[k] ?? new T.Vector2(0, -1))
        some ||= here.length > 0
      })
      mesh.visible = some
    },
    draw(hour: number, chosen: number, called: number, strength: number) {
      uniforms.hour.value = hour
      uniforms.chosen.value = chosen
      uniforms.called.value = called
      uniforms.strength.value = strength
      uniforms.tall.value = picture.height
    },
  }
}
