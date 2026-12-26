import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'

// Everything on this island shares one light: a high sun, the open sky, and what
// the shallows throw back. The tiles come with the model, see textures.py.
const blank = () => ({ value: null as T.Texture | null })
export const tiles = { grain: blank(), relief: blank(), ripples: blank(), waves: blank() }
export const tide = { value: 0 }
export const sunward = new T.Vector3(-12.6, 14.2, 9.2).normalize()
export const shared = {
  clock: skyTime,
  tide,
  noises: { value: noiseMap },
  sunward: { value: sunward },
  grain: tiles.grain,
  relief: tiles.relief,
  ripples: tiles.ripples,
  waves: tiles.waves,
}

export const header = `
uniform sampler2D noises,grain,relief,ripples,waves;
uniform float clock,tide;
uniform vec3 sunward;
// The sea cave. Light enters it under water and makes the water itself glow.
float grotto(vec3 p){
  vec3 q=(p-vec3(-5.7,.2,-1.2))/vec3(3.0,2.9,4.2);
  return exp(-2.2*dot(q,q)*dot(q,q));
}
// Two nets of light that drift through each other. Only where both are bright
// does the sum look like sunbeams through waves.
float shimmer(vec2 p){
  float a=texture2D(ripples,p*.205+vec2(.011,.017)*clock).r;
  float b=texture2D(ripples,p*.168+vec2(-.015,.009)*clock+.37).g;
  return min(a,b);
}
vec3 water(float depth,float open){
  vec3 c=mix(vec3(.030,.46,.47),vec3(.008,.20,.42),smoothstep(.8,6.,depth));
  return c*(.3+.7*open);
}
// The colour of something under water. Red is lost first, then green.
vec3 below(vec3 c,vec3 p,float open){
  float d=tide-p.y;
  if(d<=0.)return c;
  vec3 ray=normalize(p-cameraPosition);
  float slant=sqrt(1.-(1.-ray.y*ray.y)/1.78);
  float path=d*(1./slant+1.);
  float net=shimmer(p.xz+d*vec2(.88,-.65));
  c*=1.+smoothstep(0.,.35,d)*exp(-.2*d)*(4.6*net-.42)*open;
  vec3 pass=exp(-path*vec3(.92,.155,.115));
  float cave=grotto(p);
  // The day comes in through a mouth below the surface, far at the back.
  float back=smoothstep(3.2,-2.6,p.z);
  vec3 own=water(d,open)*(1.-.8*cave)+vec3(.012,.80,1.36)*cave*(.7+2.1*back)*(.72+1.9*net);
  return c*pass*(1.-.6*cave)+own*(1.-pass);
}
// Light thrown back up by the shallows on whatever hangs over them.
vec3 bounced(vec3 p,vec3 n){
  float low=exp(-.62*max(0.,p.y-tide));
  float down=clamp(.42-.8*n.y,0.,1.);
  float net=shimmer(p.xz*1.15+n.xz*p.y*.7);
  float cave=grotto(p);
  vec3 c=vec3(.16,.50,.50)*(.34+3.4*net)*low*down*(1.-.75*cave);
  // In the cave the light comes from below, through moving water, and draws on
  // the roof what the waves are doing.
  float roof=shimmer(p.xz*.62+vec2(.21,-.13)*p.y+.05*sin(clock*.4+p.zx*2.));
  // The patch of sun on the little beach lights everything around it.
  vec3 spot=p-vec3(-6.1,.35,-1.95);
  c+=vec3(1.,.66,.36)*cave*.62*exp(-.62*dot(spot,spot));
  return c+vec3(.05,.62,1.05)*cave*(.10+7.*roof*roof*(.35+.65*down))*exp(-.42*max(0.,p.y));
}
`

export const heaven = `
vec3 heaven(vec3 n){
  float y=max(n.y,0.);
  vec3 c=mix(vec3(.80,1.04,1.08),vec3(.25,.68,1.06),smoothstep(0.,.21,y));
  c=mix(c,vec3(.062,.29,.76),smoothstep(.12,.8,y));
  vec2 p=n.xz/(y+.2);
  p=mat2(.89,.45,-.45,.89)*p;
  float a=texture2D(noises,p*vec2(.026,.083)+vec2(.0012,.0003)*clock).r;
  float b=texture2D(noises,p*vec2(.071,.36)+.06*a-vec2(.0009,0.)*clock).g;
  float d=texture2D(noises,p*vec2(.19,1.13)+.11*b).r;
  float veil=smoothstep(.40,.86,.55*a+.32*b+.24*d)*smoothstep(.015,.16,y);
  c=mix(c,vec3(1.7,1.8,1.84),veil*.74);
  float s=max(dot(n,sunward),0.);
  return c+vec3(1.,.92,.76)*(.16*pow(s,6.)+.7*pow(s,60.)+30.*smoothstep(.9994,.9998,s));
}
`

export function lit(m: T.Material, name: string, change: (s: T.WebGLProgramParametersWithUniforms) => void) {
  m.customProgramCacheKey = () => 'cliffs-' + name
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared)
    change(s)
  }
}
