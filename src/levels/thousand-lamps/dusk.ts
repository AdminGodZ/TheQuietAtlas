import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'
import { lamps } from './rules.ts'

// What the whole mountain shares: where lamps burn, how late it is, and the
// clouds, whose top is a function so that rock can sink into it softly.
// Fires that burn all evening: the altar, the statue, the stove and the court.
const rooms = 6
export const glow = { value: Array.from({ length: lamps + rooms }, () => new T.Vector4()) }
export const late = { value: 0 }
export const rose = { value: 1 }
export const west = new T.Vector3(-0.66, 0.2, 0.72).normalize()

const tint = (n: number) => ({ value: new T.Color(n) })
export const tones = {
  crest: tint(0xd9d3f0),
  hollow: tint(0x5b66ac),
  blush: tint(0xffa99a),
  haze: tint(0x9a9cd0),
}
export const shared = () => ({
  grain: { value: noiseMap },
  clock: skyTime,
  lampAt: glow,
  late,
  rose,
  ...tones,
})
export const clouds = `
uniform sampler2D grain;
uniform float clock,late,rose;
uniform vec3 crest,hollow,blush,haze;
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
  vec3 c=mix(hollow,crest,clamp(t*.7+.5*lit-.1,0.,1.));
  c+=blush*lit*(.06+.3*t)*rose;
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
// The nearest of some scattered points: how its block leans, and how far its edge is.
vec4 facet(vec3 p){
  vec3 i=floor(p-.5),own=vec3(0.);
  float a=9.,b=9.;
  for(int k=0;k<8;k++){
    vec3 c=i+vec3(k&1,(k>>1)&1,k>>2);
    vec3 r=fract(c*vec3(.1031,.103,.0973));
    r+=dot(r,r.yxz+33.33);
    r=fract((r.xxy+r.yxx)*r.zyx);
    vec3 d=c+.15+.7*r-p;
    float q=dot(d,d);
    if(q<a){b=a;a=q;own=r;}else b=min(b,q);
  }
  return vec4(fract(own*17.31)-.5,sqrt(b)-sqrt(a));
}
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
    vec4 broad=around(site*vec3(1.,.42,1.),face,.055);
    vec4 fine=around(site*vec3(1.,.5,1.),face,.2);
    float away=length(vViewPosition);
    float near=smoothstep(30.,9.,away);
    vec4 w1=wave3(site*vec3(1.7,.95,1.7)),w2=wave3(site.yzx*4.3),w3=wave3(site.zyx*vec3(8.,2.4,8.)+2.*w1.w);
    vec4 w4=near>0.?wave3(site.zxy*21.+w2.w):vec4(0.,0.,0.,.5);
    float close=smoothstep(15.,6.,away);
    vec4 grit=around(site*vec3(1.,.8,1.),face,1.7);
    // Rock breaks along planes. Each block and each chip leans its own way.
    vec3 bend=site+vec3(w1.w,.5*w2.w,w1.w-w2.w)*.55+.16*vec3(w2.w,w3.w,1.-w2.w)+.05*w4.w;
    vec4 slab=facet(bend*vec3(.82,.36,.82)),chip=facet(bend*vec3(2.3,1.15,2.3)+3.);
    float ridge=1.-abs(2.*w3.w-1.);
    vec3 slope=.5*slab.xyz+.42*chip.xyz+.13*w1.xyz+.1*w2.zxy+.13*w3.zyx+.11*near*w4.yzx;
    float open=smoothstep(.04,.0,slab.w)*smoothstep(.56,.7,broad.r)*smoothstep(34.,14.,away);
    // Beds lie almost level, each of its own colour. The soft ones have worn
    // back, so every bed ends in a ledge that sees the sky, with shade below it.
    float bed=dot(site,vec3(.13,1.22,-.08))+.7*broad.r+.2*w1.w+.08*w2.w+.12*slab.x;
    float lay=floor(bed),up=bed-lay,kind=mix(chance2(vec2(lay,3.7)),chance2(vec2(lay+1.,3.7)),smoothstep(.55,1.,up)),steep=smoothstep(.8,.35,abs(face.y));
    float firm=steep*smoothstep(.3,.55,w1.w)*(.35+.65*chance2(vec2(lay,9.1)));
    slope.y+=firm*(.6*smoothstep(.42,.0,up)-.8*smoothstep(.6,1.,up));
    diffuseColor.rgb*=(.7+.42*fine.r+.12*chip.y+.24*(ridge-.5)+.36*near*(w4.w-.5)+.9*close*(grit.r-.47))*(1.-.4*open);
    diffuseColor.rgb*=mix(vec3(.72,.7,.82),mix(vec3(1.34,1.12,.9),vec3(1.16,1.12,1.14),smoothstep(.65,.8,kind)),smoothstep(.2,.6,kind));
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.3,1.02,.78),smoothstep(.5,.66,broad.g)*.8);
    diffuseColor.rgb*=1.-.42*firm*smoothstep(.5,.0,up);
    float high=smoothstep(15.5,20.5,site.y);
    float bare=mix(.5,.28,high);
    float snow=smoothstep(bare,bare+.1,face.y+.18*(w1.w-.5)+.2*chip.x+.12*(w2.w-.5)+.1*(w3.w-.5)+.05*(w4.w-.5)+high*.3*(broad.g-.42));
    snow*=smoothstep(.2,1.6,site.y);
    vec3 white=mix(vec3(.72,.8,1.),vec3(.98,.98,1.),smoothstep(.3,.7,w1.w));
    diffuseColor.rgb=mix(diffuseColor.rgb,white,snow);
    roughnessFactor=mix(.95-.2*w4.w,.7,snow);
    vec3 drift=.05*w1.xyz+.012*near*w4.zxy;
    CARVE(mix(slope,drift,snow));
    EMBOSS(.02*close*(1.-snow)*(grit.r+.5*grit.g),.7);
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
    totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(.4,.36,.33),vec3(.3,.29,.3),late)*(.45+.55*max(0.,face.y))*smoothstep(-.9,.5,face.z);`,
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
    totalEmissiveRadiance+=diffuseColor.rgb*.05;`,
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
          // The last sun only reaches the highest snow.
          float ray=smoothstep(16.2,20.4,site.y+1.2*(texture2D(grain,site.xz*.05).r-.5));
          outgoingLight+=${metal.has(key) ? '.3*' : ''}rose*ray*diffuseColor.rgb*vec3(1.5,.5,.36)*(.16+1.25*max(0.,dot(turned,vec3(-.66,.2,.72))));
          float top=cloudTop(site.xz);
          float sunk=smoothstep(top+1.25,top-.35,site.y+.5*(texture2D(grain,vec2(site.x+site.z,site.y)*.09+clock*.004).r-.5));
          outgoingLight=mix(outgoingLight,cloudTint(top,.25),sunk);
          #include <opaque_fragment>`,
        )
  }
}

const steady: [number, number, number, number][] = [
  [-0.1, 6.25, 0.12, 0.62],
  [1.6, 6.25, 0.12, 0.62],
  [0.75, 6.9, -0.1, 0.42],
  [0.75, 6.1, 1.9, 0.26],
  [6.05, 1.42, 2.35, 0.75],
  [6.4, 2.7, 2.7, 0.3],
]
steady.forEach((l, i) => glow.value[lamps + i]!.set(...l))
