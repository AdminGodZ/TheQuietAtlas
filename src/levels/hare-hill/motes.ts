import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'
import { tints } from './ghost'

const { sin } = Math
// Ghosts leave a little of themselves behind wherever they go.
const each = 64

// Seeds of light. Each circles slowly upwards and away with the wind.
export function motes(root: T.Group, count: number) {
  const at = { value: Array.from({ length: count }, () => new T.Vector4()) }
  const chance = new Float32Array(count * each * 4)
  for (let i = 0; i < chance.length; i++) chance[i] = (sin(i * 127.1 + 3.7) * 43758.5453) % 1
  const seeds = new T.BufferGeometry()
  seeds.setAttribute('position', new T.Float32BufferAttribute(new Float32Array((chance.length / 4) * 3), 3))
  seeds.setAttribute('chance', new T.BufferAttribute(chance, 4))
  seeds.setAttribute(
    'whose',
    new T.Float32BufferAttribute(
      Array.from({ length: chance.length / 4 }, (_, i) => Math.floor(i / each)),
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
uniform vec4 at[${count}]; uniform vec3 tints[${count}]; uniform float clock;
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
  drift.name = 'Seeds of light'
  drift.frustumCulled = false
  drift.raycast = () => {}
  drift.renderOrder = 8
  root.add(drift)
  return { at: (i: number) => at.value[i]! }
}
