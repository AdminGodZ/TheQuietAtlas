import * as T from 'three'
import { shared } from './dusk'
import { lines, places } from './plan'
import { lamps } from './rules.ts'

const tongue = `
float n(vec2 p){return texture2D(grain,p).r;}
vec4 tongue(vec2 p,float seed,float t){
  // p.y runs from the wick to the tip, p.x across.
  float y=p.y;
  float lean=(n(vec2(seed*.37,t*.11-y*.06))-.5)*.75*y*y+(n(vec2(seed*.71,t*.31-y*.12))-.5)*.34*y;
  float x=p.x+lean;
  float body=.27*pow(max(0.,y+.045),.45)*pow(max(0.,1.-y),.72)*1.72;
  body*=1.+.24*(n(vec2(seed+y*.21,t*.42))-.5);
  float d=abs(x)-body;
  float edge=smoothstep(.055,-.05,d);
  float core=smoothstep(.02,-.11,d+.05+.1*y);
  vec3 c=mix(vec3(2.9,.62,.06),vec3(3.6,1.85,.42),edge);
  c=mix(c,vec3(4.2,3.1,1.5),core);
  // Blue where the gas leaves the wick, and dark around the wick itself.
  float root=smoothstep(.17,.0,y);
  c=mix(c,vec3(.22,.4,1.5),root*.62*(1.-.4*core));
  float a=edge*smoothstep(-.03,.03,y)*(1.-.5*root)*(1.-.32*smoothstep(.7,1.,y));
  return vec4(c,a);
}`
// Many flames that are drawn together. Each is a tongue made in the shader.
export function fires(root: T.Object3D, total: number, name: string) {
  const quad = new T.PlaneGeometry(1, 1)
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', quad.getAttribute('position'))
  g.setAttribute('uv', quad.getAttribute('uv'))
  g.setIndex(quad.index)
  // Position and size, then strength and a number of its own.
  const spot = new T.InstancedBufferAttribute(new Float32Array(total * 4), 4).setUsage(T.DynamicDrawUsage)
  const life = new T.InstancedBufferAttribute(new Float32Array(total * 2), 2).setUsage(T.DynamicDrawUsage)
  g.setAttribute('spot', spot)
  g.setAttribute('life', life)
  g.instanceCount = total
  const uniforms = shared()
  const fire = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      uniforms,
      vertexShader: `attribute vec4 spot;attribute vec2 life;varying vec2 p;varying vec2 own;
      void main(){
        // Turn around the upright only, so a flame stands even when seen from above.
        vec3 eye=normalize(vec3(cameraPosition.x-spot.x,0.,cameraPosition.z-spot.z));
        vec3 side=vec3(eye.z,0.,-eye.x);
        p=vec2(position.x,uv.y*1.12-.06);
        vec3 q=spot.xyz+side*(position.x*spot.w)+vec3(0.,p.y*spot.w*1.5,0.)+eye*.05;
        own=life;
        gl_Position=life.x>.01?projectionMatrix*viewMatrix*vec4(q,1.):vec4(2.,2.,2.,1.);
      }`,
      fragmentShader: `uniform sampler2D grain;uniform float clock,late;varying vec2 p;varying vec2 own;
      ${tongue}
      void main(){
        vec4 c=tongue(p,own.y,clock*1.7+own.y*30.);
        // Against a bright sky a flame is a deep orange, at night it is nearly white.
        c.rgb*=mix(vec3(.92,.5,.26),vec3(1.),smoothstep(0.,.7,late));
        float a=c.a*min(1.,own.x);
        gl_FragColor=vec4(c.rgb*a,a*mix(1.,.86,late));
        #include <colorspace_fragment>
      }`,
    }),
  )
  fire.name = name
  // Light in the thin air around each of them.
  const halo = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms,
      vertexShader: `attribute vec4 spot;attribute vec2 life;varying vec2 p;varying vec2 own;
      void main(){
        vec4 v=viewMatrix*vec4(spot.xyz+vec3(0.,spot.w*.5,0.),1.);
        v.xy+=position.xy*spot.w*6.4;
        v.z+=.4;
        p=position.xy;own=life;
        gl_Position=life.x>.01?projectionMatrix*v:vec4(2.,2.,2.,1.);
      }`,
      fragmentShader: `uniform sampler2D grain;uniform float clock;varying vec2 p;varying vec2 own;
      void main(){
        float d=length(p)*2.;
        float beat=.9+.2*(texture2D(grain,vec2(own.y*.37,clock*.13)).r-.5);
        float a=pow(max(0.,1.-d),2.6)*own.x*beat;
        gl_FragColor=vec4(vec3(.62,.215,.045)*a,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  halo.name = 'Lamplight'
  for (const mesh of [halo, fire]) {
    mesh.frustumCulled = false
    mesh.raycast = () => {}
    root.add(mesh)
  }
  halo.renderOrder = 5
  fire.renderOrder = 6
  for (let i = 0; i < total; i++) life.setY(i, (i * 0.618) % 1)
  return {
    set(i: number, x: number, y: number, z: number, size: number, power: number) {
      spot.setXYZW(i, x, y, z, size)
      life.setX(i, power)
    },
    flush() {
      spot.needsUpdate = life.needsUpdate = true
    },
  }
}
// The fire of the puzzle: one flame for every lamp, and one that can run along
// every string from either end.
export const runners = lines.length * 2
export function flames(root: T.Group) {
  const fire = fires(root, lamps + runners, 'Flames')
  return {
    lamp(i: number, power: number, height: number, size = 1) {
      const p = places[i]!
      fire.set(i, p.x, p.y + height, p.z, 0.62 * size, power)
    },
    runner(i: number, at: T.Vector3, power: number, size = 0.4) {
      fire.set(lamps + i, at.x, at.y - 0.06, at.z, size, power)
    },
    flush: fire.flush,
  }
}
