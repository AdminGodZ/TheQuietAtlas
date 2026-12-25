import * as T from 'three'
import { v, action, panel, tau, cos, sin } from '../../world/craft'
import { lamp, tint } from '../../world/isles/shapes'
import { hearths, noiseMap, skyTime } from '../../world/materials'
import type { Visit } from '../../world/isles/stage'
import type { guardian } from './guardian'
import { flight, pouring } from './flow'
import layout from './layout.json' with { type: 'json' }
const { forge, magma } = layout
// Bright melt between darker plates that drift, crack and close again.
export const heatMap = `
 uniform float fire,time;uniform sampler2D grain;
 float clouds(vec2 uv){
    vec3 p=texture2D(grain,uv).rgb;
    vec3 q=texture2D(grain,uv*2.17+.131*p.gb).rgb;
    vec3 e=texture2D(grain,uv*4.72+.036*q.rb).rgb;
    return .374*p.r+.241*p.g+.21*q.r+.069*q.g+.071*e.r+.046*e.g;
 }
 vec3 magmaColor(vec2 pos,float cooling){
    vec2 u=pos;
    float a=clouds(u);
    float b=clouds(u*vec2(.714,1.163)+.23*a);
    float fault=abs(a-.488+.08*(b-.437));
    float core=1.-smoothstep(.004,.026,fault);
    float plate=smoothstep(.491,.666,a*.61+b*.39+.056*cooling);
    float coal=pow(plate,1.57)*(1.-core);
    vec3 c=mix(vec3(1.66,.126,.006),vec3(2.6,1.21,.116),smoothstep(.33,.68,b+.134*core));
    c+=core*vec3(.617,.451,.077);
    return mix(c*(.756+fire*.641),vec3(.074,.021,.035),coal*.938);
 }`
function ribbon() {
  const points: number[] = [],
    tri: number[] = [],
    tex: number[] = []
  const n = 74,
    k = 32
  for (let j = 0; j <= n; j++) {
    const t = ((j - 19) / 52) * flight,
      p = pouring(Math.max(0, t))
    const z = p.z + Math.min(0, t) * magma.speed
    for (let i = 0; i <= k; i++) {
      const a = (tau * i) / k
      const x = Math.sign(cos(a)) * Math.abs(cos(a)) ** 0.625,
        b = Math.sign(sin(a)) * Math.abs(sin(a)) ** 0.584
      const d = p.depth * 0.5 * b
      points.push(magma.start[0]! + p.width * 0.5 * x, p.y + p.ny * d, z + p.nz * d)
      tex.push(x, t)
      const idx = j * (k + 1) + i
      if (j && i) tri.push(idx - k - 2, idx - k - 1, idx, idx, idx - 1, idx - k - 2)
    }
  }
  return panel(points, tri, tex)
}
export function worksGlass(voyage: Visit, dragon: ReturnType<typeof guardian>) {
  const { root } = voyage.world
  const bowl = action(voyage.parts.piece('Cauldron'), 'breath', 'Furnace bowl')
  const inlay = tint(bowl, 'Heat')
  const fire = { value: 0.37 }
  const uniform = { time: skyTime, grain: { value: noiseMap }, fire }
  const fall = action(
    new T.Mesh(
      ribbon(),
      new T.ShaderMaterial({
        uniforms: uniform,
        side: T.DoubleSide,
        vertexShader: `uniform float time;varying vec2 p;varying vec3 n,site;
     void main(){
       p=uv;n=normal;
       float rip=.017*sin(17.*p.x+(p.y-time)*27.)+.009*cos(41.*p.x-36.*(time-p.y));
       site=position+n*rip;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(site,1.);
     }`,
        fragmentShader:
          heatMap +
          `
     varying vec2 p;varying vec3 n,site;
     void main(){
       float t=p.y-time;
       float rim=pow(1.-min(1.,abs(dot(normalize(n),normalize(cameraPosition-site)))),3.);
       vec2 q=vec2(p.x*.371+.071*sin(9.*t),.81*t);
       vec3 col=magmaColor(q,.617*p.y);
       col+=vec3(.619,.191,.028)*(rim*.742+smoothstep(.876,.967,abs(p.x)));
       gl_FragColor=vec4(col,1.);
       #include <colorspace_fragment>
     }`,
      }),
    ),
    'stream',
    'Molten glass',
  )
  fall.name = 'Pouring glass'
  fall.userData.studioWater = 0xff7121
  fall.userData.studioGlow = true
  root.add(fall)
  const sea = action(
    new T.Mesh(
      new T.CylinderGeometry(1.349, 1.349, 0.112, 47),
      new T.ShaderMaterial({
        uniforms: uniform,
        vertexShader: `varying vec3 site;
      void main(){
        site=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
        fragmentShader:
          heatMap +
          `
      varying vec3 site;
      void main(){
        vec2 q=site.xz;
        float d=length(q);
        float a=.251*time-.291*d;
        q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;
        vec3 col=magmaColor(q*.511+.106*sin(time+.41*q),.617*d);
        col+=vec3(1.72,.613,.031)*fire*exp(-3.*d*d);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
      }),
    ),
    'breath',
    'Crucible',
  )
  sea.position.set(forge.at[0]!, forge.basin - 0.056, forge.at[2]!)
  sea.name = 'Glass bath'
  sea.userData.studioWater = 0xff9119
  sea.userData.studioGlow = true
  root.add(sea)
  const hot = lamp(root, [magma.start[0]!, 3.811, 8.526], 0xff4b0d, 8.431, 6.017)
  const blaze = lamp(root, [forge.at[0]!, 4.994, forge.at[2]!], 0xff6419, 19.066, 7.643)
  const a = v(),
    b = v().fromArray(forge.at)
  const plume = action(
    new T.Mesh(
      new T.PlaneGeometry(2, 1, 7, 41),
      new T.ShaderMaterial({
        uniforms: { ...uniform, start: { value: a }, end: { value: b } },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        vertexShader: `varying vec2 p;uniform float time,fire;
    uniform vec3 start,end;
    void main(){
       p=uv;float u=uv.y;
       vec3 jet=mix(start,end,u);
       vec3 offset=normalize(cross(cameraPosition-jet,start-end));
       float arch=sin(3.14159265*u);
       jet+=(vec3(.106,.126,.29)*arch+offset*(.079*sin(4.7*time+11.*u)+.038*sin(7.77*time-21.*u))*u);
       float width=(.141+.59*u+.371*u*u)*(.57+.71*fire);
       jet+=offset*position.x*width;
       gl_Position=projectionMatrix*viewMatrix*vec4(jet,1.);
    }`,
        fragmentShader:
          heatMap +
          `
    varying vec2 p;
    void main(){
       float t=p.y-.931*time;
       float a=clouds(vec2(p.x*.726,t*.417));
       float v=clouds(vec2(p.x*.917,t*.581)+a*.27);
       float w=abs(2.*p.x-1.)+.236*p.y;
       float outer=smoothstep(.079,.367,.326+a*.84-w);
       float inner=smoothstep(.162,.573,.472-w+.246*v);
       float fall=smoothstep(.477,.739,v+fire*.234-p.y*.117);
       vec3 col=mix(vec3(.927,.071,.006),vec3(2.676,1.17,.216),inner);
       float flame=smoothstep(.067,.637,fire)*(.211+.74*fall)*outer;
       gl_FragColor=vec4(col,flame*smoothstep(.0,.03,p.y));
       #include <colorspace_fragment>
    }`,
      }),
    ),
    'breath',
    'Dragon fire',
  )
  root.add(plume)
  plume.frustumCulled = false
  plume.raycast = () => {}
  return (t: number) => {
    a.set(0, -0.411 - dragon.throat.value * 0.649, 2.397)
    dragon.head.localToWorld(a)
    const pulse = 0.076 * sin(9.1 * t) + 0.073 * cos(13.43 * t) + 0.046 * cos(23.17 * t)
    const energy = Math.max(0, (dragon.throat.value - 0.097) / 0.313)
    const f = (fire.value =
      0.109 +
      energy * 0.742 +
      0.318 * Math.pow(Math.max(0, sin(1.316 * t + 0.746)), 8) +
      pulse * 0.606)
    hot.intensity = 8.341 + f * 1.947
    blaze.intensity = 12.451 + f * 14.737
    for (const m of inlay) m.emissiveIntensity = 0.671 + 0.74 * f
    hearths.value[0]!.set(magma.start[0]!, 3.441, magma.start[2]!, 1.078 + 0.391 * f)
    hearths.value[1]!.set(a.x, a.y, a.z, 0.327 + 0.49 * f)
  }
}
