import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'
import { left, far, step, sand } from './rules'
import { grit, tile } from './grit'
import { reachX, reachZ, tallest, wide, long, type Plate } from './plate'

const columns = sand[0]![0]!.length,
  rows = sand[0]!.length
const f = (n: number) => n.toFixed(5)

// What sounds at the moment. All shaders of the belly share these, so that the
// wood, the piles and the grains always agree.
export function voices(plate: Plate) {
  return {
    swings: { value: plate.swing },
    piles: { value: plate.pile },
    vaulting: { value: plate.vaulting },
    grain: { value: noiseMap },
    grit: { value: grit() },
    // The note that was, the note that is, and the one being tried.
    notes: { value: new T.Vector3() },
    // How far the sand has moved over, how loud it is, the phase of the swing,
    // and how much of the tried note shows.
    pace: { value: new T.Vector4(1, 0, 0, 0) },
    // Where a line of the note that sounds meets one of the tried note.
    calm: { value: plate.calm },
    // Where somebody knocked on the wood, when, and how hard.
    knock: { value: new T.Vector4(0, 0, -100, 0) },
    clock: skyTime,
    // Towards the sun, in the frame of the violin.
    sunward: { value: new T.Vector3(0, 1, 0) },
  }
}
export type Voices = ReturnType<typeof voices>

export const figures = `
uniform highp sampler2DArray swings,piles;
uniform sampler2D vaulting,grain,grit,calm;
uniform vec3 notes,sunward;
uniform vec4 pace,knock;
uniform float clock;
// Smooth reading of the coarse table. Four filtered taps make a cubic spline.
float swingAt(vec2 p,float n){
  vec2 q=(p-vec2(${f(left)},${f(far)}))/${f(step)};
  vec2 i=floor(q),t=q-i;
  vec2 a=(1.-t)*(1.-t)*(1.-t)/6.,b=(4.-6.*t*t+3.*t*t*t)/6.,d=t*t*t/6.,c=1.-a-b-d;
  vec2 g=a+b,h=c+d,size=vec2(${columns}.,${rows}.);
  vec2 u=(i-.5+b/g)/size,v=(i+1.5+d/h)/size;
  float s=(textureLod(swings,vec3(u,n),0.).r*g.x+textureLod(swings,vec3(v.x,u.y,n),0.).r*h.x)*g.y
         +(textureLod(swings,vec3(u.x,v.y,n),0.).r*g.x+textureLod(swings,vec3(v,n),0.).r*h.x)*h.y;
  return (s*255.-128.)/127.;
}
vec2 tableAt(vec2 p){
  return ((p/vec2(${f(reachX)},${f(reachZ)})*.5+.5)*vec2(${wide - 1}.,${long - 1}.)+.5)/vec2(${wide}.,${long}.);
}
float pileAt(vec2 p,float n,float lod){return textureLod(piles,vec3(tableAt(p),n),lod).r*${f(tallest)};}
// Height of the bare wood, and how freely it swings.
vec2 floorAt(vec2 p){
  return textureLod(vaulting,((p/vec2(${f(reachX)},${f(reachZ)})*.5+.5)*vec2(144.,232.)+.5)/vec2(145.,233.),0.).rg;
}
float swingNow(vec2 p){
  float s=mix(swingAt(p,notes.x),swingAt(p,notes.y),smoothstep(0.,.18,pace.x));
  if(pace.w>.001)s=mix(s,swingAt(p,notes.z),pace.w*.6);
  return s;
}
// Sand leaves first where the wood swings most, and is laid down again late.
float leaving(vec2 p,float rough){
  float at=.02+.2*(1.-abs(swingAt(p,notes.y)))+.16*rough;
  return 1.-smoothstep(at,at+.24,pace.x);
}
float arriving(float rough){return smoothstep(.42+.24*rough,.74+.26*rough,pace.x);}
// How hard the tried note shakes the sand here. Where both notes keep still at
// the same place, nothing stirs.
float unrest(vec2 p){
  float quiet=textureLod(calm,(p-vec2(${f(left)},${f(far)}))/${f(step)}/vec2(${columns}.,${rows}.)+.5/vec2(${columns}.,${rows}.),0.).r;
  return max(smoothstep(.02,.3,abs(swingAt(p,notes.z))),.42)*(1.-quiet);
}
// What the tried note leaves of the ridges, and how high its own ones rise.
float leaves(vec2 p){return 1.-.96*pow(pace.w,1.6)*unrest(p);}
float raises(){return .85*pow(pace.w,1.75);}
float pileNow(vec2 p,float lod){
  float h;
  if(pace.x>=1.)h=pileAt(p,notes.y,lod);
  else{
    float rough=textureLod(grain,p*.23,0.).g;
    h=max(pileAt(p,notes.x,lod)*leaving(p,rough),pileAt(p,notes.y,lod)*arriving(rough));
  }
  if(pace.w>.001)h=max(h*leaves(p),pileAt(p,notes.z,lod)*raises());
  return h;
}
`
// Shifts whatever is fixed to the belly along with it.
export const heave = `
float lift=0.;
vec2 tip=vec2(0.);
if(pace.y>.0005){
  vec2 q=position.xz;
  const float e=.06;
  float hold=pace.y*sin(pace.z);
  float s=swingNow(q);
  lift=s*hold;
  tip=vec2(swingNow(q+vec2(e,0.))-s,swingNow(q+vec2(0.,e))-s)/e*hold;
}
`

export function bellyWood(voice: Voices) {
  const m = new T.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.5,
    clearcoat: 1,
    clearcoatRoughness: 0.2,
    // The wood itself is dull. What shines is the varnish on it.
    specularIntensity: 0.4,
    envMapIntensity: 1.25,
  })
  m.name = 'Spruce'
  m.customProgramCacheKey = () => 'violin-belly'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, voice)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 at,bare,abroad;\n' + figures)
      .replace(
        '#include <beginnormal_vertex>',
        `${heave}
        float slack=floorAt(position.xz).g;
        lift*=slack;tip*=slack;
        vec3 objectNormal=normalize(normal-vec3(tip.x,0.,tip.y)*normal.y);
        bare=objectNormal;`,
      )
      .replace(
        '#include <begin_vertex>',
        `at=position;
        float heap=normal.y>.6&&color.g>.97?pileNow(position.xz,0.):0.;
        vec3 transformed=position+vec3(0.,lift+heap*.96,0.);
        abroad=(modelMatrix*vec4(transformed,1.)).xyz;`,
      )
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 at,bare,abroad;uniform mat3 normalMatrix;
        ${figures}
        // The change of a figure is the same for a whole neighbourhood of points.
        vec3 share;
        float heapAt(vec2 p,float lod){
          float h=pileAt(p,notes.y,lod)*share.y;
          if(pace.x<1.)h=max(h,pileAt(p,notes.x,lod)*share.x);
          return pace.w>.001?max(h,pileAt(p,notes.z,lod)*share.z):h;
        }
        float cover,sunlit;vec3 wood;`,
      )
      // The vertex paint says how worn it is. It is not a colour.
      .replace('#include <color_fragment>', spruce)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.5,.97,cover);')
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          vec3 n=normalize(bare);
          n.xz-=slope*(1.-.35*cover)+relief;
          normal=normalize(normalMatrix*normalize(n))*(gl_FrontFacing?1.:1.);
        }`,
      )
      .replace(
        '#include <clearcoat_normal_fragment_begin>',
        `#ifdef USE_CLEARCOAT
          // Old varnish is never quite flat.
          vec3 skin=normalize(bare);
          skin.xz+=(textureLod(grain,at.xz*.37,0.).rg-.5)*.03+(texture2D(grain,at.xz*1.9).rg-.5)*.022+crackle;
          vec3 clearcoatNormal=normalize(normalMatrix*normalize(skin));
        #endif`,
      )
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
        material.clearcoat*=(1.-cover)*mix(.35,1.,varnish);
        material.clearcoatRoughness=mix(.38,material.clearcoatRoughness,varnish);`,
      )
      // The sun in the varnish is bright, but it must not burn a hole in the picture.
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        clearcoatSpecularDirect/=1.+.55*max(clearcoatSpecularDirect.r,clearcoatSpecularDirect.g);
        reflectedLight.directSpecular/=1.+.8*reflectedLight.directSpecular.r;`,
      )
      .replace('#include <lights_fragment_begin>', () =>
        T.ShaderChunk.lights_fragment_begin.replace(
          'getDirectionalLightInfo( directionalLight, directLight );',
          `getDirectionalLightInfo( directionalLight, directLight );
          #if UNROLLED_LOOP_INDEX == 0
            directLight.color*=sunlit;
          #endif`,
        ),
      )
  }
  return m
}

// The sun is so low that the belly would shade itself in stripes. It throws its
// shadow from a little below its surface instead.
export function bellyShade() {
  const m = new T.MeshDepthMaterial({ side: T.DoubleSide })
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.y-=.16;',
    )
  }
  return m
}

const spruce = `
vec2 p=at.xz;
vec2 slope=vec2(0.),relief=vec2(0.),crackle=vec2(0.);
float varnish=vColor.r;
float depth=vColor.g;
float rim=vColor.b*2.5;
vec4 broad=texture2D(grain,p*.047+.31);
vec4 mid=texture2D(grain,p*.27);
vec4 fine=texture2D(grain,p*vec2(2.3,.21));
// Split and joined down the middle, so the narrowest rings meet there.
float x=abs(p.x);
float bend=.085*(texture2D(grain,vec2(.011*p.x+.4,p.y*.013)).r-.5)+.012*(texture2D(grain,vec2(.03*p.x,p.y*.061)).g-.5);
float ring=(x+bend)*(13.4-.55*x)+1.4*texture2D(grain,vec2(x*.043,.2)).r;
float line=fract(ring);
float width=fwidth(ring);
float year=texture2D(grain,vec2(floor(ring)*.137,.71)).b;
// Pale spring wood darkens slowly and ends in a hard thin winter line.
float dark=pow(line,4.5)*(1.-smoothstep(.93,1.,line))*(.42+.6*year)*(.7+.6*fine.g);
dark=mix(dark,.2,smoothstep(.25,.8,width));
// Silk: short bright flecks across the grain that come and go with the view.
vec3 eye=normalize(cameraPosition-abroad);
float silk=smoothstep(.56,.86,texture2D(grain,p*vec2(.31,2.6)+.17).g)*(1.-smoothstep(.25,.9,width));
silk*=.35+.65*pow(clamp(dot(eye,normalize(vec3(.3,.8,.5))),0.,1.),3.);
vec3 bareWood=mix(vec3(.60,.365,.155),vec3(.34,.155,.055),dark);
bareWood*=.8+.17*mid.r+.24*fine.g;
bareWood+=vec3(.075,.05,.02)*silk;
// The varnish has gone where hands and a chin have been, but never quite, and
// it has broken away from there in small flakes.
float gone=1.-varnish;
gone=smoothstep(.12,.95,gone+(.4*(mid.a-.5)+.55*(fine.r-.5))*smoothstep(0.,.3,gone));
varnish=1.-.6*gone;
bareWood*=1.-.42*gone;
// Varnish is a filter. The flatter one looks through it, the deeper the red.
float thick=varnish*(1.16+1.25*(broad.r-.5)+.4*(mid.a-.5)+.75*exp(-pow((rim-.7)/.62,2.))+.25*smoothstep(3.,.4,rim));
thick*=1.+.55*pow(1.-clamp(eye.y,0.,1.),2.);
vec3 filterColour=vec3(.70,.345,.115);
wood=bareWood*pow(filterColour,vec3(thick*.92));
// It lies thickest along the edge of a worn place.
wood*=mix(vec3(1.),vec3(1.22,1.02,.8),gone);
float scratch=smoothstep(.70,.79,texture2D(grain,p*vec2(1.7,.09)+.63).g)*(1.-smoothstep(.2,.8,width));
wood=mix(wood,bareWood*vec3(.9,.62,.4),scratch*.2*varnish);
// A powder of rosin where the bow used to pass.
float rosin=exp(-pow(p.x/1.5,2.)-pow((p.y+3.4)/2.3,2.))*smoothstep(.3,.75,mid.g*.6+.4*fine.r);
wood=mix(wood,vec3(.46,.32,.19),.13*rosin);
float crack=1.-smoothstep(.0,.03,abs(texture2D(grain,p*.83+.05*mid.rg).a-.5));
wood*=1.-.07*crack*varnish;
crackle=(vec2(crack)-.5)*.012*varnish;
wood*=depth*depth;

float heap=0.;
cover=0.;sunlit=1.;
if(depth>.96){
  float rough=textureLod(grain,p*.23,0.).g;
  share=pace.x>=1.?vec3(0.,1.,0.):vec3(leaving(p,rough),arriving(rough),0.);
  if(pace.w>.001)share=vec3(share.xy*leaves(p),raises());
  float around=heapAt(p,3.2);
  if(around>.0002){
    heap=heapAt(p,0.);
    vec2 cell=p/${f(tile)};
    vec4 near4=texture2D(grit,cell);
    vec4 more=texture2D(grit,mat2(.74,-.67,.67,.74)*cell*.83+.37);
    // Two layers of the same tile, one turned, so that it never repeats.
    float swap=step(.5,texture2D(grain,p*.31).r+.35*(more.a-near4.a));
    vec4 stone=mix(near4,more,swap);
    float edge=heap+.02*(stone.a-.85);
    cover=smoothstep(.0075,.0125,edge);
    const float e=.05;
    slope=vec2(heapAt(p+vec2(e,0.),0.)-heapAt(p-vec2(e,0.),0.),heapAt(p+vec2(0.,e),0.)-heapAt(p-vec2(0.,e),0.))/(2.*e);
    relief=-(stone.rg*2.-1.)*.62*cover;
    // Shade that the piles throw on themselves and on the varnish beside them.
    vec2 toSun=normalize(sunward.xz);
    float rise=sunward.y/length(sunward.xz);
    float block=0.;
    for(int i=1;i<=8;i++){
      float d=.055*float(i)+.005*float(i*i);
      block=max(block,(heapAt(p+toSun*d,0.)-heap-d*rise)/(.008+.025*d));
    }
    sunlit=1.-.96*smoothstep(0.,1.,block);
    wood*=1.-.5*clamp(around*7.-heap*3.,0.,1.);
    vec3 dust=mix(vec3(.40,.25,.115),vec3(.66,.47,.255),stone.b);
    dust=mix(dust,vec3(.20,.105,.06),step(.93,stone.b)*.8);
    dust=mix(dust,vec3(.60,.33,.21),step(stone.b,.08)*.7);
    dust*=(.62+.5*stone.a)*(.84+.22*smoothstep(0.,.13,heap));
    wood=mix(wood,dust,cover);
  }
}
diffuseColor.rgb=wood;
`
