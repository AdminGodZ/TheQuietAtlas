import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'
import { stir } from './stir'

// One o'clock on a clear summer day.
export const zenith = new T.Color(0x1b67c4),
  middle = new T.Color(0x459fe8),
  horizon = new T.Color(0xa4dbf4)
export const sun = new T.Vector3(0.42, 0.8, 0.43).normalize()

/** The colour of the open sky in any direction. */
export const heaven = `
uniform vec3 zenith,middle,edge,sun;
vec3 heaven(vec3 n){
 float y=max(0.,n.y);
 vec3 c=mix(edge,middle,smoothstep(0.,.2,y));
 c=mix(c,zenith,smoothstep(.14,.95,y));
 float d=max(0.,dot(n,sun));
 return c+vec3(1.,.93,.78)*(.07*pow(d,6.)+.3*pow(d,60.));
}
`
export const skyLight = () => ({
  zenith: { value: zenith },
  middle: { value: middle },
  edge: { value: horizon },
  sun: { value: sun },
})

// The sea ends at a round backdrop, as it would on a stage. From high above one
// would otherwise see nothing but water.
export const edge = { x: 3, z: -1.5, radius: 52 }
export function sky(root: T.Group) {
  const dome = new T.Mesh(
    new T.SphereGeometry(edge.radius, 64, 40),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: { ...skyLight(), grain: { value: noiseMap }, clock: skyTime, dusk: stir.dusk },
      vertexShader: `varying vec3 way;
void main(){way=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `${heaven}
uniform sampler2D grain;uniform float clock,dusk;varying vec3 way;
vec4 dice(float n){return fract(sin(n*vec4(12.989,78.233,37.719,4.581)+vec4(.3,1.7,2.9,4.1))*43758.5453);}
// Small round clouds, flat below and lit from above. Every cell of a belt
// around the horizon holds one of them or none.
vec2 belt(vec2 at,float cells,float low,float spread,float size,float full,float seed){
 float turn=at.x/6.2831853*cells;
 float id=mod(floor(turn),cells);
 vec4 r=dice(id+seed),q=dice(id*1.7+seed+9.);
 if(r.x>full)return vec2(0.);
 float s=size*(.55+.75*r.y);
 vec2 p=vec2((fract(turn)-.5+(r.z-.5)*.35)*6.2831853/cells,at.y-low-spread*r.w)/s;
 if(abs(p.x)>1.4||p.y<-.2||p.y>1.3)return vec2(0.);
 vec2 w=texture2D(grain,p*.21+vec2(id*.37,seed*.1)).rg-.5;
 vec2 b=p+.13*w;
 float body=0.,shade=0.,sum=0.;
 for(int i=0;i<8;i++){
  float f=(float(i)-3.5)/3.5;
  vec4 k=dice(id*8.+float(i)+seed*3.);
  float hump=1.-f*f*(.55+.4*q.x);
  vec2 c=vec2(f*.78+.16*(k.x-.5),.1+(.1+.36*k.y)*hump);
  float big=.17+.2*hump*(.55+.6*k.z);
  vec2 d=(b-c)/big;
  float v=1.-length(d);
  body=max(body,v);
  float near=smoothstep(-.1,.7,v);
  shade+=near*(d.y*.5+d.x*.22);sum+=near;
 }
 float flatBase=smoothstep(-.02,.1,b.y+.05*w.x);
 float cover=smoothstep(.02,.17,body)*flatBase;
 return vec2(cover,clamp(.42+.62*shade/max(sum,.001)+.42*b.y,0.,1.));
}
void main(){
 vec3 n=normalize(way);
 vec3 c=heaven(n);
 vec2 at=vec2(atan(n.x,-n.z)+3.14159265+clock*.0007,asin(n.y));
 vec2 far=belt(at,21.,.03,.045,.085,.62,2.);
 vec2 near=belt(at+vec2(.13,0.),13.,.15,.14,.17,.6,31.);
 vec3 dim=mix(c,vec3(.5,.7,.9),.55),bright=mix(vec3(1.12,1.1,1.05),c*1.25+vec3(.16,.07,.08),dusk);
 dim=mix(dim,c*.95,dusk);
 c=mix(c,mix(mix(dim,c,.2),bright,far.y),far.x*.86);
 c=mix(c,mix(dim,bright,near.y),near.x*.95);
 if(dusk>0.){
  // The first stars, each with its own patience.
  vec2 field=vec2(at.x*26.,at.y*24.);
  vec4 r=dice(floor(field.x)*7.13+floor(field.y)*3.71);
  float d=length((fract(field)-.25-.5*r.xy)*vec2(cos(at.y),1.));
  float on=step(.68,r.z)*smoothstep(.45+.5*r.w,.55+.5*r.w,dusk)*smoothstep(.06,.3,n.y);
  c+=vec3(1.,.96,.86)*on*(smoothstep(.016+.03*r.w,.0,d)+.12*r.w*smoothstep(.15,0.,d))*(.75+.25*sin(clock*(1.+3.*r.x)+r.y*40.))*(1.-max(far.x,near.x));
 }
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`,
    }),
  )
  dome.name = 'Noon sky'
  dome.renderOrder = -10
  dome.position.set(edge.x, 0, edge.z)
  dome.frustumCulled = false
  dome.raycast = () => {}
  root.add(dome)
}
