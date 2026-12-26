import * as T from 'three'
import { sequence } from '../../world/craft'
import { clock } from './air'

type Throw = {
  count: number
  // Speed upwards and to all sides, in metres a second.
  up: number
  out: number
  // Where they start: this far around the point.
  wide?: number
  tall?: number
  size: number
  life: number
  // How strongly they fall, and how soon the air stops them.
  heavy: number
  drag: number
  colours: number[]
  // Paper turns over and over, and sparks shine.
  flutter?: number
  shine?: number
}
// Small things that fly: snow shaken from a coat, sparks from a lamp, drops,
// confetti. A burst is written once, and the graphics card does the falling.
export function bits(root: T.Group, room = 2600) {
  const g = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(1, 1)
  g.setAttribute('position', quad.attributes.position!)
  g.setIndex(quad.index)
  const make = (n: number) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(room * n), n)
    a.setUsage(T.DynamicDrawUsage)
    return a
  }
  const from = make(4),
    speed = make(4),
    kind = make(4),
    tone = make(4)
  for (const [name, a] of Object.entries({ from, speed, kind, tone })) g.setAttribute(name, a)
  for (let i = 0; i < room; i++) from.setW(i, -1e4)
  g.instanceCount = room
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: { clock },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 from,speed,kind,tone;
uniform float clock;
varying vec2 p;
varying vec4 light;
varying float paper;
void main(){
  p=position.xy;
  float age=clock-from.w,k=kind.y;
  float left=1.-age/kind.x;
  if(age<0.||left<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
  // Slowed by the air, a thing soon falls at one steady speed.
  float s=(1.-exp(-k*age))/k;
  vec3 c=from.xyz+speed.xyz*s-vec3(0.,kind.z*(age-s)/k,0.);
  paper=kind.w;
  c.xz+=paper*.16*vec2(sin(age*3.1+from.x*40.),cos(age*2.6+from.z*40.))*min(1.,age);
  vec4 v=viewMatrix*vec4(c,1.);
  float a=age*(5.+3.*fract(from.x*31.))+from.z*50.;
  vec2 q=mix(p,vec2(p.x*cos(a*.37)-p.y*sin(a*.37),p.x*sin(a*.37)+p.y*cos(a*.37))*vec2(1.,.25+.75*abs(cos(a))),step(.01,paper));
  v.xy+=q*speed.w*mix(min(1.,left*2.5),1.,step(.01,paper));
  float shade=mix(1.,.72+.4*abs(sin(a+.6)),step(.01,paper));
  float here=min(1.,left*4.);
  // What shines adds its light. Everything else covers what is behind it.
  light=vec4(tone.rgb*shade*here*(1.+2.*tone.a),here*(1.-.88*tone.a));
  gl_Position=projectionMatrix*v;
}`,
      fragmentShader: `varying vec2 p;
varying vec4 light;
varying float paper;
void main(){
  float a=paper>.01?1.:1.-smoothstep(.2,.5,length(p));
  gl_FragColor=light*a;
  #include <colorspace_fragment>
}`,
    }),
  )
  mesh.name = 'Bits'
  mesh.frustumCulled = false
  mesh.renderOrder = 10
  mesh.raycast = () => {}
  root.add(mesh)
  const r = sequence(90210)
  const colour = new T.Color()
  let next = 0,
    until = -1
  return {
    burst(at: { x: number; y: number; z: number }, t: Throw) {
      const now = clock.value
      for (let n = 0; n < t.count; n++) {
        const i = next++ % room
        const a = r() * Math.PI * 2,
          far = Math.sqrt(r())
        const wide = (t.wide ?? 0.05) * far
        from.setXYZW(
          i,
          at.x + Math.cos(a) * wide,
          at.y + (t.tall ?? 0.05) * (r() - 0.5),
          at.z + Math.sin(a) * wide,
          now + r() * 0.08,
        )
        const out = t.out * (0.35 + 0.65 * r())
        speed.setXYZW(
          i,
          Math.cos(a) * out,
          t.up * (0.4 + 0.6 * r()),
          Math.sin(a) * out,
          t.size * (0.6 + 0.7 * r()),
        )
        const life = t.life * (0.6 + 0.4 * r())
        kind.setXYZW(i, life, t.drag, t.heavy, t.flutter ?? 0)
        colour.setHex(t.colours[Math.floor(r() * t.colours.length)]!)
        tone.setXYZW(i, colour.r, colour.g, colour.b, t.shine ?? 0)
      }
      for (const a of [from, speed, kind, tone]) a.needsUpdate = true
      until = Math.max(until, now + t.life + 0.1)
      mesh.visible = true
    },
    tick() {
      mesh.visible = clock.value < until
    },
    clear() {
      for (let i = 0; i < room; i++) from.setW(i, -1e4)
      from.needsUpdate = true
      until = -1
      mesh.visible = false
    },
  }
}
export type Bits = ReturnType<typeof bits>
