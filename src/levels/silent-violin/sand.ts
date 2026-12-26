import * as T from 'three'
import { figures, type Voices } from './belly'
import { grains, reachX, reachZ, type Plate } from './plate'
import { notes } from './rules'
import { sequence } from '../../world/craft'
import { picture } from '../../world/detail'
import { penumbra } from './shade'

// Every grain has a place in each of the nine figures. On the way from one to
// the next it hops: it lands, is thrown up again by the swinging wood, and comes
// down a little nearer to where it can rest. Its path follows from the time
// alone, so nothing has to be simulated or kept.
const hop = `
attribute vec2 rest;
attribute vec2 goal;
attribute vec2 ghost;
attribute vec4 seed;
uniform vec4 beat;
uniform float size,pixels;
varying vec3 tint,face,abroad;
varying float glint;
#include <common>
#include <shadowmap_pars_vertex>
const vec2 reach=vec2(${reachX.toFixed(2)},${reachZ.toFixed(2)});
vec2 hash(float n){
  vec3 q=fract(vec3(n,n+17.31,n*.731)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.xx+q.yz)*q.zy)-.5;
}
// Where the grain would lie if it came down at this moment.
vec2 landing(float when,float n,out float throwing){
  vec2 a=(rest*2.-1.)*reach,b=(goal*2.-1.)*reach;
  float travel=clamp((when-beat.x)/beat.y,0.,1.);
  float wake=.02+.2*(1.-abs(swingAt(a,notes.y)))+.16*seed.x;
  float s=smoothstep(wake,wake+.38+.2*seed.y,travel);
  vec2 p=mix(a,b,s);
  float still=1.,loose=0.;
  if(pace.w>.001){
    // The loosest grains go over to the tried note first. The others tremble on
    // the ridge, except where that one keeps as still as the note that sounds.
    vec2 c=(ghost*2.-1.)*reach;
    float stir=unrest(p),at=.06+seed.z*.8;
    float g=smoothstep(at,at+.22,pace.w)*step(.08+.3*seed.x,stir);
    p=mix(p,c,g);
    still=1.-g;
    loose=pace.w*(.5*g*still+.26*mix(stir,1.,g)*(.4+seed.y));
  }
  float now=travel<1.?swingAt(p,notes.y):swingNow(p);
  float swingHere=abs(mix(now,swingAt(p,notes.x),(1.-smoothstep(0.,.12,travel))*still));
  float on=4.*s*(1.-s);
  throwing=beat.z*smoothstep(.05,.5,swingHere)+beat.w*(.2+.8*swingHere)*max(on,1.-smoothstep(.82,1.,travel))*step(.001,travel)*step(travel,.999);
  throwing+=loose;
  // A knock runs outwards through the wood and lifts the grains it passes.
  float since=when-knock.z;
  if(since>0.&&since<1.8){
    float d=distance(p,knock.xy);
    throwing+=knock.w*exp(-pow((d-3.1*since)*2.4,2.)-.55*d-1.3*since);
  }
  vec2 stray=hash(n*7.13+seed.w*911.);
  return p+stray*throwing*(.5+1.15*on);
}
void main(){
  float rate=3.1+2.6*seed.w;
  float t=clock*rate+seed.x*61.;
  float n=floor(t),u=t-n;
  float now=(n-seed.x*61.)/rate,next=now+1./rate;
  float before,after;
  vec2 p=landing(now,n,before),q=landing(next,n+1.,after);
  vec2 here=mix(p,q,u);
  float high=(.5*(before+after))*(.35+1.3*seed.y)*4.*u*(1.-u);
  vec2 ground=floorAt(here);
  float heap=pileNow(here,0.);
  float wood=pace.y>.0005?swingNow(here)*pace.y*sin(pace.z)*ground.y:0.;
  float bulk=size*(.6+.75*seed.y*seed.y);
  // A cloud on its way looks thinner than the heap it came from. Fuller grains
  // make up for that.
  float under=clamp((clock-beat.x)/beat.y,0.,1.);
  bulk*=1.+.75*beat.w*smoothstep(.05,.3,under)*(1.-smoothstep(.72,.98,under));
  vec3 at=vec3(here.x,ground.x+heap*(.9+.1*seed.z)+wood+bulk*.22+.62*high,here.y);
  vec4 w=modelMatrix*vec4(at,1.);
  abroad=w.xyz;
  vec4 view=viewMatrix*w;
  gl_Position=projectionMatrix*view;
  float dots=bulk*pixels*projectionMatrix[1][1]/gl_Position.w;
  // From far off a grain is smaller than a pixel. Show fewer instead of fatter ones.
  if(dots<1.5&&seed.w>dots*dots/2.25)gl_Position=vec4(2.,2.,2.,1.);
  gl_PointSize=clamp(dots,1.5,48.);
  // The slope it lies on, so that a ridge keeps its bright and its dark side.
  const float e=.06;
  vec3 up=normalize(vec3(pileNow(here-vec2(e,0.),0.)-pileNow(here+vec2(e,0.),0.),2.*e,pileNow(here-vec2(0.,e),0.)-pileNow(here+vec2(0.,e),0.)));
  up=normalize(mix(up,vec3(0.,1.,0.),clamp(high*9.,0.,1.)));
  float block=0.;
  vec2 toSun=normalize(sunward.xz);
  float rise=sunward.y/length(sunward.xz);
  for(int i=1;i<=5;i++){
    float d=.09*float(i);
    block=max(block,(pileNow(here+toSun*d,0.)-heap-.62*high-d*rise-.004)/(.012+.03*d));
  }
  face=mat3(modelMatrix)*up;
  vec4 worldPosition=w,mvPosition=view;
  #include <shadowmap_vertex>
  glint=(1.-.9*smoothstep(0.,1.,block));
  tint=mix(vec3(.44,.28,.13),vec3(.72,.52,.29),seed.z);
  tint=mix(tint,vec3(.20,.105,.06),step(.93,seed.x)*.8);
  tint=mix(tint,vec3(.62,.34,.22),step(seed.x,.07)*.7);
}`

export function* sandfall(
  root: T.Object3D,
  plate: Plate,
  voice: Voices,
  light: { sun: T.Color; sky: T.Color; ground: T.Color; towards: T.Vector3 },
) {
  const r = sequence(907)
  const g = new T.BufferGeometry()
  const seeds = new Float32Array(grains * 4)
  for (let i = 0; i < seeds.length; i++) seeds[i] = r()
  const rests: T.BufferAttribute[] = []
  for (let n = 0; n < notes; n++) {
    rests.push(new T.BufferAttribute(plate.crowd(n), 2, true))
    yield
  }
  // The renderer asks every mesh for positions, if only to count its points.
  g.setAttribute('position', new T.BufferAttribute(new Uint8Array(grains * 4), 4))
  g.setAttribute('seed', new T.BufferAttribute(seeds, 4))
  g.setAttribute('rest', rests[0]!)
  g.setAttribute('goal', rests[0]!)
  g.setAttribute('ghost', rests[0]!)
  const uniforms = {
    ...voice,
    // When the change began, how long it takes, and how lively the grains are
    // while the note sounds and while the figure changes.
    beat: { value: new T.Vector4(-10, 1, 0, 0) },
    size: { value: 0.0185 },
    pixels: { value: 450 },
    sun: { value: light.sun },
    sky: { value: light.sky },
    below: { value: light.ground },
    towards: { value: light.towards },
  }
  const m = new T.ShaderMaterial({
    uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, T.UniformsLib.lights]),
    fog: true,
    lights: true,
    vertexShader: figures + hop,
    fragmentShader: `
    #include <common>
    #include <lights_pars_begin>
    ${penumbra}
    #include <shadowmask_pars_fragment>
    uniform vec3 sun,sky,below,towards;
    uniform vec3 fogColor;uniform float fogDensity;
    varying vec3 tint,face,abroad;varying float glint;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float r=dot(p,p);
      if(r>1.)discard;
      // Each grain is a chip with a round back.
      vec3 eye=normalize(cameraPosition-abroad);
      vec3 side=normalize(cross(vec3(0.,1.,0.),eye)),over=cross(eye,side);
      vec3 round=side*p.x-over*p.y+eye*sqrt(1.-r);
      vec3 n=normalize(face*1.25+round);
      float shown=glint*getShadowMask();
      float lit=max(0.,dot(n,towards))*shown;
      vec3 c=tint*(sun*lit+mix(below,sky,n.y*.5+.5))*.318;
      vec3 h=normalize(towards+eye);
      c+=sun*shown*pow(max(0.,dot(normalize(round+face*.4),h)),60.)*.12;
      float away=length(cameraPosition-abroad);
      c=mix(c,fogColor,1.-exp(-fogDensity*fogDensity*away*away));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  })
  Object.assign(m.uniforms, uniforms)
  const cloud = new T.Points(g, m)
  cloud.name = 'Sand'
  cloud.frustumCulled = false
  cloud.receiveShadow = true
  cloud.raycast = () => {}
  root.add(cloud)
  cloud.onBeforeRender = (renderer, _scene, camera) => {
    // Nobody can tell the grains apart in the mirror of the sea.
    g.setDrawRange(0, camera === picture.eye ? grains : 0)
    const target = renderer.getRenderTarget()
    uniforms.pixels.value = 0.5 * (target ? target.height : renderer.domElement.height)
  }
  return {
    cloud,
    beat: uniforms.beat.value,
    // Point the grains at the figure they leave and the one they make for.
    figure(from: number, to: number, tried: number) {
      g.setAttribute('rest', rests[from]!)
      g.setAttribute('goal', rests[to]!)
      g.setAttribute('ghost', rests[tried]!)
    },
  }
}
