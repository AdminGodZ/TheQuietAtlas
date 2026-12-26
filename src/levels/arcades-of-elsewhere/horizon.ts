import * as T from 'three'
import type { Painter } from './paint'

// The sky and the sea, five of each. Both ask the same question as the walls:
// through which arch am I being looked at?
const skyCode = `
uniform float flash;
uniform vec2 bolt;
in vec3 way;
out vec4 result;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 dome(int w,vec3 d){
  float u=atan(d.x,-d.z)/6.2831853,y=d.y+edgeDip();
  vec4 a=texture(strokes,vec2(u*7.,y*2.6));
  vec4 b=texture(strokes,vec2(u*17.+.4,y*5.3+.2));
  // The steeper the change of colour, the smoother it has to be painted.
  vec3 c=heaven(w,normalize(d+vec3(0.,(.05*(a.r-.5)+.03*(b.g-.5))/(rise[w]*rise[w]),0.)));
  c*=1.+.1*(a.r-.5)+.05*(b.g-.5);
  float drift=time*.0009;
  if(w==0||w==1){
    // A few long clouds that somebody put exactly there, flat below and
    // rounded above, each laid down with a handful of strokes.
    for(int i=0;i<5;i++){
      float k=float(i);
      vec2 m=vec2(fract(.137+.231*k+.02*k*k+drift*(1.+.3*k)),(w==0?.1:.15)+.052*k+.02*sin(k*4.));
      vec2 q=vec2(fract(u-m.x+.5)-.5,y-m.y);
      float wide=.052+.022*sin(k*2.7+1.);
      float x=q.x/wide;
      if(abs(x)>1.)continue;
      // Round heads of different sizes, blurred together by a soft brush.
      float puff=.55*pow(abs(sin(u*88.+k*2.+1.7*sin(u*37.+k))),.8)+.45*pow(abs(sin(u*171.+k*5.)),.8);
      puff=mix(puff,textureLod(cloud,vec2(u*5.+k*.3,k*.21),3.5).r,.5);
      float high=(w==0?.015:.028)*pow(1.-x*x,.8)*(.3+1.1*puff);
      float low=-.004*(1.-x*x)*(.7+.6*b.r);
      float edge=.0026+.0024*a.g;
      float body=smoothstep(high+edge,high-edge,q.y)*smoothstep(low-edge,low+edge,q.y);
      vec3 lit=w==0?vec3(1.12,.8,.5):vec3(1.06,1.05,1.02);
      vec3 dim=w==0?vec3(.34,.42,.34):vec3(.45,.62,.82);
      vec3 tone=mix(dim,lit,smoothstep(-.1,.85,q.y/max(high,.001)+.45*(a.r-.5)));
      c=mix(c,tone*(1.+.14*(b.r-.5)),body*.94);
    }
  }else if(w==2){
    // Heavy banks of cloud, pulled sideways with a wide wet brush.
    float n=textureLod(cloud,vec2(u*2.6+drift*6.,y*2.1-drift*3.+.05*(a.r-.5)),3.2).r;
    float m=textureLod(cloud,vec2(u*6.-drift*9.+.03*(b.g-.5),y*7.+.4*n),2.6).g;
    float bank=.7*n+.35*m+.1*(a.r-.5);
    // Low over the sea the clouds have torn, and pale light comes through.
    float torn=smoothstep(.015,.085,y+.03*(n-.5));
    c=mix(c,vec3(.017,.016,.032),smoothstep(.3,.62,bank)*.92*torn);
    c+=vec3(.42,.38,.3)*smoothstep(.5,.85,m+.16*(b.r-.5))*(1.-smoothstep(.04,.2,y))*.42*torn;
    vec2 from=vec2(fract(u-bolt.x+.5)-.5,y-.12);
    float near=exp(-dot(from*vec2(5.5,4.),from*vec2(5.5,4.)));
    c+=flash*vec3(.95,.92,1.2)*(near*(.35+1.3*smoothstep(.3,.7,n))+.06);
    // One thin crooked line down to the sea.
    float crook=.014*(textureLod(cloud,vec2(y*3.1+bolt.x*7.,.3),0.).r-.5)+.004*(textureLod(cloud,vec2(y*13.+bolt.x*3.,.7),0.).r-.5);
    c+=flash*flash*vec3(1.6,1.6,2.)*(1.-smoothstep(.0006,.0022,abs(from.x-crook)))*smoothstep(.2,.14,y);
  }else if(w==3){
    float n=textureLod(cloud,vec2(u*2.+drift*2.,y*5.),1.).r;
    c=mix(c,vec3(.93,.94,.96),smoothstep(.45,.8,n)*.4*(1.-smoothstep(.1,.6,y)));
  }else{
    vec2 t=vec2(u*420.,y*96.);
    vec2 id=floor(t);
    float h=hash(id);
    vec2 q=fract(t)-.5-.3*vec2(hash(id+3.)-.5,hash(id+7.)-.5);
    float star=step(.955,h)*exp(-dot(q,q)*mix(60.,16.,hash(id+11.)))*(.7+.3*sin(time*2.+h*900.));
    c+=star*vec3(.8,1.,.9)*smoothstep(.02,.2,y)*1.3;
  }
  float s=distance(d,sunAt[w]);
  if(w==0||w==1||w==3){
    float r=w==0?.075:.05;
    float disc=1.-smoothstep(r-.003,r,s+.004*(b.r-.5));
    c=mix(c,(w==0?vec3(2.1,1.35,.5):w==1?vec3(2.2,2.1,1.7):vec3(1.5,1.3,1.1)),disc);
  }else if(w==4){
    s=distance(d,moon);
    // A moon with a face of plaster, a little less than full. It hangs lower
    // than its own light would have it.
    float disc=1.-smoothstep(.092,.095,s);
    vec3 side=normalize(cross(moon,vec3(0.,1.,0.)));
    vec2 m=vec2(dot(d-moon,side),(d-moon).y)/.095;
    float dark=smoothstep(.95,1.25,length(m-vec2(.72,.2)));
    float seas=textureLod(cloud,m*.13+.4,1.).r;
    c=mix(c,vec3(1.25,1.4,1.2)*(.72+.6*seas)*mix(.16,1.,dark),disc);
  }
  // Low hills at the edge of the world, painted with one brush.
  for(int i=0;i<2;i++){
    float k=float(i);
    float ridge=(.075-.02*k)*(textureLod(cloud,vec2(u*(3.+2.*k)+.3*k+.11*float(w),.3+.2*k),3.).r-.5-.03*k)
      +.0035*textureLod(cloud,vec2(u*31.,.7),2.).r;
    vec3 land=mix(middle[w],zenith[w],.38+.24*(1.-k))*(1.+.2*(a.g-.5));
    if(w==3)land=mix(land,vec3(.86,.91,.96),.62);
    c=mix(c,mix(horizon[w],land,.5+.3*(1.-k)),smoothstep(0.,.0012,ridge-y));
  }
  return c;
}
void main(){
  vec3 d=normalize(way);
  lag=max(0.,d.y+.1)*260.;
  Place at=where(cameraPosition+d*98.);
  result=vec4(surf(dome(at.w,d),at,cameraPosition),1.);
}`

const seaCode = `
in vec3 vSite;
out vec4 result;
uniform float flash;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
// Little angles in loose rows, the way a child draws waves, and a great painter
// did. They come in groups, no two of the same length, with open water between.
float zigzag(vec2 p,float speed){
  vec2 q=vec2(p.x+1.1*rough(p*.09)+.3*rough(p*.31),p.y+1.3*rough(p.yx*.075+4.)+.22*rough(p.yx*.4));
  float w0=fwidth(q.y);
  float row=floor(q.y/.86);
  float h=hash(vec2(row,3.)),k=hash(vec2(row,11.));
  float x=q.x/mix(.8,1.7,h)+k*37.+speed*(h>.5?1.:-1.);
  float y=(fract(q.y/.86)-.5+.34*(k-.5))*.86-(abs(fract(x)-.5)-.25)*mix(.2,.42,k);
  // Each stroke swells and runs out like a loaded brush.
  float some=textureLod(cloud,vec2(x*.043+k*5.,row*.371),0.).r;
  float group=textureLod(cloud,p*.0135+vec2(speed*.003,.2),2.).g;
  float body=smoothstep(.5,.6,some+.5*(group-.46));
  float thick=.034*body*(.75+.5*rough(p*1.7));
  float line=1.-smoothstep(thick,thick+.012+w0,abs(y));
  // Close by a stroke would only be a line. Far away many turn into a grey.
  return line*body*smoothstep(.008,.03,w0)*(1.-smoothstep(.09,.24,w0));
}
// The road of light that a low sun or moon lays across the water.
float road(int w,vec3 p,vec3 r,vec3 from){
  float turn=dot(normalize(r.xz),normalize(from.xz));
  float rim=max(0.,1.-r.y*1.15);
  vec2 q=vec2(dot(p.xz,normalize(vec2(from.z,-from.x))),dot(p.xz,normalize(from.xz)));
  // Short strokes across the way, close by. Further off they run together.
  float fine=smoothstep(.02,.13,fwidth(q.y));
  float wave=textureLod(cloud,vec2(q.x*.19+time*.006,q.y*.95-time*.02),mix(0.,3.,fine)).r+.3*rough(vec2(q.x*.8,q.y*2.6)+time*.05)*(1.-fine);
  float core=pow(max(turn,0.),150.);
  float broken=mix(smoothstep(.6,.74,wave+.16*core),.34,fine);
  return (core+.18*pow(max(turn,0.),24.))*rim*(.05+broken);
}
vec3 water(int w,vec3 p){
  vec3 ray=normalize(p-cameraPosition);
  float far=length(p.xz);
  vec4 s=texture(strokes,p.xz*.047+vec2(time*.002,0.)),s2=texture(strokes,p.zx*.13);
  float swell=rough(p.xz*.5+vec2(time*.05,time*.03));
  float chop=rough(p.xz*1.9-vec2(time*.11,time*.07));
  // Far out the same tile would line up in rows. There the brush gets wider.
  float open=smoothstep(14.,46.,distance(p.xz,cameraPosition.xz)-18.);
  s=mix(s,texture(strokes,vec2(p.x*.0061+p.z*.0043,p.z*.019-p.x*.0052)),open);
  swell*=1.-.8*open;
  chop*=1.-.85*open;
  vec3 n=normalize(vec3(.05*swell+.035*chop,1.,.05*chop-.03*swell)*vec3(w==2?2.6:1.,1.,w==2?2.6:1.));
  vec3 r=reflect(ray,n);
  r.y=abs(r.y);
  float rim=pow(1.-max(0.,-dot(ray,n)),3.);
  // Shallow water glows over the foot of the island.
  vec2 box=max(abs(p.xz-vec2(-.3,-1.))-vec2(9.6,9.6),0.);
  float shore=exp(-length(box)*.55);
  vec3 c=mix(deep[w],shallow[w],clamp(.16+.55*shore+.2*(s.r-.5)+.12*swell,0.,1.));
  float lit=tile(w,p+vec3(s2.r-.5,0.,s2.g-.5)*.12,2.2);
  vec3 light=sunCol[w]*max(0.,sunAt[w].y)*lit*.62+skyCol[w]*.62;
  c*=light;
  vec3 sky=heaven(w,r);
  c=mix(c,sky*mix(.86,1.,lit),.12+(w==2?.42:.72)*rim);
  float line=zigzag(p.xz,time*.05);
  if(w==3){
    // The sea has frozen over, with drifts of snow and a few long cracks.
    float drift=smoothstep(.42,.62,textureLod(cloud,p.xz*.037,1.).r+.12*(s.r-.5)+.2*shore);
    vec3 ice=mix(vec3(.42,.68,.82),vec3(.7,.88,.95),.5+.5*swell)*(light*.62);
    float crack=1.-smoothstep(.0,.012+fwidth(p.x)*.6,abs(textureLod(cloud,p.xz*.021+.013*vec2(chop),0.).r-.5));
    ice=mix(ice,vec3(.95),crack*.5);
    c=mix(mix(ice,sky,.1+.5*rim),vec3(.93,.96,1.)*light*.72,drift);
  }else{
    vec3 mark=mix(shallow[w],vec3(1.),w==1?.75:.45)*light*(w==4?1.4:.95);
    c=mix(c,mark,line*(w==2?.3:w==4?.3:.5)*(1.-.6*rim));
    float spot=pow(max(0.,dot(r,sunAt[w])),160.);
    float spark=smoothstep(.5,.85,texture(strokes,p.xz*.31+vec2(time*.013,-time*.009)).g);
    if(w!=4)c+=sunCol[w]*lit*spot*(.25+1.6*spark);
    else c+=vec3(.62,1.05,.86)*road(w,p,r,moon)*mix(.5,1.,lit);
    // Under a break in the clouds the water is as bright as the sky there.
    if(w==2)c+=horizon[2]*.34*pow(rim,1.3)*smoothstep(.56,.8,textureLod(cloud,p.xz*vec2(.013,.05),1.5).r)*smoothstep(30.,70.,far);
  }
  if(w==2){
    float foam=smoothstep(.6,.86,texture(strokes,p.xz*vec2(.09,.21)+vec2(time*.012,time*.02)).r)*smoothstep(.1,.6,chop+swell);
    c=mix(c,vec3(.42,.42,.5),foam*.3);
    vec2 g=p.xz*3.6,id=floor(g);
    float h=hash(id),t=fract(time*1.2+h*9.);
    float ring=length(fract(g)-.5-.22*vec2(cos(h*40.),sin(h*40.)))-t*.26;
    c+=vec3(.24,.24,.34)*exp(-ring*ring*1100.)*(1.-t)*step(.45,h)*(1.-smoothstep(12.,20.,far));
    c+=flash*vec3(.16,.16,.22)*(.4+rim);
  }
  c=developed(w,c);
  // Out there sea and sky are the same paint.
  return mix(c,horizon[w],w==2?.8*smoothstep(62.,99.,far):.9*smoothstep(24.,96.,far));
}
void main(){
  Place at=where(vSite);
  vec3 c=water(at.w,vSite);
  if(at.f>0.)c=mix(c,water(at.o,vSite),at.f);
  result=vec4(surf(c,at,vSite),1.);
}`

export function horizon(root: T.Group, painter: Painter) {
  // A distant flash, and where on the horizon it stands.
  const flash = { value: 0 },
    bolt = { value: new T.Vector2(0.4, 0) }
  const uniforms = { ...painter.shared, flash, bolt }
  const dome = new T.Mesh(
    new T.SphereGeometry(100, 48, 32),
    new T.ShaderMaterial({
      name: 'Heaven',
      glslVersion: T.GLSL3,
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `out vec3 way;
void main(){way=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: painter.common + skyCode,
    }),
  )
  dome.name = 'Heaven'
  dome.renderOrder = 5
  dome.raycast = () => {}
  // Fine where the island stands, and coarse towards the horizon.
  const disc = new T.RingGeometry(0.01, 99, 64, 1)
  disc.rotateX(-Math.PI / 2)
  const sea = new T.Mesh(
    disc,
    new T.ShaderMaterial({
      name: 'Sea',
      glslVersion: T.GLSL3,
      uniforms,
      vertexShader: `out vec3 vSite;
void main(){vec4 s=modelMatrix*vec4(position,1.);vSite=s.xyz;gl_Position=projectionMatrix*viewMatrix*s;}`,
      fragmentShader: painter.common + seaCode,
    }),
  )
  sea.name = 'Sea'
  sea.renderOrder = 4
  root.add(dome, sea)
  return { sea, flash, bolt }
}
