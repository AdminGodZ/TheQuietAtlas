import * as T from 'three'
import type { Veil } from '../../game/types'
import { shared, heavens } from './air'
import { weld } from './weld'
import { passages } from './passages'

// Fog fills every space that is empty. The solid parts of the village leave
// clear hollows in it, measured exactly along each line of sight: what the
// back of a wall gives, its front takes away again.
const law = `
uniform sampler2D depth;
uniform vec2 clip,size;
const float thick=.17,crown=4.1,fade=1.5;
float seen(vec2 uv){
  float d=texture2D(depth,uv).x;
  return clip.x*clip.y/(clip.y-d*(clip.y-clip.x));
}
float high(float y){return y<crown?y:crown+fade*(1.-exp((crown-y)/fade));}
float dense(float y){return y<crown?1.:exp((crown-y)/fade);}
// How much air of the full density lies between the eye and a distance.
float passed(vec3 eye,vec3 ray,float d){
  float y=eye.y+ray.y*d;
  if(abs(ray.y)<.004)return dense(y)*d;
  return (high(y)-high(eye.y))/ray.y;
}
// The bank lies over the village and the sea behind it. The near shore and the
// pier stay clear, so that something solid stands in front of it.
uniform float bank;
float shore(vec2 p){
  float near=p.y+max(0.,-9.4-p.x)*1.7;
  // It rolls in from the open sea, and draws back the same way.
  float roll=smoothstep(0.,.42,bank*1.5-.5*clamp((p.y*.8-p.x*.45+14.)/26.,0.,1.)-.08*sin(p.x*.6+p.y*.3));
  return roll* smoothstep(6.6,1.4,near)*(1.-smoothstep(.8,1.45,length(p/vec2(17.5,p.y<0.?19.:11.5))));
}`

export function fogbank(hulls: T.Object3D): Veil & { dispose: () => void } {
  const lens = {
    depth: { value: null as T.Texture | null },
    clip: { value: new T.Vector2() },
    size: { value: new T.Vector2() },
    forward: { value: new T.Vector3() },
    bank: { value: 0 },
  }
  const bodies = new T.Scene()
  const shape = weld([hulls], () => true).geometry
  const mesh = new T.Mesh(
    shape,
    new T.ShaderMaterial({
      uniforms: lens,
      side: T.DoubleSide,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneFactor,
      blendSrcAlpha: T.OneFactor,
      blendDstAlpha: T.OneFactor,
      blendEquationAlpha: T.MinEquation,
      vertexShader: `varying vec3 here;void main(){here=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 here;
uniform vec3 forward;
${law}
void main(){
  vec3 way=here-cameraPosition;
  float far=length(way);
  vec3 ray=way/far;
  float solid=seen(gl_FragCoord.xy/size)/max(.1,dot(ray,forward));
  float d=min(far,solid);
  // Count from a point near the island, so that small differences survive.
  float from=max(0.,length(cameraPosition)-14.);
  float amount=(passed(cameraPosition,ray,d)-passed(cameraPosition,ray,from))*(gl_FrontFacing?-1.:1.);
  gl_FragColor=vec4(amount*shore(here.xz),0.,0.,far);
}`,
    }),
  )
  mesh.frustumCulled = false
  bodies.add(mesh)
  const half = { type: T.HalfFloatType, depthBuffer: false }
  const hollow = new T.WebGLRenderTarget(1, 1, half),
    bank = new T.WebGLRenderTarget(1, 1, half)
  const back = { value: new T.Matrix4() },
    eye = { value: new T.Vector3() }
  const screen = new T.Scene()
  screen.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: { ...shared, ...lens, back, eye, hollow: { value: hollow.texture } },
        depthTest: false,
        depthWrite: false,
        vertexShader: `varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader: `varying vec2 coord;
uniform sampler2D hollow,grain;
uniform mat4 back;
uniform vec3 eye,forward;
uniform float clock;
${law}
${heavens}
${passages}
void main(){
  vec4 f=back*vec4(coord*2.-1.,1.,1.);
  vec3 ray=normalize(f.xyz/f.w-eye);
  float end=min(seen(coord)/max(.1,dot(ray,forward)),90.);
  float top=crown+fade*3.;
  float start=eye.y>top?(ray.y<-.001?(eye.y-top)/-ray.y:1e4):0.;
  vec4 h=texture2D(hollow,coord);
  Look open=passage(eye,ray,end,clock);
  float sum=0.,before=0.,ahead=0.;
  if(start<end){
    const int N=24;
    float step_=(end-start)/float(N);
    // The clouds are sampled at uneven places, which hides the steps. How the
    // bank thins with height is exact, so that nothing speckles there.
    float k=start+step_*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
    float low=start,from=high(eye.y+ray.y*start);
    for(int i=0;i<N;i++){
      vec3 p=eye+ray*k;
      float to=high(eye.y+ray.y*(low+step_));
      float air=abs(ray.y)<.004?dense(p.y)*step_:(to-from)/ray.y;
      vec2 q=p.xz*.034+vec2(.0021,.0008)*clock;
      float big=textureLod(grain,q+p.y*.011,2.).r;
      float small=textureLod(grain,q*3.3+p.y*.05-clock*.002,3.).g;
      float body=smoothstep(.16,.78,.7*big+.36*small);
      // It opens a little around whoever comes close.
      float rho=air*mix(.07,1.,shore(p.xz))*(.3+1.35*body)*mix(.16,1.,smoothstep(3.,17.,k));
      sum+=rho;
      before+=rho*clamp((h.a-low)/step_,0.,1.);
      ahead+=rho*clamp((open.at-low)/step_,0.,1.);
      from=to;
      low+=step_;
      k+=step_;
    }
  }
  float clear=max(0.,h.r);
  // A house of nothing is a clear room in the fog, seen through what hangs
  // before it, and almost nothing gathers behind.
  float room=1.-exp(-1.5*clear);
  float shine=mix(exp(-thick*sum),exp(-thick*(.5*before+.12*max(0.,sum-before))),room);
  float side=.5+.5*dot(normalize(ray.xz),normalize(towardsSun.xz));
  vec3 milk=mix(vec3(.78,.78,1.08),vec3(1.40,1.14,.92),smoothstep(.05,.8,side));
  milk+=vec3(.9,.5,.2)*pow(max(0.,dot(ray,towardsSun)),4.);
  vec3 col=milk*(1.-shine);
  // The ground before an open way is lit from inside.
  float pool=end<89.?spilt(eye+ray*end)*smoothstep(.45,1.,weather.w):0.;
  col+=vec3(1.15,.48,.13)*pool*shine*.85;
  if(open.mask>0.){
    // What hangs before a mouth veils it, but never hides it.
    float free=mix(.42,1.,exp(-thick*ahead));
    vec3 inner=milk*(1.-free)+open.light*free;
    float cover=open.mask*open.cover*smoothstep(.45,1.,weather.w);
    col=mix(col,inner,cover);
    shine*=1.-cover;
  }
  gl_FragColor=vec4(col,shine);
  gl_FragColor=mix(vec4(0.,0.,0.,1.),gl_FragColor,smoothstep(0.,.45,weather.w));
}`,
      }),
    ),
  )
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const clear = new T.Color()
  return {
    texture: bank.texture,
    draw(gl, camera, depth, width, height) {
      if (shared.weather.value.w < 0.002) return false
      const w = Math.ceil(width * 0.62),
        h = Math.ceil(height * 0.62)
      hollow.setSize(w, h)
      bank.setSize(w, h)
      const c = camera as T.PerspectiveCamera
      lens.depth.value = depth
      lens.bank.value = shared.weather.value.w
      lens.clip.value.set(c.near, c.far)
      lens.size.value.set(w, h)
      c.getWorldDirection(lens.forward.value)
      back.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse)
      eye.value.copy(c.position)
      gl.getClearColor(clear)
      const alpha = gl.getClearAlpha()
      gl.setClearColor(0, 500)
      gl.setRenderTarget(hollow)
      gl.clear()
      gl.render(bodies, camera)
      gl.setRenderTarget(bank)
      gl.render(screen, flat)
      gl.setClearColor(clear, alpha)
      return true
    },
    dispose() {
      hollow.dispose()
      bank.dispose()
    },
  }
}
