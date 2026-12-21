import * as T from 'three'
import { groundHeight } from '../../world/botany'
import { named } from '../../world/isles/shapes'
import { sequence } from '../../world/craft'
import { waveSource } from '../../physics/waves'

// Terminal-speed wind paths are intersected with a height field of the
// actual roofs and shore once. Rain ends at that contact, with a separate
// impact ring only for drops which actually reach open water.
export function shower(root: T.Group) {
  const heights = groundHeight(
    [
      'Cliff',
      'Arch',
      'Chancel',
      'Organ',
      'Nacre',
      'BayRoof',
      'Soundboard',
      'Jetty',
      'Bellhouse',
      'Windpipes',
      'Breakwater',
      'Tidebath',
      'Causeway',
      'LanternBay',
    ]
      .map((k) => named(root, k))
      .concat(root.children.filter((o) => o.name === 'Puffin')),
    19,
    19,
  )
  const r = sequence(92143)
  const sites: number[] = [],
    rain: number[] = []
  const count = 2314
  for (let k = 0; k < count; k++) {
    const x = 36 * r() - 18,
      z = 30 * r() - 15
    let hit = 0
    for (let j = 0; j < 301; j++) {
      const y = 16.2 - j * 0.054
      const h = heights(x - 0.132 * y, z + 0.041 * y)
      if (h <= 0 || h < y - 0.027) continue
      hit = y + 0.063
      break
    }
    sites.push(x - 0.132 * hit, hit, z + 0.041 * hit, r())
    rain.push(5.91 + 2.76 * r(), 0.147 + 0.228 * r(), 0.006 + 0.011 * r(), 0.326 + 0.791 * r())
  }
  const positions = new T.InstancedBufferAttribute(new Float32Array(sites), 4)
  const drops = new T.InstancedBufferAttribute(new Float32Array(rain), 4)
  const breeze = { value: 0.66 },
    time = { value: 0 }
  const vertex =
    `
 uniform float t,rain;
 attribute vec4 landing,speed;
 varying vec2 p;
 varying float light;
 ` +
    waveSource() +
    `
 void main(){
   float descent=(16.2-landing.y)/speed.x;
   float period=descent+.621;
   float age=mod(t+landing.w*period,period);
   float water=landing.y<.003?swellAt(landing.xz,t):0.;
   float damp=age-descent;
   p=uv-.5;
   vec3 base=landing.xyz+vec3(0.,water,0.);
   #ifdef RING
     float u=clamp(damp/.479,0.,1.);
     float d=.06+.431*u;
     base.xz+=p*d;
     base.y+=.036;
     light=step(landing.y,.001)*step(0.,damp)*(1.-u)*.41;
     vec4 here=viewMatrix*vec4(base,1.);
   #else
     float up=-damp*speed.x+uv.y*speed.y;
     base+=vec3(-.132,1.,.041)*up;
     vec4 here=viewMatrix*vec4(base,1.);
     here.x+=speed.z*p.x;
     light=smoothstep(0.,.317,-damp)*smoothstep(0.,.231,age)*.361;
   #endif
   light*=rain*speed.w*smoothstep(1.516,7.,-here.z);
   gl_Position=projectionMatrix*here;
 }`
  const frag = `
 varying vec2 p;
 varying float light;
 void main(){
   #ifdef RING
      float a=1.-smoothstep(.014,.062,abs(length(p)-.424));
   #else
      float a=(1.-smoothstep(.121,.518,abs(p.x)))*(.831-p.y);
   #endif
   gl_FragColor=vec4(vec3(.487,.797,1.),a*light);
   #include <colorspace_fragment>
 }`
  const g = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(1, 1)
  g.setAttribute('position', quad.attributes.position!)
  g.setAttribute('uv', quad.attributes.uv!)
  g.setAttribute('landing', positions)
  g.setAttribute('speed', drops)
  g.setIndex(quad.index)
  g.instanceCount = count
  const group = new T.Group()
  root.add(group)
  for (const ring of [true, false]) {
    const mat = new T.ShaderMaterial({
      uniforms: { t: time, rain: breeze },
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      vertexShader: vertex,
      fragmentShader: frag,
      defines: ring ? { RING: 1 } : {},
      blending: T.AdditiveBlending,
    })
    const m = new T.Mesh(g, mat)
    m.name = 'Rain'
    m.frustumCulled = false
    m.raycast = () => {}
    group.add(m)
  }
  return (t: number, gust: number, fade: number, hidden: boolean) => {
    group.visible = !hidden
    time.value = t
    breeze.value = (0.753 + 0.19 * Math.sin(0.27 * t) + 0.261 * gust) * (1 - 0.816 * fade)
  }
}
