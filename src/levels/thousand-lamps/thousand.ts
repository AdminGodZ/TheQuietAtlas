import * as T from 'three'
import { sequence } from '../../world/craft'
import type { Models } from '../../world/models'
import { shared } from './dusk'

// The end of the third evening: small lamps come alight on every ledge, from
// the foot of the mountain to its summit. Then most of them rise as sky
// lanterns, and the others keep burning.
export const alight = 3.6
export function thousand(root: T.Object3D, parts: Models) {
  const source = parts.piece('Thousand', new T.Group())
  source.updateWorldMatrix(true, true)
  const spots: number[] = [],
    own: number[] = []
  const r = sequence(1001)
  const p = new T.Vector3(),
    q = new T.Vector3()
  source.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const at = o.geometry.getAttribute('position'),
      index = o.geometry.index
    const n = index ? index.count : at.count
    for (let i = 0; i < n; i += 3) {
      q.set(0, 0, 0)
      for (let k = 0; k < 3; k++) q.add(p.fromBufferAttribute(at, index ? index.getX(i + k) : i + k))
      q.multiplyScalar(1 / 3).applyMatrix4(o.matrixWorld)
      spots.push(q.x, q.y, q.z)
      own.push(r(), r(), r(), r())
    }
  })
  const quad = new T.PlaneGeometry(1, 1)
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', quad.getAttribute('position'))
  g.setAttribute('uv', quad.getAttribute('uv'))
  g.setIndex(quad.index)
  g.setAttribute('spot', new T.InstancedBufferAttribute(new Float32Array(spots), 3))
  g.setAttribute('own', new T.InstancedBufferAttribute(new Float32Array(own), 4))
  g.instanceCount = spots.length / 3
  const since = { value: 0 }
  const uniforms = { ...shared(), since }
  const vary = `attribute vec3 spot;attribute vec4 own;uniform float since,clock;
  varying vec2 p;varying float shine,paper,seed;
  // Where a lamp is, how large it is, and how much of a lantern it has become.
  vec4 rise(){
    float lit=since-spot.y*${(alight / 24).toFixed(4)}-.5*own.x;
    shine=smoothstep(0.,.35,lit)*(1.+.9*exp(-pow(max(0.,lit)-.25,2.)*22.));
    seed=own.y;
    float t=since-${(alight + 0.5).toFixed(2)}-1.9*own.z-.05*spot.y;
    float goes=step(.36,own.w);
    paper=goes*smoothstep(-.5,.3,t);
    float up=goes*max(0.,t);
    // They climb quickly at first, and then hang under the stars for the rest of the night.
    float high=(5.+27.*own.x)*(1.-exp(-up*.16));
    vec3 q=spot;
    q.y+=high+.12*paper*sin(clock*.6+own.y*40.);
    q.xz+=(vec2(own.y,own.z)-.5)*vec2(1.6,1.1)*high*.62+high*vec2(.12,-.1);
    q.x+=.5*paper*sin(clock*.17+own.w*50.)*min(1.,up*.3);
    return vec4(q,mix(.15+.05*own.y,.44+.2*own.y,paper));
  }`
  const flame = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: `${vary}
      void main(){
        vec4 q=rise();
        vec3 eye=normalize(vec3(cameraPosition.x-q.x,0.,cameraPosition.z-q.z));
        vec3 side=vec3(eye.z,0.,-eye.x);
        // From afar a lamp is never smaller than a point of light.
        float far=distance(cameraPosition,q.xyz);
        float size=max(q.w,far*.0042);
        p=vec2(position.x*2.,uv.y);
        float tilt=.12*paper*sin(clock*.5+own.y*30.);
        vec2 o=vec2(position.x,uv.y*mix(1.5,1.3,paper));
        o+=tilt*vec2(o.y,-o.x);
        vec3 w=q.xyz+side*o.x*size+vec3(0.,o.y*size,0.)+eye*.04;
        gl_Position=shine>.01?projectionMatrix*viewMatrix*vec4(w,1.):vec4(2.,2.,2.,1.);
      }`,
      fragmentShader: `uniform sampler2D grain;uniform float clock;
      varying vec2 p;varying float shine,paper,seed;
      void main(){
        float y=p.y,x=p.x;
        float sway=(texture2D(grain,vec2(seed*.7,clock*.35-y*.1)).r-.5)*y;
        float body=.62*pow(max(0.,y),.45)*pow(max(0.,1.-y),.7)*1.7;
        float d=abs(x+sway)-body;
        float fire=smoothstep(.1,-.16,d);
        vec3 c=mix(vec3(3.2,.95,.12),vec3(4.2,2.9,1.2),smoothstep(-.05,-.4,d));
        // Rice paper over a ring of bamboo, open below, brightest near the flame.
        float round_=.62+.3*smoothstep(0.,.55,y)-.42*smoothstep(.78,1.,y)*smoothstep(.78,1.,y);
        float edge=smoothstep(.06,-.04,abs(x)-round_)*smoothstep(0.,.03,y)*smoothstep(1.,.97,y);
        float glow=.32+1.5*exp(-3.4*y)*(1.-.35*x*x);
        float rib=.82+.18*smoothstep(.0,.05,abs(fract(x*2.2+.5)-.5));
        vec3 l=mix(vec3(1.9,.56,.1),vec3(2.9,1.35,.42),exp(-3.*y))*glow*rib;
        l=mix(l,vec3(3.8,2.6,1.1),smoothstep(.2,.0,length(vec2(x,(y-.1)*1.6))));
        float a=mix(fire,edge*.96,paper)*min(1.,shine);
        gl_FragColor=vec4(mix(c,l,paper)*max(1.,shine),a);
        #include <colorspace_fragment>
      }`,
    }),
  )
  const halo = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms,
      vertexShader: `${vary}
      void main(){
        vec4 q=rise();
        vec4 v=viewMatrix*vec4(q.xyz+vec3(0.,q.w*.6,0.),1.);
        v.xy+=position.xy*mix(1.5,2.1,paper);
        v.z+=.25;
        p=position.xy*2.;
        gl_Position=shine>.01?projectionMatrix*v:vec4(2.,2.,2.,1.);
      }`,
      fragmentShader: `varying vec2 p;varying float shine,paper,seed;
      void main(){
        float a=pow(max(0.,1.-length(p)),2.8)*shine;
        gl_FragColor=vec4(vec3(.5,.175,.035)*a,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  flame.name = 'A thousand lamps'
  halo.name = 'Their light'
  for (const mesh of [halo, flame]) {
    mesh.frustumCulled = false
    mesh.visible = false
    mesh.raycast = () => {}
    root.add(mesh)
  }
  halo.renderOrder = 5
  flame.renderOrder = 6
  return {
    count: spots.length / 3,
    draw(t: number) {
      since.value = t
      halo.visible = flame.visible = t > 0
    },
  }
}
