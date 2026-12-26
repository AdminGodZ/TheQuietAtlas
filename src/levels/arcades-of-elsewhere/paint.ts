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
// The worlds each light shines in, as bits.
uniform int gemIn[3];
// Where the peacock stands on both stages, and the squares around it.
uniform vec4 stand,room[2];
uniform int stride,walker;
// The arcade where something has just knocked on the stone, and how hard.
uniform vec2 clash;
// The bell of the station has struck, and the fountain is let go.
uniform float struck,spurt;
uniform float flash;
float rough(vec2 p){return textureLod(cloud,p*.31,1.).r*2.-1.;}
${climateCode}
${elsewhereCode}
// The front of the tide: a crest of light, and a thin dark line before it.
vec3 surf(vec3 c,Place at,vec3 p){
  if((tide.w<0.&&parted<=0.)||at.e<-9.)return c;
  float wide=.07+.022*max(tide.z,parted);
  float crest=at.e>0.?exp(-at.e/wide*.9):0.;
  float ahead=at.e<0.?exp(at.e/wide*1.6):0.;
  int w=tide.w<0.?0:int(tide.w);
  vec3 glow=mix(sunCol[w]*.5,horizon[w],.5)+vec3(.5,.34,.1);
  // The cuts between the slices stay, thin and golden.
  if(at.s==-2)c=mix(c,vec3(1.7,1.12,.42),.8*smoothstep(1.5,.4,cut/(.018+.0022*distance(p,cameraPosition))));
  return mix(c*(1.-.6*ahead),glow*1.25,crest*.85);
}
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
uniform float time,gale;
${pose.head}
void main(){
  vec4 p=vec4(position,1.);
  vec3 n=normal;
  float dim=1.;
  {${pose.body}}
  #ifdef SWAY
    vec3 at0=(modelMatrix*p).xyz;
    float gust=sin(time*1.1+at0.x*.9+at0.z*.6)+.5*sin(time*2.3+at0.y*2.+at0.x);
    p.xyz+=vec3(.012,.004,.009)*gust*SWAY*(1.+2.5*gale);
  #endif
  #ifdef FLAG
    float loose=clamp((color.a-.3)/.5,0.,1.);
    float flap=sin(time*(5.+.5*floor(p.x))-loose*5.2)+.4*sin(time*9.7-loose*9.);
    p.xyz+=n*loose*(.055+.09*gale)*flap+vec3(0.,.03*loose*flap,0.);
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
uniform vec4 shut[6],ready[3];
uniform int worlds;
struct Skin{int stage;vec3 n;int tin;float value,near,sky;vec4 back;vec4 s1,s2,hand;float dab;};
Skin skin;
vec3 eyeRay;
float ruled(float x,float w){float d=abs(fract(x+.5)-.5);float f=fwidth(x);return (1.-smoothstep(w,w+f*1.2,d))*(1.-smoothstep(.12,.5,f));}
// One tall arch of light falls on the peacock, wherever it goes. Its square
// lies in shade around it, so white always stands against dark.
float staged(int w,vec3 p,float lit){
  vec4 r=room[skin.stage];
  vec2 wide=max(r.xz-p.xz,p.xz-r.yw);
  float inside=smoothstep(.09,.03,max(wide.x,wide.y)+.05*(skin.hand.r-.5))*smoothstep(-.5,-.3,p.y-stand.y)*smoothstep(3.9,3.4,p.y-stand.y);
  lit*=mix(1.,hush[w],inside*stand.w);
  vec3 s=sunAt[w];
  float flat0=length(s.xz);
  vec2 h=s.xz/flat0;
  vec3 d=p-stand.xyz;
  // Follow the light back to an upright plane a little in front of the bird.
  float t=(dot(d.xz,h)-1.7)/flat0;
  vec3 q=d-s*t;
  float side=abs(q.x*h.y-q.z*h.x);
  float up=q.y;
  const float half0=1.12,spring=2.1;
  float edge=half0-(up<spring?side:length(vec2(side,up-spring)));
  edge=min(edge,up+.02)+.05*(skin.hand.g-.5);
  return max(lit,beam[w]*1.15*stand.w*smoothstep(-.02,.045,edge));
}
// What a wet floor shows: the arches with another world behind them, and lamps.
vec3 wetGlow(int w,vec3 p,vec3 r){
  vec3 sum=vec3(0.);
  if(skin.stage!=-2)for(int i=0;i<12;i++){
    int next=leads(i,w,skin.stage);
    if(next<0||next==w)continue;
    vec4 g=gate[i],s=span[i];
    float n=g.x*p.x+g.y*p.z-g.z,rn=g.x*r.x+g.y*r.z;
    float t=-n/rn;
    if(t<=0.||t>9.)continue;
    vec3 h=p+r*t;
    float b=(g.y*h.x-g.x*h.z-g.w)/s.w+.5*lens[i].w;
    if(b<0.||b>lens[i].w)continue;
    float v=h.y-s.x,x=abs(fract(b)-.5)*s.w;
    float edge=s.y-(v<s.z?x:length(vec2(x,v-s.z)));
    float dim=.03+.05*t;
    sum+=(horizon[next]*.55+glowCol[next]*.6)*smoothstep(-dim,dim,edge)*smoothstep(-.1,.05,v)*exp(-.16*t);
  }
  for(int i=0;i<6;i++){
    vec3 d=lamps[i].xyz-p;
    float t=dot(d,r);
    if(t<0.)continue;
    vec3 q=(d-r*t)*vec3(1.,.22,1.);
    sum+=vec3(2.6,1.5,.55)*lamps[i].w*exp(-dot(q,q)*22.);
  }
  return sum;
}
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
    tone*=mix(.6,1.12,skin.value)*(1.-.24*ruled(vBack.z,.17)*vBack.w);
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
      // From far away a square is one calm surface.
      float close=1.-smoothstep(.012,.075,fwidth(cell.y));
      tone*=1.+some*(.07*(hash-.5)-.2*line)*close;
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
      // Bricks come out of the paint here and there, close by. Otherwise it is
      // a red wall, and nothing else.
      vec2 far0=vec2(q.x*.17,p.y*.55);
      float bare=smoothstep(.4,.62,textureLod(cloud,far0*.09+.13,1.5).r+.16*(skin.s1.r-.5));
      float close=(1.-smoothstep(.07,.34,fwidth(cell.y)))*mix(.16,1.,bare);
      tone*=1.+.34*(hash-.5)*close;
      tone*=1.+.3*(textureLod(cloud,far0*.21,2.).g-.5);
      c=mix(c,c*vec3(1.2,.86,.7),.5*(textureLod(cloud,far0*.13+.5,2.).b-.3));
      c=mix(c,mix(c,texelFetch(tins,ivec2(MORTARTIN,w),0).rgb,.55),line*.62*close);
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
  if(moving.w>0.&&(skin.stage==stride||skin.stage==1-stride)){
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
      n=normalize(n+vec3(rough(p.xz*4.+time*.7),0.,rough(p.zx*4.3-time*.6))*(.1+.12*min(1.,spurt)));
      mirror=.55;
      c*=.55+.5*smoothstep(-.2,.7,rough(p.xz*3.+time*.4));
    }else{
      float run=textureLod(cloud,vec2(atan(n.x,n.z)*.55,p.y*.42+time*(.55)+spurt),0.).r;
      c=mix(c*.75,vec3(1.)*(w==4?.75:.95),smoothstep(.42,.66,run+.2*min(1.,spurt)));
      gloss=.45;
    }
  #endif
  if(w==2){
    // Rain. Every stone is a shade darker, and the squares stand under water.
    wet=mix(.35,1.,smoothstep(.2,.7,skin.sky));
    #if defined(FEATHER)||defined(PLUMAGE)
    wet=.2;
    #endif
    c*=mix(1.,.66,wet);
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
        c*=mix(1.,.3,mirror);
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
  if(skin.stage>=0)lit=staged(w,p,facing>0.?lit:0.);
  if(lit>0.&&moving.w>0.&&skin.stage==stride&&(stride>=0||w==walker)&&distance(p,moving.xyz)<moving.w*9.)lit*=tile(5,p+skin.n*.012+off*.3,1.6);
  #endif
  float body=max(0.,facing);
  body=mix(body,smoothstep(0.,.75,body),.4)*(1.+.12*(skin.dab-.5));
  vec3 light=sunCol[w]*body*lit+shadeLight(w,n);
  #ifdef THIN
    // Leaves and feathers let light through.
    light+=sunCol[w]*THIN*max(0.,-facing)*tile(w,p-skin.n*.05,1.7);
  #endif
  if(w==2||w==4){
    // Undersides are nearly black where so little light goes round.
    light*=mix(.3,1.,smoothstep(-.95,-.05,n.y));
    #ifdef MARBLE
    light*=1.15;
    #endif
  }
  #ifdef MARBLE
  // The square sends some of its light up into a sleeping face.
  light+=glowCol[w]*.16*(.55-.45*n.y);
  #endif
  // For a moment a storm shows everything.
  if(w==2)light+=flash*vec3(.62,.6,.86)*skin.sky*(.45+.55*max(0.,n.y));
  if(w==4||w==2){
    for(int i=0;i<6;i++){
      vec3 d=lamps[i].xyz-p;
      float r2=dot(d,d);
      light+=vec3(1.6,.86,.3)*(w==4?1.:.8)*lamps[i].w*max(0.,.25+.75*dot(n,d)*inversesqrt(r2))/(.35+r2*1.4);
    }
  }
  for(int i=0;i<3;i++)if(((gemIn[i]>>w)&1)==1){
    vec3 d=gems[i].xyz-p;
    float r2=dot(d,d);
    light+=gemCol[i]*gems[i].w*max(0.,.3+.7*dot(n,d)*inversesqrt(r2))/(.22+r2*1.3);
  }
  #if defined(FEATHER)||defined(PLUMAGE)
  // With all the worlds around it, it is lit by all of them.
  if(skin.stage==-2)light+=vec3(.62,.55,.46)*(.62+.38*n.y+.3*dot(n,-eyeRay));
  #endif
  light*=mix(.34,1.,near);
  vec3 col=gloss>.9?c*light*.3:c*light;
  if(gloss>.02){
    vec3 m=shine(w,p,n,c,gloss,lit)*near;
    col=gloss>.9?col+m:mix(col,col*.3+m,mirror)+(1.-mirror)*m*.8;
  }
  #ifdef FLOOR
  if(w==2&&up>.8)col+=wetGlow(w,p,reflect(eyeRay,n))*mix(.16,.95,mirror)*(.35+.65*pow(1.-max(0.,-dot(eyeRay,n)),1.5));
  #endif
  col=developed(w,col);
  if(skin.tin==PANETIN&&w==4)col=tin.rgb*(1.5+.35*rough(p.xy*2.+p.zy));
  if(skin.tin==DIALTIN){if(w==4)col=tin.rgb*.95;col+=tin.rgb*vec3(1.1,.8,.4)*struck;}
  #ifdef GLOW
    // Something that shines by itself still keeps its modelling.
    float front=smoothstep(0.,.8,-dot(eyeRay,n));
    col=tin.rgb*mix(vec3(.75,.42,.3),vec3(1.),front)*GLOW*mix(.38,1.3,skin.value)+col*.3;
  #endif
  #ifdef RIB
    int id=int(vTone.a*16.);
    float eager=skin.stage==0?ready[id>>2][id&3]:skin.stage==-2?.6:0.;
    if(int(clash.x)==id)eager+=2.6*clash.y;
    if(eager>0.)col+=vec3(1.5,.86,.22)*eager*(.2+.05*sin(time*1.7+float(id)))*(.5+pow(1.-max(0.,-dot(eyeRay,n)),2.));
  #endif
  // The air between here and the horizon.
  float away=smoothstep(13.,36.,length(p.xz));
  vec3 mist=mix(horizon[w],deep[w]*(sunCol[w]*sunAt[w].y+skyCol[w]),w==0||w==3?.3:.7);
  return mix(col,mist,away*.95);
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
  skin.stage=at.s;
  skin.n=normalize(vNormal)*(gl_FrontFacing?1.:-1.);
  #ifdef CLOSED
    skin.n=normalize(vNormal);
  #endif
  skin.tin=int(vTone.b*64.);
  skin.value=vTone.a;
  #ifdef FLAG
    skin.value=.5;
  #endif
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
    int brick=gateId+(at.s==1?12:0);
    if(at.s==-2||((int(shut[brick>>2][brick&3])>>w)&1)==0)discard;
    skin.value=.42+.2*rough(floor(vSite.xy*vec2(4.,7.5)+vSite.z*4.)*.37);
    if(int(clash.x)==gateId)skin.value+=.5*clash.y;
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
  if(at.f>0.){
    skin.stage=-1;
    c=mix(c,coat(at.o,vSite),at.f);
  }
  c=surf(c,at,vSite);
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
    stand: { value: new T.Vector4(0, -50, 0, 0) },
    room: { value: [new T.Vector4(), new T.Vector4()] },
    // The stage that has the shadow of the peacock, and the world it stands in.
    stride: { value: 0 },
    walker: { value: 0 },
    clash: { value: new T.Vector2(-1, 0) },
    struck: { value: 0 },
    spurt: { value: 0 },
    gale: { value: 0 },
    // A distant flash in the storm.
    flash: { value: 0 },
    // Six lamps that only burn at night: where they are and how bright.
    lamps: { value: Array.from({ length: 6 }, () => new T.Vector4(0, -50, 0, 0)) },
    // Sun, moon and star: where each one is, in which world, and its colour.
    gems: { value: Array.from({ length: 3 }, () => new T.Vector4(0, -50, 0, 0)) },
    gemIn: { value: [0, 0, 0] },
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
