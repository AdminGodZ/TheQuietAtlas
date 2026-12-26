// Five stones lie along the second direction of the island, from chalk to dark
// jade. Each is a recipe of colour, veins and polish that knows its place in the
// body, so a vein that ends at a face goes on around the corner and into the turn.
export const stones = `
struct Stone{vec3 colour;float rough;float glint;float height;float depth;};
// How much stone one pixel covers, in metres.
float pixel;
vec3 toss(ivec3 q){
  uvec3 v=uvec3(q+4096);
  v=v*1664525u+1013904223u;
  v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;
  v^=v>>16u;
  v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;
  return vec3(v&65535u)/32767.5-1.;
}
// Smooth lumps for whatever has a clear edge. The noise picture would show its
// squares there.
float lump(vec3 p){
  ivec3 i=ivec3(floor(p));
  vec3 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
  vec4 near,far;
  for(int k=0;k<4;k++){
    ivec3 c=ivec3(k&1,k>>1,0);
    near[k]=dot(toss(i+c),f-vec3(c));
    c.z=1;
    far[k]=dot(toss(i+c),f-vec3(c));
  }
  vec4 m=mix(near,far,u.z);
  vec2 n=mix(m.xz,m.yw,u.x);
  return mix(n.x,n.y,u.y);
}
// A line where the lumps are neither high nor low, as wide as asked for in metres.
float crack(float n,float wide){
  float steep=max(length(vec2(dFdx(n),dFdy(n)))/pixel,.4);
  float far=abs(n)/steep;
  return (1.-smoothstep(wide,wide+.004+.8*pixel,far))*min(1.,wide/(.35*pixel+.002));
}
// Any face of the island is a slanted cut through these three.
vec3 lie(vec4 p){return vec3(p.x+.6*p.z,p.y-.6*p.z,p.w+.23*(p.x+p.y));}
Stone chalk(vec4 p){
  vec4 a=grit(p,.11),b=grit(p,.47);
  vec3 c=mix(vec3(.775,.785,.755),vec3(.915,.925,.90),smoothstep(.36,.62,a.r*.6+b.g*.4));
  float fleck=smoothstep(.70,.80,b.b*.5+a.g*.5);
  return Stone(c*(1.-.16*fleck),.86,0.,.0025*b.g+.0025*grit(p,1.9).g,.25);
}
Stone travertine(vec4 p){
  vec4 a=grit(p,.09);
  float layer=p.w*2.6+a.r*2.2;
  vec4 b=texture2D(grain,vec2(layer*.19,.31+.03*a.g));
  vec3 col=mix(vec3(.60,.405,.31),vec3(.88,.71,.59),smoothstep(.33,.66,b.r*.7+b.g*.35));
  // Long hollows lie along the layers, many in one and none in the next.
  vec3 q=vec3(p.x+.6*p.z,p.y-.6*p.z,p.w*3.1)+.35*a.rgb;
  float busy=.34*(b.g-.5)+.16*(a.b-.5);
  float n=lump(q*4.3)+busy,m=lump(q*11.+3.)+busy;
  float soft=.03+3.*pixel;
  float pit=max(smoothstep(.27-soft,.27+soft,n),.8*smoothstep(.31-soft,.31+3.*soft,m));
  return Stone(col*(1.-vec3(.44,.50,.54)*pit),.62,0.,-.012*smoothstep(.12,.40,n),.2);
}
Stone celadon(vec4 p){
  vec4 a=grit(p,.075),b=grit(p+a.r*1.4,.21);
  float vein=pow(1.-abs(2.*b.r-1.),16.);
  float fine=pow(1.-abs(2.*fract(b.g*1.6+a.b*.02)-1.),14.)*.35;
  vec3 col=mix(vec3(.29,.43,.38),vec3(.50,.63,.56),smoothstep(.3,.7,a.r*.6+b.a*.45));
  return Stone(mix(col,vec3(.86,.90,.84),clamp(vein*.75+fine,0.,1.)),.34,.0,0.,.45);
}
Stone jade(vec4 p){
  vec4 a=grit(p,.07),b=grit(p+a.g*.9,.26);
  vec3 col=mix(vec3(.045,.20,.13),vec3(.16,.40,.27),smoothstep(.28,.70,a.r*.55+b.r*.5));
  col=mix(col,vec3(.42,.62,.46),.6*smoothstep(.60,.80,b.a));
  return Stone(col,.27,.0,0.,.8);
}
Stone darkjade(vec4 p){
  vec4 a=grit(p,.08),b=grit(p+a.r*1.1,.23);
  vec3 col=mix(vec3(.006,.030,.028),vec3(.024,.105,.082),smoothstep(.3,.72,a.r*.5+b.r*.5));
  float vein=pow(1.-abs(2.*b.r-1.),26.);
  col=mix(col,vec3(.10,.27,.20),vein*.6);
  // Gold ran into the cracks. A line swells, thins out and breaks off.
  vec3 q=lie(p)+1.1*calm(p,.05,4.).rga;
  float k=lump(q*1.3+11.);
  float gold=max(crack(lump(q*.62),.016*smoothstep(-.22,.30,k)),
    .85*crack(lump(q*1.55+5.),.007*smoothstep(-.05,.34,k)));
  // Crumbs of it lie here and there between the lines.
  gold=max(gold,.8*smoothstep(.47,.51+3.*pixel,lump(q*11.))*smoothstep(-.05,.3,k));
  return Stone(mix(col,vec3(.95,.62,.20),gold),mix(.24,.32,gold),gold*.62,.0012*gold,.7);
}
Stone stoneOf(float kind,vec4 p){
  pixel=max(length(dFdx(p)),length(dFdy(p)));
  int k=int(clamp(kind,0.,4.)+.5);
  if(k==0)return chalk(p);
  if(k==1)return travertine(p);
  if(k==2)return celadon(p);
  if(k==3)return jade(p);
  return darkjade(p);
}
`
// The body of the island itself: agate, grown in bands around hollows that lie
// here and there in all four directions.
export const agate = `
float swell(vec4 p){
  vec4 a=calm(p,.021,4.),b=calm(p,.058,3.6);
  p.xyz+=(a.rga-.5)*6.;
  p.w=p.w*1.55+(b.r-.5)*2.6+(a.a-.5)*2.;
  float d=length((p-vec4(5.2,-2.2,1.4,-2.6))*vec4(.62,.8,.62,1.));
  d=min(d,length((p-vec4(-2.2,4.2,6.4,-3.4))*vec4(.8,.62,.62,1.)));
  d=min(d,length((p-vec4(12.,10.4,2.5,-3.))*vec4(.7,.7,.6,1.)));
  d=min(d,length((p-vec4(10.6,-1.6,7.5,-2.9))*vec4(.7,.8,.62,1.1)));
  d=min(d,length((p-vec4(2.,11.6,9.,-3.1))*vec4(.6,.8,.7,1.)));
  return d+(b.g-.5)*.35;
}
// How dark, how warm and how clear the layer is that grew at this distance.
vec4 band(float d){
  float t=d*.92;
  float w=fwidth(d)*1.4+.0005;
  float lod=log2(max(1.,w*330.));
  float v=textureLod(grain,vec2(t*.083,.137),max(1.2,lod)).r*.74+textureLod(grain,vec2(t*.31,.611),max(.8,lod)).r*.26;
  vec3 c=mix(vec3(.010,.070,.085),vec3(.045,.21,.215),smoothstep(.33,.40,v));
  c=mix(c,vec3(.36,.53,.49),smoothstep(.405,.43,v));
  c=mix(c,vec3(.86,.83,.77),smoothstep(.45,.47,v));
  c=mix(c,vec3(.77,.48,.41),smoothstep(.535,.56,v));
  c=mix(c,vec3(.97,.95,.91),smoothstep(.575,.59,v));
  c=mix(c,vec3(.56,.25,.17),smoothstep(.625,.66,v));
  // Hair lines, so fine that they vanish from afar.
  float hair=textureLod(grain,vec2(t*1.9,.42),max(.4,lod)).g;
  float thin=1.-smoothstep(.004,.03,w);
  c*=1.-thin*.38*smoothstep(.56,.70,hair);
  c=mix(c,vec3(.95,.93,.89),thin*.5*smoothstep(.62,.72,1.-hair));
  return vec4(c,smoothstep(.38,.50,v));
}
`
