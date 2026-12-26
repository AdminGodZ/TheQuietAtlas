import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'
import { acts } from './rules'
import { cell, farthest, layers, type Layer, type Slice } from './space'
import { pearl } from './pearl'

// Everything on the island is laid into the slice by the graphics card. Two
// rules are enough. A box shows as much of itself as the slanted line crosses.
// Something round, a tree or a lantern, is round in the hidden direction too: a
// slice that passes it by at some distance shows a smaller one, and then none.
const most = 2 * farthest + 1
// One more place holds the image that walls and trees leave on the water when one
// looks down on it.
export const image = farthest + 1
// The traveller's own light comes first, then the lanterns of a court.
export const lights = 1 + Math.max(...acts.map((a) => a.lanterns.length))
const places = most + 1
const vectors = (n: number) => Array.from({ length: n }, () => new T.Vector3())
export const space = {
  across: { value: new T.Vector3(1, 0, 0) },
  into: { value: new T.Vector3(0, 1, 0) },
  away: { value: new T.Vector3(0, 0, 1) },
  // How far the island is from resting, between nothing and one.
  stir: { value: 0 },
  from: { value: vectors(places) },
  middle: { value: Array.from({ length: places }, () => new T.Vector2()) },
  // Where a slice stands in the picture, its size, and how much haze lies before it.
  spot: { value: Array.from({ length: places }, () => new T.Vector4(0, 0, 0, 0)) },
  veils: { value: Array.from({ length: places }, () => 1) },
  // How far the court has sunk into the gravel, and where that began.
  sunk: { value: 0 },
  hub: { value: new T.Vector3() },
  // At the end the lanterns stay when everything else goes.
  keep: { value: 0 },
  // The cell somebody ran against, and how much it still trembles.
  struck: { value: new T.Vector4() },
  // How steeply somebody looks down, between nothing and one.
  steep: { value: 0 },
  // Half the size of the whole island on the water, in metres.
  shore: { value: new T.Vector2(8, 8) },
  // A place in all three directions, and how strongly it burns.
  lamps: { value: Array.from({ length: lights }, () => new T.Vector4()) },
  grain: { value: noiseMap },
  time: skyTime,
}
export const slot = (n: number) => n + farthest

export const knobs = `
#define SLICES ${places}
uniform vec3 across,into,away;
uniform vec3 from[SLICES];
uniform vec2 middle[SLICES];
uniform vec4 spot[SLICES];
uniform float veils[SLICES];
uniform vec3 hub;
uniform vec4 struck;
uniform float sunk,keep,time;
`
const layout = `
${knobs}
varying vec4 here;
varying vec4 nature;
varying vec3 abroad,core,mine;
varying float veil,glowing;
flat varying float slice;
`
const laying = `
attribute vec4 place,mark,home;
attribute float glow;
uniform vec2 hold;
vec3 laid,turned;
// The edge of a stone keeps its shape while the middle gives way.
float squeeze(float x,float full,float left){
  float edge=full-abs(x),rim=min(.12,full*.5);
  float y=edge<rim?left-edge:(left-rim)*(abs(x)/(full-rim));
  return sign(x)*max(0.,left<rim?left-min(edge,left):y);
}
void lay(){
  int l=int(home.w+.5);
  vec3 p=position,n=normal;
  vec2 uw;
  core=home.xyz;mine=position;
  #ifdef BOX
    vec2 full=hold;
    if(mark.w>.5){p=vec3(-p.z,p.y,p.x);n=vec3(-n.z,n.y,n.x);full=hold.yx;}
    vec2 left=place.yw*${cell.toFixed(1)};
    p.x=squeeze(p.x,full.x,left.x);
    p.z=squeeze(p.z,full.y,left.y);
    n=normalize(vec3(n.x*full.x/max(left.x,.01),n.y,n.z*full.y/max(left.y,.01)));
    uw=place.xz+vec2(p.x,-p.z)/${cell.toFixed(1)};
  #elif defined(RIM)
    // A ring let into a wall closes like a pupil and keeps its thickness.
    if(RIM>.0){
      float far=max(length(p.xy),.0001);
      p.xy*=(far-RIM+RIM*place.z)/far;
    }else p*=place.z;
    if(mark.w>.5){p=vec3(-p.z,p.y,p.x);n=vec3(-n.z,n.y,n.x);}
    p.y+=place.w;
    uw=place.xy+vec2(p.x,-p.z)/${cell.toFixed(1)};
  #else
    float c=cos(mark.w),s=sin(mark.w);
    p.xz=mat2(c,-s,s,c)*p.xz*mark.z;n.xz=mat2(c,-s,s,c)*n.xz;
    p.y=p.y*mark.z+place.w;
    uw=place.xy+vec2(p.x,-p.z)/${cell.toFixed(1)};
  #endif
  // Between two courts everything inside goes down into the gravel, in a wave.
  vec3 q=abs(home.xyz-2.5);
  if(sunk>0.&&max(q.x,max(q.y,q.z))<2.6&&keep*glow<.5){
    float gone=smoothstep(0.,.5,sunk*1.5-distance(home.xyz,hub)*.17);
    p.y=p.y*(1.-.55*gone)-1.65*gone;
  }
  float shake=struck.w*step(distance(home.xyz,struck.xyz),.3);
  if(shake>0.)uw+=.016*shake*vec2(sin(time*71.),cos(time*83.))*smoothstep(-.1,.9,p.y);
  here=vec4(from[l]+across*uw.x+into*uw.y,p.y);
  nature=mark;glowing=glow;veil=veils[l];slice=home.w-${farthest.toFixed(1)};
  uw-=middle[l];
  laid=spot[l].xyz+spot[l].w*vec3(uw.x*${cell.toFixed(1)},p.y,-uw.y*${cell.toFixed(1)});
  // The image lies flat on the water, away from the light.
  if(l==${most})laid=vec3(laid.x+.66*laid.y,.1+.006*laid.y,laid.z-.52*laid.y);
  turned=n;
  SHADOW_ONLY
}
`
// The frame around the court follows the edge of the body, however long that is
// at the moment. Each corner says which way it lies and how far out.
const framing = `
attribute vec2 corner,tuck,out2;
attribute float layer,kind;
vec3 laid,turned;
float end(vec3 o,vec3 d,vec3 skip,float side,float e){
  float t=99.;
  for(int i=0;i<3;i++){
    if(abs(skip[i])>1e-4||abs(d[i])<1e-4)continue;
    t=min(t,side>0.?(5.+e-o[i])/d[i]:(o[i]+e)/d[i]);
  }
  return side*t;
}
void lay(){
  int l=int(layer+.5);
  float e=(corner.x>0.?out2.y:out2.x)/${cell.toFixed(1)},f=(corner.y>0.?out2.y:out2.x)/${cell.toFixed(1)};
  vec2 uw=vec2(end(from[l],across,into,corner.x,e),end(from[l],into,across,corner.y,f));
  uw-=corner*tuck/${cell.toFixed(1)};
  here=vec4(from[l]+across*uw.x+into*uw.y,position.y);
  core=vec3(0.);mine=vec3(0.);
  // On which side of the island: front and back, or left and right.
  nature=vec4(kind,abs(normal.x)>.5?1.:0.,1.,0.);glowing=0.;veil=veils[l];slice=layer-${farthest.toFixed(1)};
  uw-=middle[l];
  laid=spot[l].xyz+spot[l].w*vec3(uw.x*${cell.toFixed(1)},position.y,-uw.y*${cell.toFixed(1)});
  turned=normal;
  SHADOW_ONLY
}
`

// What a shader may ask about a place in the body. It expects to find that place
// in "here": three directions in cells, and the height in metres.
export const tools = `
uniform sampler2D grain;
uniform float stir;
uniform vec4 lamps[${lights}];
${pearl}
// Noise in all four directions, so that a vein runs on when the island turns.
vec4 grit(vec4 p,float f){
  p*=f;
  return .5*(texture2D(grain,vec2(p.x*.73+p.z*.61+p.w*.22,p.y*.79-p.z*.41+p.w*.55))
            +texture2D(grain,vec2(p.w*.81+p.y*.38-p.x*.29,p.x*.47+p.z*.57-p.y*.33)+.37));
}
vec4 calm(vec4 p,float f,float soft){
  p*=f;
  return .5*(textureLod(grain,vec2(p.x*.73+p.z*.61+p.w*.22,p.y*.79-p.z*.41+p.w*.55),soft)
            +textureLod(grain,vec2(p.w*.81+p.y*.38-p.x*.29,p.x*.47+p.z*.57-p.y*.33)+.37,soft));
}
// The third direction is the hour. Light and stone take its colour, from a rosy
// dawn over noon to a blue night.
vec3 hour(float h){
  h=clamp(h,0.,5.);
  vec3 c=mix(vec3(1.06,.955,.90),vec3(1.10,1.,.86),smoothstep(.5,1.5,h));
  c=mix(c,vec3(1.03,1.04,1.03),smoothstep(1.5,2.5,h));
  c=mix(c,vec3(.80,.68,.90),smoothstep(2.5,3.5,h));
  return mix(c,vec3(.33,.45,.80),smoothstep(3.5,4.5,h));
}
float dark(float h){return smoothstep(2.6,4.5,h);}
// Warm light reaches as far as a lantern is away, also when it is away in the
// direction nobody sees.
vec3 warmth(vec3 n){
  float sum=0.;
  for(int i=0;i<${lights};i++){
    vec3 q=(lamps[i].xyz-here.xyz)*2.;
    float hid=dot(q,away);
    vec3 v=vec3(dot(q,across),(i==0?1.35:1.28)-here.w,-dot(q,into));
    float d=dot(v,v)+hid*hid*.8;
    sum+=lamps[i].w*max(0.,.28+.72*dot(n,v)/sqrt(d+.02))*(1.-smoothstep(4.,16.,d))/(.45+d);
  }
  return vec3(1.,.52,.19)*sum;
}
vec3 bump(vec3 n,float h,float k){
  vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);
  // What is finer than a pixel only sparkles.
  k*=1.-.9*smoothstep(.006,.03,max(length(a),length(b)));
  vec3 r=cross(b,n),s=cross(n,a);
  float det=dot(a,r)*(gl_FrontFacing?1.:-1.);
  vec3 g=sign(det)*(dFdx(h)*r+dFdy(h)*s)*k;
  return normalize(abs(det)*n-g);
}
`
const dressing = `
{
  vec3 eye=normalize(abroad-cameraPosition);
  float dusk=dark(here.z);
  outgoingLight=(outgoingLight-LAMP)*hour(here.z)+LAMP*(1.+.9*dusk);
  outgoingLight+=diffuseColor.rgb*warmth(inverseTransformDirection(normal,viewMatrix))*(1.+1.2*dusk);
  // What somebody ran against answers with light. Beyond the edge it is the rim.
  float met=struck.w*(1.-smoothstep(.28,.62,distance(length(core)>0.?core:here.xyz,struck.xyz)));
  outgoingLight+=(diffuseColor.rgb*.75+.10)*vec3(1.,.72,.42)*met;
  // A mirage keeps its colours and loses its weight. Its foot dissolves first.
  float mist=veil;
  if(abs(slice)>.5){
    mist=mix(mist,1.,smoothstep(.25,-2.3,here.w));
    vec3 far=pearl(eye);
    float light=dot(outgoingLight,vec3(.21,.72,.07));
    outgoingLight=mix(outgoingLight,far*(.42+.85*outgoingLight/max(.25,light)*min(1.,.35+light)),.3);
    outgoingLight=mix(outgoingLight,far,mist)+LAMP*.5*(1.-mist);
  }
}
#include <opaque_fragment>`

export interface Look {
  // Half the size of a box, or how wide a ring in a wall is, nothing for the rest.
  box?: [number, number]
  inset?: number
  frame?: boolean
  // Declarations, then code that may change diffuseColor, roughnessFactor and
  // metalnessFactor, the normal, and what shines by itself (lamp).
  head?: string
  body?: string
  relief?: string
  shine?: string
  uniforms?: Record<string, T.IUniform>
  // What is cut away, and the declarations that needs.
  hole?: string
  bore?: string
}
function weave(look: Look, shadow: boolean) {
  const vertex = (look.frame ? framing : laying).replace(
    'SHADOW_ONLY',
    // The haze throws no shadow.
    shadow ? `if(abs(slice)>.5)laid=vec3(0.,-400.,0.);` : '',
  )
  const shape = look.box
    ? '#define BOX\n'
    : look.inset !== undefined
      ? `#define RIM ${look.inset.toFixed(3)}\n`
      : ''
  return (s: { vertexShader: string; fragmentShader: string; uniforms: Record<string, T.IUniform> }) => {
    Object.assign(s.uniforms, space, look.uniforms, {
      hold: { value: new T.Vector2(...(look.box ?? [1, 1])) },
    })
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${shape}${layout}${vertex}`)
      .replace('void main() {', 'void main() {\nlay();')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=turned;')
      .replace('#include <begin_vertex>', 'vec3 transformed=laid;abroad=(modelMatrix*vec4(laid,1.)).xyz;')
    if (shadow) {
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\n${shape}${layout}${look.bore ?? ''}`)
        .replace('void main() {', `void main() {\n${look.hole ?? ''}`)
      return
    }
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n#define LAMP lamp\n${shape}${layout}${tools}${look.bore ?? ''}${look.head ?? ''}`,
      )
      .replace('void main() {', `void main() {\n${look.hole ?? ''}\nvec3 lamp=vec3(0.);float lift=0.;`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n{${look.body ?? ''}}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{${look.relief ?? ''}}`)
      .replace('#include <opaque_fragment>', `{${look.shine ?? ''}}\noutgoingLight+=lamp;\n${dressing}`)
  }
}

let count = 0
export function material(look: Look, settings: T.MeshStandardMaterialParameters = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, ...settings })
  const key = 'shore ' + count++
  m.customProgramCacheKey = () => key
  m.onBeforeCompile = weave(look, false)
  const depth = new T.MeshDepthMaterial({ side: settings.side ?? T.FrontSide })
  depth.customProgramCacheKey = () => key + ' shadow'
  depth.onBeforeCompile = weave(look, true)
  m.userData.depth = depth
  return m
}

export interface Item {
  centre: [number, number, number]
  mark: [number, number, number, number]
  lift?: number
  glow?: number
}

// One shape in many places. Only the lists of what the slice meets are kept in
// memory that changes, and they change only while the island turns.
export function crowd(shape: T.BufferGeometry, m: T.Material, room: number, box: boolean, shadow = true) {
  const g = new T.InstancedBufferGeometry()
  g.setIndex(shape.index)
  for (const name of ['position', 'normal', 'color'])
    if (shape.hasAttribute(name)) g.setAttribute(name, shape.getAttribute(name))
  const list = (n: number) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(room * n), n)
    a.setUsage(T.DynamicDrawUsage)
    return a
  }
  const place = list(4),
    mark = list(4),
    home = list(4),
    glow = list(1)
  g.setAttribute('place', place)
  g.setAttribute('mark', mark)
  g.setAttribute('home', home)
  g.setAttribute('glow', glow)
  g.instanceCount = 0
  const mesh = new T.Mesh(g, m)
  mesh.customDepthMaterial = m.userData.depth
  mesh.castShadow = shadow
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  mesh.raycast = () => {}
  // The mirages stand at the end of the list and are left out of the shadows, and
  // the far ones out of the water.
  let all = 0,
    real = 0,
    near = 0
  mesh.onBeforeShadow = () => {
    all = g.instanceCount
    g.instanceCount = real
  }
  mesh.onAfterShadow = () => {
    g.instanceCount = all
  }
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    all = g.instanceCount
    // The mirror looks up from below the water.
    if (camera.position.y < 0) g.instanceCount = near
  }
  mesh.onAfterRender = () => {
    g.instanceCount = all
  }
  return {
    mesh,
    clear() {
      g.instanceCount = real = near = 0
    },
    put(at: readonly number[], item: Item, layer: number) {
      const i = g.instanceCount
      if (i >= room) return
      place.setXYZW(i, at[0]!, at[1]!, at[2]!, box ? at[3]! : (item.lift ?? 0))
      mark.setXYZW(i, ...item.mark)
      home.setXYZW(i, ...item.centre, slot(layer))
      glow.setX(i, item.glow ?? 0)
      g.instanceCount = i + 1
      if (!layer) real = i + 1
      if (Math.abs(layer) < 2) near = i + 1
    },
    flush() {
      mesh.visible = g.instanceCount > 0
      for (const a of [place, mark, home, glow]) {
        // Only the part of the list that is in use goes to the graphics card.
        a.clearUpdateRanges()
        a.addUpdateRange(0, g.instanceCount * a.itemSize)
        a.needsUpdate = true
      }
    },
  }
}
export type Crowd = ReturnType<typeof crowd>

export interface Station {
  at: [number, number, number]
  size: number
  veil: number
}
export const dim = () => {
  space.veils.value[slot(image)] = 1 - 0.5 * space.steep.value
}
// Hands the current slice to every shader of the island.
// Mirages near the end of the body fade while the slice slides through it.
export function settle(
  s: Slice,
  station: (n: number, l: Layer) => Station,
  sliding = false,
  all = layers(s),
): Layer[] {
  space.across.value.set(...s.across)
  space.into.value.set(...s.into)
  space.away.value.set(...s.hidden)
  space.stir.value = Math.sin(2 * s.angle)
  space.veils.value.fill(1)
  for (const l of all) {
    const i = slot(l.n)
    const { at, size, veil } = station(l.n, l)
    const deep = sliding && l.n ? Math.min(...l.from.map((v) => Math.min(v, 5 - v))) : 1
    space.from.value[i]!.set(...l.from)
    space.middle.value[i]!.set(...l.middle)
    space.spot.value[i]!.set(...at, size)
    space.veils.value[i] = 1 - (1 - veil) * Math.min(1, Math.max(0, deep * 2.6))
  }
  const own = all.find((l) => !l.n)!
  space.shore.value.set(own.half[0] * cell + 2.7, own.half[1] * cell + 2.7)
  const i = slot(0),
    j = slot(image)
  space.from.value[j]!.copy(space.from.value[i]!)
  space.middle.value[j]!.copy(space.middle.value[i]!)
  space.spot.value[j]!.copy(space.spot.value[i]!)
  dim()
  return all.filter((l) => space.veils.value[slot(l.n)]! < 0.995)
}
