import * as T from 'three'
import { shared } from './air'
import { homes, lots, shown } from './unseen'
import site from './layout.json' with { type: 'json' }

// Somebody is at home again: every house that has come back lights its stove.
const puffs = 9
export function smoke(root: T.Group) {
  const pots = Object.entries(site.chimneys) as [string, [number, number, number]][]
  const g = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(1, 1)
  g.setAttribute('position', quad.attributes.position!)
  g.setIndex(quad.index)
  const from = new T.InstancedBufferAttribute(new Float32Array(pots.length * puffs * 4), 4)
  const lot = new T.InstancedBufferAttribute(new Float32Array(pots.length * puffs), 1)
  pots.forEach(([name, at], p) => {
    for (let i = 0; i < puffs; i++) {
      from.setXYZW(p * puffs + i, ...at, i / puffs)
      lot.setX(p * puffs + i, homes.indexOf(name))
    }
  })
  g.setAttribute('from', from)
  g.setAttribute('lot', lot)
  g.instanceCount = pots.length * puffs
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: { ...shared, shown },
      transparent: true,
      depthWrite: false,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 from;attribute float lot;
uniform vec4 shown[${lots.length}];
uniform float clock;
varying vec2 p;varying float seed,cover;
void main(){
  p=position.xy*2.;
  seed=from.w+from.x*.37;
  float awake=smoothstep(5.,10.,shown[int(lot+.5)].w);
  float age=fract(clock*.17+from.w+from.x*.61);
  vec3 c=from.xyz+vec3(.55*age*age+.12*sin(clock*.6+from.x*3.+age*5.)*age,1.75*age-.35*age*age,.1*age);
  vec4 v=viewMatrix*vec4(c,1.);
  v.xy+=position.xy*mix(.24,1.25,pow(age,.8));
  cover=awake*smoothstep(0.,.08,age)*pow(1.-age,1.2);
  gl_Position=awake>0.?projectionMatrix*v:vec4(2.,2.,2.,1.);
}`,
      fragmentShader: `varying vec2 p;varying float seed,cover;
uniform sampler2D grain;uniform vec4 weather;uniform float clock;
void main(){
  float d=length(p);
  float curl=texture2D(grain,p*.055+seed*7.3+clock*.004).r+.5*(texture2D(grain,p*.13+seed*3.1-clock*.007).g-.5);
  float a=cover*.85*smoothstep(1.,.2,d+1.1*(.5-curl));
  // Darker than the sky behind it on one side, or nobody would see it.
  vec3 lit=mix(vec3(.43,.41,.57),vec3(1.02,.93,.90),smoothstep(.5,-.8,p.x-p.y+.5*(curl-.5)));
  gl_FragColor=vec4(lit*dot(weather,vec4(1.,.55,.92,.85))*a,a);
  #include <colorspace_fragment>
}`,
    }),
  )
  mesh.name = 'Chimney smoke'
  mesh.frustumCulled = false
  mesh.renderOrder = 7
  mesh.raycast = () => {}
  root.add(mesh)
}
