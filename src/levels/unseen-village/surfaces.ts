import * as T from 'three'
import { shared, heavens } from './air'

// Two pictures of the unseen village that every surface can look up: what
// lies above a spot, and how the sun is bent by the panes and walls.
export const roofs = { value: null as T.Texture | null }
export const bent = { value: null as T.Texture | null }
export const sunSpace = { value: new T.Matrix4() }
// Half the depth of that second picture, in metres.
export const span = 54.5
// The map of roofs covers this much ground: left, back, width and depth.
export const ground = [-16, -12, 32, 24] as const
const reach = `vec4(${ground.map((n) => n.toFixed(1)).join()})`

export const overhead = `
uniform sampler2D roofs;
vec2 plan(vec2 p){vec4 g=${reach};return (p-g.xy)/g.zw;}
float roofAt(vec2 p){return texture2D(roofs,plan(p)).r;}
// How much of the sky a spot can see, soft at the drip line.
float open(vec3 p,float soft){
  float sum=0.;
  for(int i=0;i<8;i++){
    float a=float(i)*2.399,r=soft*sqrt((float(i)+.5)/8.);
    sum+=1.-smoothstep(.1,.3,roofAt(p.xz+r*vec2(cos(a),sin(a)))-p.y);
  }
  return sum/8.;
}`

export const bending = `
uniform sampler2D bent;
uniform mat4 sunSpace;
// The shadow of houses that cannot be seen: how dark it is, the light that has
// come through a window, and the thin bright line glass draws round a shadow.
vec3 shadowed(vec3 p,float t){
  vec4 q=sunSpace*vec4(p,1.);
  if(max(abs(q.x),abs(q.y))>.98)return vec3(0.);
  vec2 uv=q.xy*.5+.5;
  float first=1.;
  for(int i=0;i<5;i++){
    vec2 o=i==0?vec2(0.):i==1?vec2(1.,0.):i==2?vec2(-1.,0.):i==3?vec2(0.,1.):vec2(0.,-1.);
    first=min(first,textureLod(bent,uv+o*.0016,0.).a);
  }
  float way=(q.z-first)*${span.toFixed(1)};
  float near=smoothstep(.08,.5,way);
  if(near<=0.)return vec3(0.);
  // It breathes a little, the more the further it has come.
  uv+=(texture2D(grain,p.xz*.06+vec2(.004,.003)*t).rg-.5)*.00022*min(way,26.);
  float soft=clamp(way*.075,0.,2.1);
  vec3 here_=textureLod(bent,uv,soft).rgb;
  float wide=textureLod(bent,uv,soft+1.6).r;
  float body=smoothstep(.2,.8,here_.r);
  float rim=smoothstep(.04,.3,wide)*(1.-smoothstep(.1,.5,here_.r));
  return near*vec3(body*here_.b/max(here_.r,.02),smoothstep(.25,.85,textureLod(bent,uv,soft+.5).g),rim);
}`

type Style = {
  // Snow lies on this surface itself, instead of on a model of its own.
  snow?: boolean
  // One smooth skin that can swell under its snow without coming apart.
  lift?: boolean
  // What rain does: soak in and darken, or run off.
  soak?: number
  extra?: string
  look?: string
  // Movement of the thing itself, and what that needs to be declared.
  vertex?: string
  head?: string
  key: string
  uniforms?: Record<string, T.IUniform>
}
export function weathered(m: T.MeshStandardMaterial, style: Style) {
  m.customProgramCacheKey = () => 'unseen-' + style.key
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, { roofs, bent, sunSpace }, style.uniforms)
    s.vertexShader = `varying vec3 site,facing;
${style.head ?? ''}
#ifdef DRIFT
uniform vec4 weather;
${overhead}
#endif
${s.vertexShader.replace(
  '#include <project_vertex>',
  `${style.vertex ?? ''}
  vec4 place=vec4(transformed,1.);
  #ifdef USE_INSTANCING
  place=instanceMatrix*place;
  #endif
  site=(modelMatrix*place).xyz;
  facing=normalize(mat3(modelMatrix)*objectNormal);
  #ifdef DRIFT
  if(weather.z>.001&&facing.y>.3){
    float lift=.075*weather.z*smoothstep(.45,.95,facing.y)*open(site+vec3(0.,.05,0.),.3);
    transformed.y+=lift/length(modelMatrix[1].xyz);
  }
  #endif
  #include <project_vertex>`,
)}`
    s.fragmentShader = `varying vec3 site,facing;
uniform sampler2D grain;
uniform float clock,level,ice;
${heavens}
${overhead}
${bending}
${style.extra ?? ''}
${s.fragmentShader
  .replace(
    '#include <normal_fragment_maps>',
    `
  #include <normal_fragment_maps>
  vec3 flat_=normalize(facing)*(gl_FrontFacing?1.:-1.);
  vec3 face=transformDirectionByInverseViewMatrix(normal,viewMatrix);
  vec3 speck=texture2D(grain,site.xz*.83+site.y*vec2(.61,.37)).rgb;
  vec3 broad=texture2D(grain,site.xz*.11+site.y*vec2(.13,.07)).rgb;
  float drift=0.,damp=0.;
  ${style.look ?? ''}
  if(weather.y>.001){
    // Wet stone is darker, and the flat places hold a film of water.
    float under=open(site,.22);
    damp=weather.y*mix(.55,1.,under);
    diffuseColor.rgb*=mix(1.,${(1 - (style.soak ?? 0.35)).toFixed(2)},damp);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.93,.97,1.07),damp);
    float pool=smoothstep(.5,.62,broad.r+.35*(speck.r-.5))*smoothstep(.9,.985,flat_.y)*under;
    roughnessFactor=mix(roughnessFactor,mix(.42,.1,pool),damp);
    vec2 q=site.xz/.21;
    vec2 c=floor(q),f=fract(q)-.5;
    float k=texture2D(grain,(c+.5)/512.).b;
    float age=fract(clock*(.6+.5*k)+k*9.);
    vec2 off=f-(vec2(k,fract(k*37.))-.5)*.5;
    float d=length(off)-age*.44;
    float ring=exp(-d*d*700.)*(1.-age)*smoothstep(.8,.97,flat_.y)*under*damp;
    normal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,pool*damp*.9)+(viewMatrix*vec4(off.x,0.,off.y,0.)).xyz*ring*1.3);
  }
  ${
    style.snow
      ? `
  if(weather.z>.001){
    float flatness=smoothstep(.42,.74,flat_.y+.22*(broad.g-.5)+.16*(speck.r-.5));
    float bare=open(site+vec3(0.,.02,0.),.24);
    drift=smoothstep(.32,.62,flatness*bare+.18*(speck.g-.5))*smoothstep(0.,.75,weather.z);
    drift*=smoothstep(.3,.62,site.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.95,1.),drift);
    roughnessFactor=mix(roughnessFactor,.82,drift);
    metalnessFactor*=1.-drift;
    vec3 soft=normalize(mix(flat_,vec3(0.,1.,0.),.35)+.22*vec3(broad.r-.5,0.,broad.g-.5)+.1*vec3(speck.r-.5,0.,speck.g-.5));
    normal=normalize(mix(normal,(viewMatrix*vec4(soft,0.)).xyz,drift*.9));
  }`
      : ''
  }`,
  )
  .replace(
    '#include <opaque_fragment>',
    `
  vec3 eye=normalize(cameraPosition-site);
  if(weather.x>.001){
    vec3 veil=shadowed(site,clock)*weather.x;
    float dark=veil.x*(1.-.62*veil.y);
    outgoingLight-=(reflectedLight.directDiffuse+reflectedLight.directSpecular)*dark*.92;
    // Shade is filled by the blue side of the sky.
    outgoingLight*=mix(vec3(1.),vec3(.80,.86,1.12),dark);
    outgoingLight+=reflectedLight.directDiffuse*vec3(1.,.82,.6)*(.35*veil.z+.25*veil.x*veil.y);
  }
  if(damp>0.){
    vec3 r=reflect(-eye,normalize(mix(face,flat_,.6)));
    float f=.03+.6*pow(1.-clamp(dot(eye,flat_),0.,1.),4.);
    outgoingLight+=heavens(r)*f*damp*(1.-roughnessFactor)*.9;
  }
  if(drift>0.){
    // Snow glows a little from inside, and single crystals catch the sun.
    float glint=pow(texture2D(grain,site.xz*3.1+eye.xz*.7).b,38.)*2.4;
    outgoingLight+=drift*(vec3(.035,.05,.10)+glint*vec3(1.,.95,.9)*clamp(dot(face,towardsSun),0.,1.));
  }
  if(any(isnan(outgoingLight)))outgoingLight=.4*diffuseColor.rgb;
  #include <opaque_fragment>`,
  )}`
  }
  if (style.lift) (m.defines ??= {}).DRIFT = 1
  return m
}

const stone: Style = {
  key: 'rock',
  snow: true,
  lift: true,
  soak: 0.34,
  look: `
  // Smooth pale stone in beds, blushing where the sun has been longest.
  float lay=site.y+.045*site.x-.03*site.z;
  float bed=texture2D(grain,vec2(site.x*.013+site.z*.009,lay*.57)).g;
  float fine=texture2D(grain,vec2(site.x*.05-site.z*.037,lay*2.3+.06*speck.r)).r;
  float upward=smoothstep(.6,.95,flat_.y);
  vec3 pale=mix(vec3(.38,.29,.36),vec3(.66,.52,.47),smoothstep(.3,.7,bed));
  pale=mix(pale,vec3(.47,.33,.39),.65*smoothstep(.52,.72,fine)*(1.-upward));
  // Where people have lived the stone is level, swept and nearly plain.
  pale=mix(pale,vec3(.80,.70,.63)*(.97+.12*(broad.g-.5)),.92*upward);
  pale*=.92+mix(.22,.07,upward)*(speck.r-.5)+mix(.30,.06,upward)*(broad.g-.5);
  // Lichen keeps to the dry shoulders.
  float crust=smoothstep(.62,.7,.62*broad.r+.44*texture2D(grain,site.xz*.47).r)*smoothstep(1.,1.7,site.y)*smoothstep(.3,.6,flat_.y)*(1.-smoothstep(.8,.97,flat_.y));
  float spots=smoothstep(.5,.62,texture2D(grain,site.xz*1.9+site.y).r);
  pale=mix(pale,mix(vec3(.74,.50,.20),vec3(.55,.60,.44),smoothstep(.42,.58,broad.g)),crust*spots*.8);
  // The sea has drawn its line round every rock.
  float tide=1.-smoothstep(.26,.5+.2*(speck.r-.5)+.2*(broad.r-.5),site.y);
  float weed=(1.-smoothstep(.03,.2+.1*speck.g,site.y))*smoothstep(.35,.6,broad.g+.3*(speck.r-.5));
  pale*=mix(vec3(1.),vec3(.42,.40,.47),tide);
  pale=mix(pale,vec3(.10,.12,.05),weed*.85);
  // In fog the bare rock is the dark that everything else stands out from.
  diffuseColor.rgb=pale*(1.-.3*weather.w);
  roughnessFactor=mix(.72,.3,tide);
  normal=normalize(normal+(viewMatrix*vec4(speck.r-.5,0.,speck.g-.5,0.)).xyz*mix(.07,.025,upward));`,
}
const ordinary = (key: string, soak: number): Style => ({ key, soak, snow: true })

// Called once for every material of the model file.
export function finish(m: T.MeshStandardMaterial) {
  const { name } = m
  if (name === 'Rock') weathered(m, stone)
  else if (name === 'Ashlar') weathered(m, ordinary('ashlar', 0.3))
  else if (name === 'Brick') weathered(m, ordinary('brick', 0.42))
  else if (name === 'Carved') weathered(m, ordinary('carved', 0.4))
  else if (name === 'Paint' || name === 'Rope' || name === 'Tile') weathered(m, ordinary('paint', 0.15))
  else if (name === 'Leaf' || name === 'Petal') {
    m.side = T.DoubleSide
    weathered(m, ordinary('leaf', 0.1))
  }
  if (name === 'Lens') {
    m.transparent = true
    m.opacity = 0.36
    m.depthWrite = false
  }
  m.envMapIntensity = name === 'Lens' ? 2 : 0.8
}
