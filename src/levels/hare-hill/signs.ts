import * as T from 'three'
import site from './layout.json' with { type: 'json' }
import { noiseMap } from '../../world/materials'
import { thread } from './ground'
import { dawn } from './day'

// Every sign is drawn once, in layout.json, as a few strokes with a width. The stones
// carry it as a groove, the hedges as bent branches, and both glow along these ribbons.
export type Stroke = readonly (readonly number[])[]
export const strokes = site.signs as unknown as Stroke[][]
export const signCount = strokes.length

export class Ribbons {
  private at: number[] = []
  private sign: number[] = []
  private side: number[] = []
  private index: number[] = []
  // "place" puts a point of the drawing into the world.
  add(sign: number, scale: number, place: (x: number, y: number, fat: number) => T.Vector3, swell = 1) {
    for (const stroke of strokes[sign]!) {
      const line = thread(stroke, 0.055)
      const first = this.at.length / 3
      line.forEach(([x, y, w], i) => {
        const [ax, ay] = line[Math.max(0, i - 1)]!,
          [bx, by] = line[Math.min(line.length - 1, i + 1)]!
        const l = Math.hypot(bx! - ax!, by! - ay!) || 1
        const nx = -(by! - ay!) / l,
          ny = (bx! - ax!) / l
        for (const s of [-1, 1]) {
          this.at.push(
            ...place(
              (x! + s * w! * swell * nx) * scale,
              (y! + s * w! * swell * ny) * scale,
              w! * scale,
            ).toArray(),
          )
          this.sign.push(sign)
          this.side.push(s, i / (line.length - 1))
        }
        if (i) {
          const a = first + i * 2
          this.index.push(a - 2, a - 1, a, a, a - 1, a + 1)
        }
      })
    }
  }
  mesh(material: T.Material) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.at, 3))
    g.setAttribute('sign', new T.Float32BufferAttribute(this.sign, 1))
    g.setAttribute('side', new T.Float32BufferAttribute(this.side, 2))
    g.setIndex(this.index)
    const mesh = new T.Mesh(g, material)
    mesh.raycast = () => {}
    return mesh
  }
}

// How brightly each sign shines, from 0 to 1. Stones and hedges share the numbers.
export const lit = { value: new Float32Array(signCount) }
export function signLight(calm: number, bright: number, soft: number, additive = false) {
  return new T.ShaderMaterial({
    uniforms: { lit, dawn, grain: { value: noiseMap } },
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: additive ? T.AdditiveBlending : T.NormalBlending,
    vertexShader: `attribute float sign; attribute vec2 side;
uniform float lit[${signCount}];
varying float shine; varying vec2 st; varying vec3 site;
void main() {
  site = (modelMatrix * vec4(position, 1.)).xyz;
  shine = lit[int(sign + .5)];
  st = side;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`,
    fragmentShader: `varying float shine; varying vec2 st; varying vec3 site;
uniform sampler2D grain; uniform float dawn;
void main() {
  // From afar some samples lie beside the stroke, and would count for less than nothing.
  float beside = clamp(st.x, -1., 1.), edge = 1. - pow(abs(beside), ${soft.toFixed(2)});
  // Chalk rammed into a groove: crumbly, dark under the upper lip, bright on the lower.
  vec3 broad = texture2D(grain, site.xy * .9 + site.z * .4).rgb, fine = texture2D(grain, site.xy * 4.3 + site.z).rgb;
  vec2 across = normalize(vec2(dFdx(st.x), dFdy(st.x)) + 1e-6);
  float hollow = across.y * beside * abs(beside);
  float chalk = (.66 + .34 * broad.r + .42 * (fine.g - .5)) * (1. - .42 * hollow) * (1. - .3 * smoothstep(.55, 1., abs(st.x)));
  chalk *= 1. - .16 * smoothstep(.6, .74, fine.r);
  vec3 c = mix(vec3(.62, .66, .74) * ${calm.toFixed(3)} * chalk * 1.12, vec3(1.25, 1.33, 1.42) * ${bright.toFixed(3)} * mix(.62, 1.02, chalk * (.8 + .4 * fine.r)), shine);
  // In daylight they are nothing but chalk and peeled wood.
  c = mix(c, vec3(.80, .75, .68) * chalk, smoothstep(.3, .9, dawn));
  gl_FragColor = vec4(c, edge);
  #include <colorspace_fragment>
}`,
  })
}
