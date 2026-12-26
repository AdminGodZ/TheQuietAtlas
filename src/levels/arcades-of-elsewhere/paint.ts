import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'
import { climate, climateCode, paint, palette } from './worlds'
import { elsewhereCode, type Elsewhere } from './elsewhere'
import { shadeCode, type Shades } from './shade'
import { brushwork } from './brush'

// One painter's hand for the whole island. A surface knows its paint, how open
// it lies to the sky and how much sunlit ground it faces. The rest is decided
// here, for the world the pixel turns out to be in.
export type Kind =
  | 'Stone'
  | 'Floor'
  | 'Rock'
  | 'Brick'
  | 'Tile'
  | 'Rib'
  | 'Fill'
  | 'Fine'
  | 'Leaf'
  | 'Marble'
  | 'Plume'
  | 'Water'
  | 'Course'
  | 'Glow'
  | 'Feather'
  | 'Plumage'

const common = `
precision highp int;
uniform sampler2D tins,strokes,cloud;
uniform float time;
uniform vec4 lamps[6];
uniform vec4 gems[3];
uniform vec3 gemCol[3];
uniform int gemIn[3];
float rough(vec2 p){return textureLod(cloud,p*.31,1.).r*2.-1.;}
${climateCode}
${elsewhereCode}
${shadeCode}
`
// A part that moves brings its own way to place a point: some code that
// changes p and n, whatever that code needs, and the numbers behind it.
export interface Pose {
  head: string
  body: string
  uniforms: Record<string, T.IUniform>
}
const plain: Pose = { head: '', body: '', uniforms: {} }
const vertex = (pose: Pose) => `
in vec4 color;
in vec2 uv1;
out vec3 vSite,vNormal;
out vec4 vTone,vBack;
uniform float time;
${pose.head}
void main(){
  vec4 p=vec4(position,1.);
  vec3 n=normal;
  float dim=1.;
  {${pose.body}}
  #ifdef SWAY
    vec3 at0=(modelMatrix*p).xyz;
    float gust=sin(time*1.1+at0.x*.9+at0.z*.6)+.5*sin(time*2.3+at0.y*2.+at0.x);
    p.xyz+=vec3(.012,.004,.009)*gust*SWAY;
  #endif
  #ifdef USE_INSTANCING
    p=instanceMatrix*p;
    n=mat3(instanceMatrix)*n;
  #endif
  vec4 s=modelMatrix*p;
  vSite=s.xyz;
  vNormal=normalize(mat3(modelMatrix)*n);
  vTone=vec4(color.r*dim,color.gba);
  vBack=vec4(uv,uv1);
  gl_Position=projectionMatrix*viewMatrix*s;
}`

const surface = `
in vec3 vSite,vNormal;
in vec4 vTone,vBack;
out vec4 result;
uniform float shut[60],ready[12];
uniform int worlds;
struct Skin{vec3 n;int tin;float value,near,sky;vec4 back;vec4 s1,s2,hand;float dab;};
Skin skin;
vec3 eyeRay;
float ruled(float x,float w){float d=abs(fract(x+.5)-.5);float f=fwidth(x);return (1.-smoothstep(w,w+f*1.2,d))*(1.-smoothstep(.12,.5,f));}
// The light that reaches the shade: sky from above, ground from below.
vec3 shadeLight(int w,vec3 n){
  float back=w==0?skin.back.x:w==1?skin.back.y:w==3?skin.back.z:w==4?skin.back.w:.3*(1.-skin.sky);
  vec3 sky=skyCol[w]*(.62+.38*n.y)*mix(.2,1.,skin.sky);
  return sky+glowCol[w]*back*1.35;
}
vec3 shine(int w,vec3 p,vec3 n,vec3 c,float gloss,float lit){
  vec3 r=reflect(eyeRay,n);
  float rim=pow(1.-max(0.,-dot(eyeRay,n)),4.);
  vec3 sky=heaven(w,normalize(r+vec3(0.,.12,0.)))*mix(.3,1.,skin.sky);
  // Polished metal also finds the pale walls around it, not only the sky.
  if(gloss>.9)sky=mix(sky,vec3(dot(sky,vec3(.3,.6,.1)))*vec3(1.12,1.,.86),.7);
  sky=mix(sky,glowCol[w]*.35,smoothstep(.1,-.5,r.y));
  float spot=pow(max(0.,dot(r,sunAt[w])),mix(10.,120.,gloss));
  vec3 glint=sunCol[w]*spot*lit*gloss;
  if(gloss>.9)return c*(sky*1.5+.16*sunCol[w])+c*glint*1.6+glint*.25;
  return sky*gloss*(.1+.9*rim)+glint*.5;
}
vec3 coat(int w,vec3 p){
  vec4 tin=texelFetch(tins,ivec2(skin.tin,w),0);
  vec3 c=tin.rgb,n=skin.n;
  float gloss=tin.a,wet=0.;
  float up=n.y;
  float tone=1.;
  #if defined(STONE)||defined(FLOOR)||defined(ROCK)||defined(BRICK)||defined(COURSE)||defined(TILE)||defined(FILL)||defined(MARBLE)
    // Thin and thick paint, and the warm ground that shows where it ran dry.
    tone*=1.+.17*(skin.s1.r-.5)+.13*(skin.s2.g-.5)+.05*(skin.s1.b-.5);
    c=mix(c,c*c*vec3(1.16,.92,.74)+c*.1,.34*skin.s2.a);
    c+=c*vec3(.05,.0,-.05)*(skin.s2.r-.5)*2.;
  #endif
  #ifdef FEATHER
    tone*=mix(.64,1.14,skin.value);
  #else
    tone*=mix(.8,1.16,skin.value);
  #endif
  #ifdef PLUMAGE
    // Every barb of the closed vane around an eye.
    tone*=1.-.3*ruled(vBack.x,.13);
  #endif
  #ifdef FLOOR
    if(up>.8){
      // Large flags, worn along their joints.
      vec2 q=vec2(p.x+.07*rough(p.zx*.5),p.z+.05*rough(p.xz*.5));
      float row=floor(q.y/.735);
      vec2 cell=vec2(q.x/1.18+.5*mod(row,2.)+.13*sin(row*2.4),q.y/.735);
      vec2 id=vec2(floor(cell.x),row);
      float hash=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5);
      float line=max(ruled(cell.x,.006),ruled(cell.y,.009));
      float some=skin.tin==FLOORTIN?1.:0.;
      tone*=1.+some*(.1*(hash-.5)-.26*line);
    }
  #endif
  #if defined(BRICK)||defined(COURSE)
    if(abs(up)<.5&&(skin.tin==BRICKTIN)){
      vec2 d=p.xz-hub.xz;
      #ifdef BRICK
      vec2 q=vec2(atan(d.x,d.y)*5.8,p.y/.098);
      #else
      vec2 q=vec2((abs(n.x)>.7?p.z:p.x)*3.7,p.y/.098);
      #endif
      float row=floor(q.y);
      vec2 cell=vec2(q.x+.5*mod(row,2.),q.y);
      float hash=fract(sin(dot(vec2(floor(cell.x),row),vec2(12.98,78.23)))*43758.5);
      float line=max(ruled(cell.x,.03),ruled(cell.y,.07));
      float close=1.-smoothstep(.1,.5,fwidth(cell.y));
      tone*=1.+.3*(hash-.5)*mix(.35,1.,close);
      c=mix(c,texelFetch(tins,ivec2(MORTARTIN,w),0).rgb*.62,line*.6);
    }
  #endif
  #ifdef ROCK
    // Weed and salt where the sea reaches.
    float damp=smoothstep(.34,.02,p.y+.12*rough(p.xz*1.3));
    c=mix(c,c*vec3(.34,.44,.36),damp*.8);
  #endif
  c*=tone;
  float near=skin.near;
  #ifndef FEATHER
  // Whatever stands here keeps some of the sky from the ground beneath it.
  if(moving.w>0.&&w==int(here)){
    vec3 d=(p-moving.xyz)*vec3(1.,.8,1.);
    near*=1.-.5*exp(-dot(d,d)*4.5)*smoothstep(.1,.8,up);
  }
  #endif
  float mirror=0.;
  #ifdef WATER
    if(w==3){
      // Frozen where it fell.
      float vein=textureLod(cloud,vec2(p.x+p.z,p.y*.3)*.9,0.).r;
      c=mix(c,vec3(.93,.98,1.),smoothstep(.45,.7,vein)*.7);
      gloss=.5;
    }else if(up>.7){
      n=normalize(n+vec3(rough(p.xz*4.+time*.7),0.,rough(p.zx*4.3-time*.6))*.1);
      mirror=.55;
      c*=.55+.5*smoothstep(-.2,.7,rough(p.xz*3.+time*.4));
    }else{
      float run=textureLod(cloud,vec2(atan(n.x,n.z)*.55,p.y*.42+time*.55),0.).r;
      c=mix(c*.75,vec3(1.)*(w==4?.75:.95),smoothstep(.42,.66,run));
      gloss=.45;
    }
  #endif
  if(w==2){
    // Rain. Every stone is a shade darker, and the squares stand under water.
    wet=mix(.35,1.,smoothstep(.2,.7,skin.sky));
    #if defined(FEATHER)||defined(PLUMAGE)
    wet=.2;
    #endif
    c*=mix(1.,.72,wet);
    #ifdef FLOOR
      if(up>.8){
        float pool=textureLod(cloud,p.xz*.083+.21,1.5).r;
        mirror=smoothstep(.5,.56,pool+.05*(skin.s2.g-.5))*smoothstep(.4,.7,skin.sky);
        vec2 g=p.xz*3.1;
        vec2 id=floor(g);
        float h=fract(sin(dot(id,vec2(41.3,289.1)))*43758.5);
        float t=fract(time*1.3+h*7.);
        vec2 q=fract(g)-.5-.28*vec2(cos(h*40.),sin(h*40.));
        float ring=length(q)-t*.42;
        float drop=exp(-ring*ring*900.)*(1.-t)*smoothstep(.02,.1,t);
        n=normalize(n+vec3(q.x,0.,q.y)*drop*5.*mix(.25,1.,mirror)+vec3(rough(p.xz*1.7+time*.05),0.,rough(p.zx*1.9-time*.05))*.02);
        c*=mix(1.,.42,mirror);
      }
    #endif
    gloss=max(gloss,mix(.24*wet,.86,mirror));
  }
  float snow=0.;
  #if !defined(FINE)&&!defined(FEATHER)&&!defined(PLUMAGE)
  if(w==3){
    // Snow settles on whatever faces the sky, deeper in the corners.
    snow=smoothstep(.42,.72,up+.22*rough(p.xz*.9+p.y)+.1*(skin.s2.g-.5))*smoothstep(.16,.42,skin.sky+.1*rough(p.zx*.6));
    vec3 white=vec3(.9,.95,1.)*(1.+.1*(skin.s2.g-.5));
    c=mix(c,white,snow);
    near=mix(near,sqrt(near),snow);
  }
  #endif
  // Sun. The edge of a shadow follows the strokes a little, as if by hand.
  float facing=dot(n,sunAt[w]);
  vec3 off=(skin.hand.rgb-.5)*.045;
  float lit=facing>0.?tile(w,p+skin.n*mix(.07,.03,facing)+off,1.7):0.;
  #ifndef NOMOVE
  if(lit>0.&&moving.w>0.&&w==int(here)&&distance(p,moving.xyz)<moving.w*9.)lit*=tile(5,p+skin.n*.012+off*.3,1.6);
  #endif
  float body=max(0.,facing);
  body=mix(body,smoothstep(0.,.75,body),.4)*(1.+.12*(skin.dab-.5));
  vec3 light=sunCol[w]*body*lit+shadeLight(w,n);
  #ifdef THIN
    // Leaves and feathers let light through.
    light+=sunCol[w]*THIN*max(0.,-facing)*tile(w,p-skin.n*.05,1.7);
  #endif
  if(w==4){
    for(int i=0;i<6;i++){
      vec3 d=lamps[i].xyz-p;
      float r2=dot(d,d);
      light+=vec3(1.6,.86,.3)*lamps[i].w*max(0.,.25+.75*dot(n,d)*inversesqrt(r2))/(.35+r2*1.4);
    }
  }
  for(int i=0;i<3;i++)if(gemIn[i]==w){
    vec3 d=gems[i].xyz-p;
    float r2=dot(d,d);
    light+=gemCol[i]*gems[i].w*max(0.,.3+.7*dot(n,d)*inversesqrt(r2))/(.22+r2*1.3);
  }
  light*=mix(.34,1.,near);
  vec3 col=gloss>.9?c*light*.3:c*light;
  if(gloss>.02){
    vec3 m=shine(w,p,n,c,gloss,lit)*near;
    col=gloss>.9?col+m:mix(col,col*.3+m,mirror)+(1.-mirror)*m*.8;
  }
  if(skin.tin==PANETIN&&w==4)col=tin.rgb*(1.5+.35*rough(p.xy*2.+p.zy));
  if(skin.tin==DIALTIN&&w==4)col=tin.rgb*.95;
  #ifdef GLOW
    // Something that shines by itself still keeps its modelling.
    float front=smoothstep(0.,.8,-dot(eyeRay,n));
    col=tin.rgb*mix(vec3(.75,.42,.3),vec3(1.),front)*GLOW*mix(.38,1.3,skin.value)+col*.3;
  #endif
  #ifdef RIB
    int id=int(vTone.a*16.);
    if(w==int(here)&&ready[id]>0.)col+=vec3(1.5,.86,.22)*ready[id]*(.2+.05*sin(time*1.7+float(id)))*(.5+pow(1.-max(0.,-dot(eyeRay,n)),2.));
  #endif
  // The air between here and the horizon.
  float away=smoothstep(15.,70.,length(p.xz));
  return mix(col,horizon[w],away*.85);
}
void main(){
  #ifdef FILL
    // Bricks stand right on the border. They belong to the side they face.
    Place at=where(vSite+normalize(cameraPosition-vSite)*.4);
  #else
    Place at=where(vSite);
  #endif
  int w=at.w;
  if(((worlds>>w)&1)==0){
    if(at.f<.5||((worlds>>at.o)&1)==0)discard;
    w=at.o;
    at.f=0.;
  }else if(at.f>0.&&((worlds>>at.o)&1)==0){
    if(at.f>=.5)discard;
    at.f=0.;
  }
  skin.n=normalize(vNormal)*(gl_FrontFacing?1.:-1.);
  #ifdef CLOSED
    skin.n=normalize(vNormal);
  #endif
  skin.tin=int(vTone.b*64.);
  skin.value=vTone.a;
  // At the rim of a triangle these can reach a little below nothing.
  skin.near=clamp(vTone.r,0.,1.);
  skin.sky=clamp(vTone.g,0.,1.);
  #if defined(FEATHER)||defined(PLUMAGE)
  // These numbers name the joints of the bird. The ground lights it from below.
  skin.back=vec4(.16+.3*smoothstep(.35,-.7,skin.n.y));
  #else
  skin.back=max(vBack,0.);
  #endif
  #ifdef FILL
    int gateId=int(vTone.a*16.);
    if(shut[gateId*5+w]<.5)discard;
    skin.value=.5+.45*rough(floor(vSite.xy*vec2(4.,7.5)+vSite.z*4.)*.37);
  #endif
  #ifdef RIB
    skin.value=.5;
  #endif
  vec3 a=abs(skin.n);
  vec2 q=a.y>.62?vSite.xz:a.x>a.z?vSite.zy:vSite.xy;
  skin.s1=texture(strokes,q*.19);
  skin.s2=texture(strokes,q.yx*.43+.31);
  skin.hand=textureLod(strokes,q*.23+.17,3.5);
  skin.dab=skin.s1.b;
  eyeRay=normalize(vSite-cameraPosition);
  vec3 c=coat(w,vSite);
  if(at.f>0.)c=mix(c,coat(at.o,vSite),at.f);
  result=vec4(c,1.);
}`

export function painter(places: Elsewhere, shades: Shades) {
  const tins = palette(),
    strokes = brushwork()
  const shared = {
    tins: { value: tins },
    strokes: { value: strokes },
    cloud: { value: noiseMap },
    time: skyTime,
    // Six lamps that only burn at night: where they are and how bright.
    lamps: { value: Array.from({ length: 6 }, () => new T.Vector4(0, -50, 0, 0)) },
    // Sun, moon and star: where each one is, in which world, and its colour.
    gems: { value: Array.from({ length: 3 }, () => new T.Vector4(0, -50, 0, 0)) },
    gemIn: { value: [-1, -1, -1] },
    gemCol: {
      value: [new T.Vector3(1.9, 1.05, 0.28), new T.Vector3(1.0, 1.25, 1.4), new T.Vector3(0.35, 0.75, 1.9)],
    },
    ...climate,
    ...places.uniforms,
    ...shades.uniforms,
  }
  const tin = Object.fromEntries(
    ['floor', 'brick', 'mortar', 'pane', 'dial'].map((name) => [name.toUpperCase() + 'TIN', paint(name)]),
  )
  function material(
    kind: Kind,
    worlds = 31,
    extra: Record<string, string | number> = {},
    pose: Pose = plain,
  ) {
    return new T.ShaderMaterial({
      name: kind,
      glslVersion: T.GLSL3,
      uniforms: { ...shared, ...pose.uniforms, worlds: { value: worlds } },
      defines: { [kind.toUpperCase()]: 1, ...tin, ...extra },
      vertexShader: vertex(pose),
      fragmentShader: common + surface,
      side: T.DoubleSide,
    })
  }
  return {
    shared,
    material,
    // The rest of the island shares the worlds and the windows.
    common,
    dispose() {
      tins.dispose()
      strokes.dispose()
    },
  }
}
export type Painter = ReturnType<typeof painter>
