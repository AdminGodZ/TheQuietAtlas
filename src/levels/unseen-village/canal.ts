import * as T from 'three'
import type { Models } from '../../world/models'
import { action } from '../../world/craft'
import { clamp } from '../../world/motion'
import { shared, heavens, water } from './air'
import { bending, bent, sunSpace, overhead, roofs } from './surfaces'
import { sailing } from './tracks'
import { weld } from './weld'
import site from './layout.json' with { type: 'json' }

// Streams share one material: rain in the gutters and what runs over the weir.
function stream(m: T.MeshStandardMaterial, force: T.IUniform<number>) {
  const map = m.map
  map?.updateMatrix()
  return new T.ShaderMaterial({
    uniforms: { ...shared, force, coords: { value: map?.matrix.clone() ?? new T.Matrix3() } },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `uniform mat3 coords;varying vec2 q;varying vec3 here,facing;
void main(){q=(coords*vec3(uv,1.)).xy;here=(modelMatrix*vec4(position,1.)).xyz;facing=normalize(mat3(modelMatrix)*normal);
gl_Position=projectionMatrix*viewMatrix*vec4(here,1.);}`,
    fragmentShader: `varying vec2 q;varying vec3 here,facing;
uniform sampler2D grain;uniform float clock,force;
${heavens}
void main(){
  if(force<.004)discard;
  float edge=1.-abs(q.x*2.-1.);
  // Falling water is drawn out into long threads.
  float a=texture2D(grain,vec2(q.x*.17+here.x*.31,q.y*.034-clock*.085)).g;
  float b=texture2D(grain,vec2(q.x*.43+here.z*.27,q.y*.071-clock*.17)).r;
  float fast=smoothstep(.44,.8,.55*a+.55*b);
  vec3 n=normalize(gl_FrontFacing?facing:-facing);
  float steep=1.-smoothstep(.2,.8,abs(n.y));
  n=normalize(n+.55*vec3(a-.5,0.,b-.5));
  vec3 ray=normalize(here-cameraPosition);
  float f=.08+.92*pow(1.-clamp(abs(dot(ray,n)),0.,1.),4.);
  float foam=fast*(.45+.9*steep)+.5*smoothstep(.35,0.,edge)*steep;
  float day=dot(weather,vec4(.95,.55,.8,.7));
  vec3 col=heavens(reflect(ray,n))*(.5+f)+vec3(.50,.60,.68)*foam*day+vec3(.03,.10,.11)*day;
  float cover=clamp(.24+.55*foam+.3*f,0.,.9)*smoothstep(0.,.28,edge+.35*(b-.4))*min(1.,force*1.4);
  gl_FragColor=vec4(col*cover,cover);
  #include <colorspace_fragment>
}`,
  })
}
export const pouring = { value: 0 }
export const spilling = { value: 0 }
export function pour(root: T.Group, streams: T.Object3D[], force: T.IUniform<number>) {
  const { geometry, runs } = weld(streams, (name) => name === 'Stream', true)
  const water = new T.Mesh(geometry, stream(runs[0]!.material, force))
  water.name = 'Running water'
  water.renderOrder = 7
  water.raycast = () => {}
  root.add(water)
  return () => {
    water.visible = force.value > 0.004
  }
}

// The raft hangs on its rope. With him aboard it sails. Without him it drifts
// to whichever bank he is nearer to, unless the ice holds it.
function ferryman(raft: T.Object3D) {
  let along = 0,
    aboard = -1,
    push = 0
  const at = new T.Vector3(),
    way = new T.Vector3()
  const side = (x: number) => (x < -5.3 ? 0 : 1)
  return {
    // How far across he is, or less than nothing when he is ashore.
    ride(across: number) {
      aboard = across
    },
    set(x: number) {
      along = side(x)
      aboard = -1
    },
    deck: () => raft.position.y + 0.12,
    tick(dt: number, x: number) {
      const to = aboard >= 0 ? aboard : side(x)
      const stuck = aboard < 0 && water.ice.value > 0.3
      const most = stuck ? 0 : dt * (aboard >= 0 ? 4 : 0.7)
      const step = clamp(to - along, -most, most)
      along += step
      push += (clamp(step / dt, -1, 1) - push) * (1 - Math.exp(-5 * dt))
      return Math.abs(step) > 1e-5
    },
    draw(t: number, still: boolean) {
      sailing.getPoint(along, at)
      sailing.getTangent(along, way)
      const rock = still ? 0 : 1 - water.ice.value
      at.y = Math.max(0.46, water.level.value + 0.02) + rock * 0.012 * Math.sin(t * 1.1)
      raft.position.copy(at)
      raft.rotation.set(rock * 0.014 * Math.sin(t * 0.9 + 1), Math.atan2(-way.z, way.x), 0.05 * push)
    },
  }
}
export type Ferry = ReturnType<typeof ferryman>

export function canal(root: T.Group, parts: Models) {
  const surface = parts.piece('CanalWater', root)
  let map: T.Texture | null = null
  surface.traverse((o) => {
    if (o instanceof T.Mesh) map = o.material.map
  })
  ;(map as T.Texture | null)?.updateMatrix()
  const material = new T.ShaderMaterial({
    uniforms: { ...shared, bent, sunSpace, roofs },
    transparent: true,
    depthWrite: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `varying vec3 here;
void main(){here=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(here,1.);}`,
    fragmentShader: `varying vec3 here;
uniform sampler2D grain;uniform float clock,level,ice;
${heavens}
${overhead}
${bending}
float ring(vec2 p,float size,float t){
  vec2 c=floor(p/size),f=fract(p/size)-.5;
  float k=texture2D(grain,(c+.5)/512.).b;
  float age=fract(t*(.6+.4*k)+k*9.);
  float d=length(f-(vec2(k,fract(k*31.7))-.5)*.5)-age*.42;
  return exp(-d*d*800.)*(1.-age)*(1.-age);
}
void main(){
  vec3 ray=normalize(here-cameraPosition);
  vec2 p=here.xz;
  float depth=level-.33;
  vec2 g=texture2D(grain,p*.09+clock*vec2(.006,.004)).rg-.5;
  vec2 h=texture2D(grain,p*.37-clock*vec2(.013,.009)).rg-.5;
  float under=open(here,.2);
  float drop=weather.y*under*(ring(p,.19,clock)+.8*ring(p+2.3,.27,clock*1.2));
  vec3 n=normalize(vec3(.10*g.x+.07*h.x,1.,.10*g.y+.07*h.y)+.3*drop*vec3(h.x,0.,h.y));
  float f=.05+.95*pow(1.-clamp(-dot(ray,n),0.,1.),4.);
  // Deep water takes the green of the brick and the weed below it.
  vec3 body=mix(vec3(.18,.34,.36),vec3(.045,.15,.19),smoothstep(.2,1.3,depth));
  float path=depth/max(.25,-ray.y);
  float cover=1.-exp(-path*1.25);
  vec3 col=body*(.55+.75*dot(weather,vec4(1.,.55,.7,.8)));
  vec3 veil=shadowed(here,clock)*weather.x;
  col*=1.-.5*veil.x*(1.-.7*veil.y)+.4*veil.z;
  col=mix(col*cover,heavens(reflect(ray,n)),f)+drop*vec3(.34,.40,.47);
  float a=max(cover,f);
  if(ice>.001){
    // Clear dark ice with white cracks, bubbles, and powder blown together.
    vec2 w=p+.35*g;
    float c1=abs(texture2D(grain,w*.045+.2).r-.5),c2=abs(texture2D(grain,w*.11+.7).r-.5);
    float crack=(1.-smoothstep(0.,.008,c1))+.6*(1.-smoothstep(0.,.012,c2));
    float cloud=smoothstep(.35,.75,texture2D(grain,p*.21).r);
    float bubble=smoothstep(.8,.86,texture2D(grain,p*2.3).g)*cloud;
    float powder=smoothstep(.5,.66,.65*texture2D(grain,p*.13+.4).r+.4*texture2D(grain,p*vec2(.6,1.7)).g)*under;
    vec3 glass=mix(vec3(.20,.36,.50),vec3(.52,.68,.82),cloud*.7);
    glass=mix(glass,vec3(.86,.93,1.),clamp(crack*.75+bubble*.5,0.,1.));
    float gl=.06+.5*pow(1.-clamp(-ray.y,0.,1.),3.);
    glass=mix(glass*.95,heavens(reflect(ray,normalize(vec3(.02*g.x,1.,.02*g.y)))),gl);
    glass=mix(glass,vec3(.93,.95,1.05),powder*.85*weather.z+powder*.2);
    float set=smoothstep(0.,1.,ice*1.6-.6*cloud);
    col=mix(col,glass*.97,set);
    a=mix(a,.97,set);
  }
  gl_FragColor=vec4(col,a);
  #include <colorspace_fragment>
}`,
  })
  surface.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    o.material = material
    o.castShadow = o.receiveShadow = false
    o.renderOrder = 3
  })
  const over = pour(root, [parts.piece('Overflow', new T.Group())], spilling)
  const ferry = ferryman(action(parts.piece('Raft', root), 'raft', 'Raft'))
  parts.piece('FerryLine', root)
  parts.piece('GateFar', root)
  parts.piece('GateNear', root)
  const { low, high } = site.canal
  return {
    ferry,
    draw(t: number, still: boolean) {
      const y = water.level.value
      surface.position.y = y
      surface.visible = y > 0.32
      spilling.value = Math.max(0, (y - low) / (high - low) - 0.86) * 7 * (1 - water.ice.value)
      over()
      ferry.draw(t, still)
    },
  }
}
