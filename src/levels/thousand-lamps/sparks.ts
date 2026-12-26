import * as T from 'three'
import { sequence } from '../../world/craft'
import { shared } from './dusk'
import { runners } from './flames'
import { along, lines, places } from './plan'
import { lamps } from './rules.ts'

// Sparks that fall from a flame on its way along a string, sparks that fly up
// where a lamp catches, and the flash of two flames that meet. Where each of
// them is follows from the time alone, so nothing has to be kept.
const trail = 11,
  burst = 22
export function sparks(root: T.Object3D) {
  const r = sequence(4711)
  const from: number[] = [],
    way: number[] = [],
    sort: number[] = []
  const p = new T.Vector3()
  for (let k = 0; k < runners; k++) {
    const line = lines[k >> 1]!
    for (let i = 0; i < trail; i++) {
      const s = (i + r()) / trail
      along(line, k & 1 ? 1 - s : s, p)
      from.push(p.x, p.y - 0.14, p.z + 0.03)
      way.push(r() - 0.5, r() * 0.8 - 0.2, r() * 0.7)
      sort.push(0, k, s, r())
    }
  }
  places.forEach((q, i) => {
    for (let k = 0; k <= burst; k++) {
      const a = r() * 6.28,
        out = 0.35 + 0.75 * r()
      from.push(q.x, q.y, q.z)
      way.push(Math.sin(a) * out, 1.5 + 1.7 * r(), Math.cos(a) * out)
      sort.push(k === burst ? 2 : 1, i, 0, r())
    }
  })
  const quad = new T.PlaneGeometry(1, 1)
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', quad.getAttribute('position'))
  g.setIndex(quad.index)
  const set = (name: string, list: number[], size: number) =>
    g.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(list), size))
  set('from', from, 3)
  set('way', way, 3)
  set('sort', sort, 4)
  g.instanceCount = sort.length / 4
  const runs = { value: new Float32Array(runners) },
    // For every lamp the time since something happened there, what it was, and the height of the wick.
    pops = { value: Array.from({ length: lamps }, () => new T.Vector3(-1, 0, 0)) },
    since = { value: 0 }
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { ...shared(), runs, pops, since },
      vertexShader: `attribute vec3 from,way;attribute vec4 sort;
      uniform float runs[${runners}];uniform vec3 pops[${lamps}];uniform float since;
      varying vec2 p;varying vec4 heat;
      void main(){
        int own=int(sort.y+.5);
        p=position.xy*2.;
        vec3 q=from;float size=0.;
        heat=vec4(0.);
        if(sort.x<.5){
          float age=since-.5-1.2*sort.z,life=.35+.4*sort.w;
          float f=age/life;
          if(runs[own]>.5&&f>0.&&f<1.){
            q+=way*age*.7+vec3(0.,-1.5*age*age,0.);
            size=.075*(1.-f);
            heat=vec4(mix(vec3(4.,2.3,.8),vec3(2.2,.4,.05),f),0.);
          }
        }else{
          vec3 pop=pops[own];
          float age=pop.x;
          q.y+=pop.z;
          if(sort.x<1.5&&pop.y>.5&&age>0.){
            float life=.45+.55*sort.w,f=age/life;
            vec3 v=pop.y>1.5?way*vec3(1.9,.62,1.9):way;
            if(f<1.){
              q+=v*(1.-exp(-2.6*age))/2.6*1.5+vec3(0.,-1.3*age*age,0.);
              size=(pop.y>1.5?.1:.075)*(1.-f*f);
              heat=vec4(pop.y>1.5?mix(vec3(4.,3.2,2.4),vec3(2.4,.3,.05),f):mix(vec3(4.,2.4,.9),vec3(2.4,.6,.08),f),0.);
            }
          }
          // Two flames strike each other: a star that is gone at once.
          if(sort.x>1.5&&pop.y>1.5&&age>-.04&&age<.4){
            q.y+=.16;
            size=2.3*smoothstep(-.04,.03,age)*(1.-.5*age);
            heat=vec4(vec3(3.6,2.,.85)*exp(-7.*max(0.,age)),1.);
          }
        }
        vec4 v=viewMatrix*vec4(q,1.);
        v.xy+=position.xy*size;
        v.z+=heat.w*.6;
        gl_Position=size>0.?projectionMatrix*v:vec4(2.,2.,2.,1.);
      }`,
      fragmentShader: `varying vec2 p;varying vec4 heat;
      void main(){
        float d=length(p);
        float dot_=pow(max(0.,1.-d),1.6);
        // The flash is round, with a ragged edge.
        float a=atan(p.y,p.x);
        float star=pow(max(0.,1.-d*1.15),3.)*(1.4+.5*sin(a*9.+heat.r)*sin(a*5.)*smoothstep(.1,.5,d));
        gl_FragColor=vec4(heat.rgb*mix(dot_,star*max(0.,1.-d*d),heat.w),1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  mesh.name = 'Sparks'
  mesh.frustumCulled = false
  mesh.renderOrder = 8
  mesh.raycast = () => {}
  root.add(mesh)
  return {
    run(k: number, on: boolean) {
      runs.value[k] = on ? 1 : 0
    },
    pop(i: number, age: number, kind: number, height: number) {
      pops.value[i]!.set(age, kind, height)
    },
    time(clock: number) {
      since.value = clock
    },
  }
}
