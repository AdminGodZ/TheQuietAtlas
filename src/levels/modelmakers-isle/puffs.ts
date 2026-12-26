import * as T from 'three'
import { sequence } from '../../world/craft'
import { noiseMap } from '../../world/materials'
import { nestAt, nested } from './nest'
import { stir } from './stir'

// Dust, spray and smoke. All of it belongs to the island, so the model gets the
// same small cloud at the same moment, and the model in the model as well.
const slots = 6,
  each = 34
export const [dust, spray, smoke] = [0, 1, 2] as const
type Kind = typeof dust | typeof spray | typeof smoke

export function puffs(root: T.Group, levels: readonly number[]) {
  const corner: number[] = [],
    seed: number[] = [],
    slot: number[] = [],
    index: number[] = []
  const rand = sequence(77)
  for (let s = 0; s < slots; s++)
    for (let i = 0; i < each; i++) {
      const four = [(i + rand() * 0.7) / each, rand(), rand(), rand()]
      const first = slot.length
      for (const [x, y] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const) {
        corner.push(x, y, 0)
        seed.push(...four)
        slot.push(s)
      }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(corner, 3))
  g.setAttribute('seed', new T.Float32BufferAttribute(seed, 4))
  g.setAttribute('slot', new T.Float32BufferAttribute(slot, 1))
  g.setIndex(index)
  const at = Array.from({ length: slots }, () => new T.Vector4(0, 0, 0, 99)),
    shape = Array.from({ length: slots }, () => new T.Vector4()),
    tone = Array.from({ length: slots }, () => new T.Vector4())
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      at: { value: at },
      shape: { value: shape },
      tone: { value: tone },
      grain: { value: noiseMap },
      dusk: stir.dusk,
    },
    vertexShader: `
attribute vec3 nest;attribute vec4 seed;attribute float slot;
uniform vec4 at[${slots}],shape[${slots}],tone[${slots}];
varying vec2 vAt;varying vec4 vTone;varying float vSeed;
${nestAt}
void main(){
 int s=int(slot+.5);
 vec4 a=at[s],b=shape[s],c=tone[s];
 float t=a.w-seed.w*b.w*.12,wide=0.,show=0.;
 vec3 p=a.xyz;
 vec2 way=vec2(cos(seed.x*6.2832),sin(seed.x*6.2832));
 if(t>0.&&b.x>0.){
  if(c.w<.5){
   // Dust rolls outwards along the ground, slows down and hangs.
   float run=1.-exp(-2.6*t);
   p.xz+=way*(b.y*.55+b.z*run*(.3+.8*seed.y));
   p.y+=b.x*.3+b.x*(.8*run+.3*t)*seed.z;
   wide=b.x*(.45+.8*seed.w)*(.35+1.3*run);
   show=smoothstep(0.,.08,t)*exp(-1.7*t)*(1.-smoothstep(1.5,2.8,t))*.6;
  }else if(c.w<1.5){
   // Spray is thrown up and falls back.
   float up=b.z*(.45+.75*seed.z);
   p.xz+=way*(b.y*.7+b.z*.42*t*(.25+seed.y));
   p.y+=up*t-4.6*t*t*(.5+.12*b.z);
   wide=b.x*(.12+.3*seed.w*seed.w)*(1.+.9*t);
   show=smoothstep(0.,.03,t)*(1.-smoothstep(.7,1.5,t))*.9;
  }else{
   p.xz+=way*b.y*(.2+t*.3)+vec2(-.5,.16)*b.z*t*t*.22;
   p.y+=b.z*t*(.5+.6*seed.z);
   wide=b.x*(.3+.4*seed.w)*(.5+1.1*t);
   show=smoothstep(0.,.2,t)*(1.-smoothstep(.9,2.4,t))*.42;
  }
 }
 vAt=position.xy;vTone=vec4(c.rgb,show);vSeed=seed.y;
 vec4 eye=viewMatrix*vec4(nestAt(p,nest.x),1.);
 float turn=seed.w*6.+t*(seed.y-.5)*1.4;
 eye.xy+=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*position.xy*wide*pow(7.,-nest.x);
 gl_Position=show>.004?projectionMatrix*eye:vec4(2.,2.,2.,1.);
}`,
    fragmentShader: `
uniform sampler2D grain;uniform float dusk;
varying vec2 vAt;varying vec4 vTone;varying float vSeed;
void main(){
 float d=length(vAt);
 vec2 n=texture2D(grain,vAt*.19+vSeed*7.).rg-.5;
 float body=smoothstep(1.,.25,d+.9*n.x+.3*n.y);
 float a=body*vTone.a;
 if(a<.004)discard;
 vec3 c=vTone.rgb*(1.02+.22*vAt.y+.5*n.y)*mix(1.,.3,dusk);
 gl_FragColor=vec4(c,a);
}`,
  })
  m.name = 'Puffs'
  const mesh = new T.Mesh(g, m)
  mesh.renderOrder = 6
  mesh.raycast = () => {}
  mesh.visible = false
  root.add(mesh)
  nested(mesh, levels, false)
  const c = new T.Color()
  let next = 0
  return {
    /** A cloud at a spot of the island: the size of a puff, the ring it starts from, how far it goes. */
    burst(
      kind: Kind,
      p: { x: number; y: number; z: number },
      colour: number,
      size: number,
      ring: number,
      far: number,
    ) {
      at[next]!.set(p.x, p.y, p.z, 0)
      shape[next]!.set(size, ring, far, 1)
      c.set(colour)
      tone[next]!.set(c.r * 1.25, c.g * 1.25, c.b * 1.25, kind)
      next = (next + 1) % slots
      mesh.visible = true
    },
    tick(dt: number) {
      if (!mesh.visible) return
      let busy = false
      for (const a of at) {
        a.w += dt
        if (a.w < 3.2) busy = true
      }
      mesh.visible = busy
    },
    clear() {
      for (const a of at) a.w = 99
      mesh.visible = false
    },
  }
}

/** Falling water, from a spout to whatever lies below it. */
export function stream(root: T.Group, levels: readonly number[], radius: number) {
  const rows = 26,
    sides = 10
  const at: number[] = [],
    index: number[] = []
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2
      at.push(Math.cos(a), i / rows, Math.sin(a))
      if (i === rows) continue
      const [p, q] = [i * sides + j, i * sides + ((j + 1) % sides)]
      index.push(p, q, p + sides, q, q + sides, p + sides)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setIndex(index)
  const from = { value: new T.Vector3() },
    way = { value: new T.Vector3() },
    drop = { value: 1 },
    span = { value: new T.Vector2(0, 0) },
    time = { value: 0 }
  const m = new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    uniforms: { from, way, drop, span, time, grain: { value: noiseMap }, dusk: stir.dusk },
    vertexShader: `
attribute vec3 nest;uniform vec3 from,way;uniform float drop,time;uniform vec2 span;
varying float vDown,vRim,vTurn;
${nestAt}
void main(){
 // The curve of a throw, cut where the water has not come yet and where it has ended.
 float f=mix(span.y,span.x,position.y);
 float t=f*drop;
 vec3 p=from+way*t+vec3(0.,-4.9*t*t,0.);
 vec3 run=normalize(way+vec3(0.,-9.8*t-.001,0.));
 vec3 side=normalize(cross(run,vec3(.31,.2,.93))),up=cross(side,run);
 float wide=${radius.toFixed(3)}*(1.-.42*f)*(1.+.12*sin(f*21.-time*17.)+.08*sin(f*47.-time*29.));
 vec3 n=side*position.x+up*position.z;
 p+=n*wide;
 vDown=f;vTurn=atan(position.x,position.z);
 vec4 eye=viewMatrix*vec4(nestAt(p,nest.x),1.);
 vRim=1.-abs(normalize((viewMatrix*vec4(n,0.)).xyz).z);
 gl_Position=projectionMatrix*eye;
}`,
    fragmentShader: `
uniform sampler2D grain;uniform float time,dusk;varying float vDown,vRim,vTurn;
void main(){
 float n=texture2D(grain,vec2(vTurn*.09,vDown*.32-time*.55)).g;
 float streak=smoothstep(.42,.72,n+.18*vDown);
 vec3 c=mix(vec3(.2,.62,.72),vec3(1.05,1.12,1.12),clamp(streak+.55*vRim*vRim,0.,1.));
 gl_FragColor=vec4(c*mix(1.,.35,dusk),(.5+.4*streak+.2*vRim)*smoothstep(1.02,.94,vDown));
}`,
  })
  m.name = 'Stream'
  const mesh = new T.Mesh(g, m)
  mesh.renderOrder = 2
  mesh.raycast = () => {}
  mesh.visible = false
  root.add(mesh)
  nested(mesh, levels, false)
  return {
    /** Where it leaves the spout and how fast, how deep it falls, and which part of the way is wet. */
    flow(a: T.Vector3, v: T.Vector3, floor: number, head: number, tail: number) {
      from.value.copy(a)
      way.value.copy(v)
      const high = Math.max(0.05, a.y - floor)
      drop.value = (v.y + Math.sqrt(v.y * v.y + 19.6 * high)) / 9.8
      span.value.set(Math.min(1, head), Math.min(1, tail))
      mesh.visible = head > tail
      return drop.value
    },
    /** The point where it lands. */
    foot(out: T.Vector3) {
      const t = drop.value
      return out
        .copy(from.value)
        .addScaledVector(way.value, t)
        .setY(from.value.y + way.value.y * t - 4.9 * t * t)
    },
    tick(dt: number) {
      time.value += dt
    },
    stop() {
      mesh.visible = false
    },
  }
}
