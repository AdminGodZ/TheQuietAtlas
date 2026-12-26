import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'
import site from './layout.json' with { type: 'json' }
import { lamps } from './rules.ts'

// What the whole mountain shares: where lamps burn, how late it is, and the
// clouds, whose top is a function so that rock can sink into it softly.
// Fires that burn all evening, besides the lamps of the puzzle.
const rooms = 7
export const glow = { value: Array.from({ length: lamps + rooms }, () => new T.Vector4()) }
export const late = { value: 0 }
export const rose = { value: 1 }
export const west = new T.Vector3(-20, 8, 6.5).normalize()

const tint = (n: number) => ({ value: new T.Color(n) })
export const tones = {
  crest: tint(0xfff3e4),
  hollow: tint(0x7c9cd2),
  blush: tint(0xffbf78),
  haze: tint(0xc9cbdc),
}
export const shared = () => ({
  grain: { value: noiseMap },
  clock: skyTime,
  lampAt: glow,
  late,
  rose,
  ...tones,
  west: { value: west },
})
export const clouds = `
uniform sampler2D grain;
uniform float clock,late,rose;
uniform vec3 crest,hollow,blush,haze,west;
float chance2(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
// Smooth noise around zero, with its slope in y and z.
vec3 wave2(vec2 p){
  vec2 i=floor(p),f=p-i;
  vec2 u=f*f*f*(f*(f*6.-15.)+10.),d=30.*f*f*(f*(f-2.)+1.);
  float a=chance2(i),b=chance2(i+vec2(1.,0.)),c=chance2(i+vec2(0.,1.)),e=chance2(i+1.);
  float k=a-b-c+e;
  return vec3(2.*(a+(b-a)*u.x+(c-a)*u.y+k*u.x*u.y)-1.,2.*d*vec2(b-a+k*u.y,c-a+k*u.x));
}
// Round on top, narrow in the valleys.
vec3 puff(vec2 p,float size,float soft){
  vec3 w=wave2(p*size);
  float a=sqrt(w.x*w.x+soft);
  return vec3(a,w.x/a*w.yz*size);
}
vec3 cloudForm(vec2 p){
  vec2 drift=vec2(clock*.05,clock*.018);
  float far=length(p);
  float swell=mix(.62,1.25,smoothstep(8.,34.,far));
  vec3 a=wave2(p*.083+drift*.5)*vec3(1.,.083,.083);
  vec3 b=puff(p+drift*2.+a.x*1.4,.21,.02);
  vec3 c=puff(p-drift*3.+b.x*.9,.52,.03);
  // Low around the rock, so that the feet of the towers stay visible, then rising in banks.
  float bank=mix(-1.25,-.35,smoothstep(9.,24.,far));
  return vec3(bank,0.,0.)+(1.15*a+1.05*b+.42*c)*swell;
}
float cloudTop(vec2 p){return cloudForm(p).x;}
vec3 cloudTint(float h,float lit){
  float t=smoothstep(-1.2,1.5,h);
  vec3 c=mix(hollow,crest,clamp(t*.62+.75*lit-.22,0.,1.));
  c+=blush*lit*lit*(.1+.42*t)*rose;
  return c*mix(vec3(1.),vec3(.19,.25,.44),late);
}
`
const lamplight = `
uniform vec4 lampAt[${lamps + rooms}];
vec3 lamplight(vec3 p,vec3 n){
  float sum=0.;
  for(int i=0;i<${lamps + rooms};i++){
    vec4 l=lampAt[i];
    if(l.w<=0.)continue;
    vec3 d=l.xyz-p;
    float r=dot(d,d);
    if(r>42.)continue;
    float fall=1.-r/42.;
    sum+=l.w*fall*fall/(r+.42)*max(0.,.24+.76*dot(n,d)*inversesqrt(r));
  }
  return sum*vec3(1.55,.6,.155);
}
`
// Metal answers a flame with a small sharp light of its own.
const glint = `
vec3 glint(vec3 p,vec3 n,vec3 eye){
  float sum=0.;
  for(int i=0;i<${lamps + rooms};i++){
    vec4 l=lampAt[i];
    if(l.w<=0.)continue;
    vec3 d=l.xyz-p;
    float r=dot(d,d);
    if(r>30.)continue;
    float s=max(0.,dot(n,normalize(d*inversesqrt(r)+eye)));
    s*=s;s*=s;s*=s;s*=s;
    sum+=l.w*(s+4.*s*s*s)/(r+.6);
  }
  return sum*vec3(2.6,1.35,.5);
}
`
// The two rooms are half dark, whatever the sky does.
const indoors = `
float indoors(vec3 p){
  vec3 a=abs(p-vec3(.75,7.,.55))-vec3(2.68,1.78,2.02);
  vec3 b=abs(p-vec3(6.25,2.1,1.72))-vec3(1.18,1.05,1.0);
  return max(smoothstep(.0,-.45,max(a.x,max(a.y,a.z))+.25),smoothstep(.0,-.4,max(b.x,max(b.y,b.z))+.2));
}
`
const relief = `
#define EMBOSS(h,k) normal=emboss(normal,faceDirection,h,k)
vec3 emboss(vec3 n,float facing,float h,float k){
  vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
  vec3 r1=cross(sy,n),r2=cross(n,sx);
  float det=dot(sx,r1)*facing;
  vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);
  return normalize(abs(det)*n-k*g);
}
float chance3(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.zyx+31.32);
  return fract((p.x+p.y)*p.z);
}
// The slope of smooth noise in x, y and z, and its value in w.
vec4 wave3(vec3 x){
  vec3 i=floor(x),f=x-i;
  vec3 u=f*f*f*(f*(f*6.-15.)+10.),d=30.*f*f*(f*(f-2.)+1.);
  float a=chance3(i),b=chance3(i+vec3(1.,0.,0.)),c=chance3(i+vec3(0.,1.,0.)),e=chance3(i+vec3(1.,1.,0.));
  float g=chance3(i+vec3(0.,0.,1.)),h=chance3(i+vec3(1.,0.,1.)),k=chance3(i+vec3(0.,1.,1.)),l=chance3(i+1.);
  float k1=b-a,k2=c-a,k3=g-a,k4=a-b-c+e,k5=a-c-g+k,k6=a-b-g+h,k7=-a+b+c-e+g-h-k+l;
  float v=a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z;
  vec3 s=d*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y);
  return vec4(s,v);
}
// Lean a normal against a slope given in the world.
#define CARVE(slope) face=normalize(face-((slope)-face*dot(slope,face)));normal=normalize((viewMatrix*vec4(face,0.)).xyz)
vec4 around(vec3 p,vec3 n,float s){
  vec3 w=pow(abs(n),vec3(5.));
  w/=w.x+w.y+w.z;
  return w.x*texture2D(grain,p.zy*s)+w.y*texture2D(grain,p.xz*s)+w.z*texture2D(grain,p.xy*s);
}
`
// Each surface paints its own grain. Everything works in world space, because
// none of these ever move.
const surfaces: Record<string, string> = {
  Cliff: `
    float away=length(vViewPosition),close=smoothstep(15.,6.,away);
    float steep=smoothstep(.85,.35,abs(face.y));
    vec4 broad=around(site*vec3(1.,.42,1.),face,.055);
    vec4 grit=around(site*vec3(.7,1.5,.7),face,1.3);
    vec4 w1=wave3(site*vec3(1.1,.8,1.1));
    // Fine layers inside every bed. They all rise to the left, like the beds.
    float bed=dot(site,vec3(.075,1.,.03))+.05*w1.w;
    float thin=texture2D(grain,vec2(bed*.13,.021*(site.x+site.z))).g;
    float layer=texture2D(grain,vec2(.09*(site.x-site.z)+.31*floor(bed*.62),bed*.47)).r;
    diffuseColor.rgb*=1.+steep*(.26*(thin-.5)+.3*(layer-.5));
    // Upright joints, broken off where one bed meets the next.
    float course=floor(bed*.62);
    vec4 joint=wave3(site*vec3(.85,.13,.85)+course*vec3(7.3,0.,3.1));
    float crack=steep*smoothstep(.022,.004,abs(joint.w-.5))*smoothstep(.3,.6,w1.w+.25*(joint.w-.5))*smoothstep(48.,20.,away);
    diffuseColor.rgb*=1.-.5*crack;
    diffuseColor.rgb*=.94+.2*(broad.r-.5)+.5*close*(grit.r-.47);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.18,1.,.82),smoothstep(.5,.66,broad.g)*.6);
    // Snow only stays where it can lie. It is one calm white, in the sun and in the shade.
    float high=smoothstep(16.,20.5,site.y);
    float bare=mix(.52,.34,high);
    float snow=smoothstep(bare,bare+.09,face.y+.14*(w1.w-.5)+high*.2*(broad.g-.42));
    snow*=smoothstep(.2,1.6,site.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.97,1.),snow);
    roughnessFactor=mix(.94,.72,snow);
    CARVE((1.-snow)*.05*w1.xyz);
    EMBOSS((1.-snow)*(.05*steep*layer+.016*close*grit.r-.05*crack),.6);
    cold=snow;`,
  Drift: `
    vec4 w1=wave3(site*2.3),w2=wave3(site*9.);
    diffuseColor.rgb*=mix(vec3(.84,.9,1.),vec3(1.03),w1.w);
    CARVE(.04*2.3*w1.xyz+.004*9.*w2.xyz);
    cold=1.;`,
  Limewash: `
    vec2 wall=vec2(site.x+site.z*.83,site.y);
    // Whitewash is poured down from the roof every autumn, so it runs.
    vec4 run=texture2D(grain,wall*vec2(.62,.05));
    vec4 thin=texture2D(grain,wall*vec2(1.7,.16)+.04*run.g);
    vec3 s1=vec3(2.6,1.7,2.6),s2=vec3(9.,2.2,9.);
    vec4 w1=wave3(site*s1),w2=wave3(site*s2);
    float stream=smoothstep(.4,.66,.6*run.r+.42*thin.r);
    diffuseColor.rgb*=mix(vec3(.96,.92,.88),vec3(1.2,1.18,1.14),stream);
    diffuseColor.rgb*=.92+.13*w1.w;
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.8,.66,.52),smoothstep(.62,.8,thin.r)*.4);
    CARVE(.03*w1.xyz*s1+.008*w2.xyz*s2);`,
  Twigs: `
    vec2 q=vec2(site.x+site.z,site.y)*31.;
    vec2 cell=floor(q+vec2(.5*mod(floor(q.y),2.),0.));
    vec2 e=fract(q+vec2(.5*mod(floor(q.y),2.),0.))-.5;
    float own=texture2D(grain,(cell+.5)/512.).b;
    float end=1.-smoothstep(.05,.24,dot(e,e));
    float near=smoothstep(26.,7.,length(vViewPosition));
    diffuseColor.rgb*=mix(.92,(.32+.95*end)*(.62+.75*own),near);
    EMBOSS(.02*end*near*(.5+own),.8);`,
  Slab: `
    vec4 w1=wave3(site*3.4),w2=wave3(site*13.);
    diffuseColor.rgb*=.78+.3*w1.w+.14*w2.w;
    CARVE(.026*3.4*w1.xyz+.005*13.*w2.xyz);`,
  Joinery: `
    vec4 fine=around(site,face,.7);
    diffuseColor.rgb*=.9+.2*fine.r;
    float worn=smoothstep(.64,.8,fine.g);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.1,.065),worn*.22);
    roughnessFactor=.46+.2*fine.r;
    EMBOSS(.018*fine.r,.35);`,
  Plank: `
    vec4 fine=around(site*vec3(.5,2.6,2.6),face,.7);
    diffuseColor.rgb*=.66+.68*fine.g;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.19,.2),smoothstep(.5,.72,fine.r)*.35);
    EMBOSS(.03*fine.r,.5);`,
  Gilt: `
    vec4 fine=around(here,face,.8);
    diffuseColor.rgb*=mix(vec3(.74,.6,.5),vec3(1.06),smoothstep(.36,.56,fine.r));
    roughnessFactor=.24+.2*fine.r;
    EMBOSS(.012*fine.r,.35);
    // Gold keeps a little of the sky when everything else has gone dark.
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(.17,.17,.2)*late*(.35+.65*max(0.,face.y))*smoothstep(-.6,.6,face.z);`,
  Lotus: `
    vec4 fine=around(here,face,.8);
    diffuseColor.rgb*=mix(vec3(.86,.74,.62),vec3(1.06),smoothstep(.36,.56,fine.r));
    roughnessFactor=.26+.18*fine.r;
    EMBOSS(.01*fine.r,.35);
    // The golden bowls are polished every day. They hold the last light of the sky.
    totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(.4,.36,.33),vec3(.3,.29,.3),late)*(.45+.55*max(0.,face.y))*smoothstep(-.9,.5,face.z);
    // A glint wanders over the mountain and touches one bowl after the other.
    float wave=fract(clock*.11-site.x*.021-site.y*.017);
    totalEmissiveRadiance+=vec3(1.,.72,.3)*smoothstep(.06,.0,abs(wave-.5))*pow(max(0.,dot(face,normalize(vec3(-.35,.35,.87)))),5.)*mix(.5,1.,late);`,
  Bell: `
    vec4 fine=around(here,face,.9);
    diffuseColor.rgb*=mix(vec3(.6,.54,.5),vec3(1.12,1.05,.94),smoothstep(.34,.6,fine.r));
    roughnessFactor=.28+.22*fine.r;
    EMBOSS(.035*fine.r,.5);`,
  Weave: `
    vec4 fine=around(here,face,1.4);
    float near=smoothstep(14.,5.,length(vViewPosition));
    vec3 k=here*230.;
    float thread=sin(k.x+k.z)*sin(k.y)*near;
    diffuseColor.rgb*=.88+.22*fine.r+.07*thread;
    EMBOSS(.012*fine.r+.0012*thread,.4);`,
  Terracotta: `
    vec4 fine=around(here,face,.8);
    diffuseColor.rgb*=.82+.36*fine.r;
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(.09,.1,.15)*late;
    roughnessFactor=.52+.4*fine.r;
    EMBOSS(.02*fine.r,.45);`,
  Pane: ``,
  Butter: `
    // A little light goes through butter.
    totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(.06),vec3(.3,.29,.32),late);`,
  Flame: ``,
  Eyes: ``,
}
const metal = new Set(['Gilt', 'Lotus', 'Bell'])

// The evening light comes in low and the map of its shadows is large, so the
// surfaces stand off from it a little more. Otherwise the snow shows its stripes.
const shade = T.ShaderChunk.shadowmap_vertex.replaceAll('.shadowNormalBias', '.shadowNormalBias*4.')

// Fur and cloth catch the light of the lamps as well.
const warm = new Set<T.Material>()
export function warmed(m: T.Material) {
  if (warm.has(m) || m.name in surfaces) return
  warm.add(m)
  const before = m.onBeforeCompile,
    key = m.customProgramCacheKey()
  m.customProgramCacheKey = () => 'warm ' + key
  m.onBeforeCompile = (s, renderer) => {
    before.call(m, s, renderer)
    s.uniforms.lampAt = glow
    s.vertexShader =
      'varying vec3 warmAt;\n' +
      s.vertexShader.replace('#include <shadowmap_vertex>', shade).replace(
        '#include <fog_vertex>',
        `#include <fog_vertex>
        vec4 warmSpot=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          warmSpot=instanceMatrix*warmSpot;
        #endif
        warmAt=(modelMatrix*warmSpot).xyz;`,
      )
    s.fragmentShader =
      'varying vec3 warmAt;\n' +
      lamplight +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `outgoingLight+=diffuseColor.rgb*lamplight(warmAt,transformDirectionByInverseViewMatrix(normal,viewMatrix));
        #include <opaque_fragment>`,
      )
  }
}

export function weathered(m: T.MeshStandardMaterial) {
  const own = surfaces[m.name]
  if (own === undefined) return
  const key = m.name
  if (key === 'Pane') {
    m.emissive.set(0xff8f36)
    m.emissiveIntensity = 1.15
  }
  if (key === 'Flame') {
    m.emissive.set(0xffa234)
    m.emissiveIntensity = 2.6
  }
  if (metal.has(key)) m.envMapIntensity = 1.7
  m.customProgramCacheKey = () => 'lamps ' + key
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared())
    const vary = 'varying vec3 here,site;\n'
    s.vertexShader =
      vary +
      s.vertexShader.replace('#include <shadowmap_vertex>', shade).replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        here=position;
        vec4 spot=vec4(position,1.);
        #ifdef USE_INSTANCING
          spot=instanceMatrix*spot;
          here=spot.xyz;
        #endif
        site=(modelMatrix*spot).xyz;`,
      )
    s.fragmentShader =
      vary +
      clouds +
      lamplight +
      glint +
      indoors +
      s.fragmentShader
        .replace('void main() {', relief + 'void main() {')
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          vec3 face=transformDirectionByInverseViewMatrix(normal,viewMatrix);
          float cold=0.;
          ${own}`,
        )
        .replace(
          '#include <opaque_fragment>',
          `vec3 turned=transformDirectionByInverseViewMatrix(normal,viewMatrix);
          outgoingLight*=${key === 'Flame' || key === 'Pane' ? '1.' : 'mix(1.,.34,indoors(site))'};
          outgoingLight+=${metal.has(key) ? '1.35*' : ''}diffuseColor.rgb*lamplight(site,turned)*${key === 'Pane' ? '.1' : '1.'};
          ${metal.has(key) ? 'outgoingLight+=diffuseColor.rgb*glint(site,turned,normalize(cameraPosition-site));' : ''}
          // The last sun has already left the foot of the mountain. Its line climbs until only the summit burns.
          float line=mix(22.,8.6,rose);
          float ray=smoothstep(line,line+5.,site.y+1.2*(texture2D(grain,site.xz*.05).r-.5));
          outgoingLight+=${metal.has(key) ? '.3*' : ''}rose*ray*diffuseColor.rgb*vec3(2.,1.06,.44)*(.05+max(0.,dot(turned,west)));
          float top=cloudTop(site.xz);
          float sunk=smoothstep(top+1.25,top-.35,site.y+.5*(texture2D(grain,vec2(site.x+site.z,site.y)*.09+clock*.004).r-.5));
          outgoingLight=mix(outgoingLight,cloudTint(top,.25),sunk);
          #include <opaque_fragment>`,
        )
  }
}

// The stove burns all the time. The other fires are those of the hall for
// somebody who stands in it, and for everybody else the lanterns on the stairs.
const stove = [
  // The stone lantern in the court.
  [-2.62, 1.42, 6.62, 0.62],
  [6.05, 1.42, 2.35, 0.75],
  [6.4, 2.7, 2.7, 0.3],
]
const { at: middle, wide, rise, rows: steps } = site.choir
const hall = [
  [0.75, 7.5, middle, 1.5],
  [0.75 - wide - 0.3, 5.5 + rise * steps, 0.2, 0.55],
  [0.75 + wide + 0.3, 5.5 + rise * steps, 0.2, 0.55],
  [0.75, 5.75, middle + 1.1, 0.3],
]
const lanterns = [
  [6.68, 1.3, -8.47, 0.7],
  [-5.58, 7.7, -5.87, 0.7],
  [4.98, 13.8, -6.22, 0.7],
  [-0.65, 18.6, -1.1, 0.35],
]
export function burn(inside: boolean) {
  ;[...(inside ? hall : lanterns), ...stove].forEach((l, i) => glow.value[lamps + i]!.fromArray(l))
}
burn(false)
