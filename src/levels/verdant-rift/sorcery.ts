import * as T from 'three'
import { skyTime, noiseMap } from '../../world/materials'
import { sequence, sin } from '../../world/craft'
import { sky } from '../../world/isles/sky'
import { mist } from '../../world/isles/mist'
import { lamp } from '../../world/isles/shapes'
import type { Visit } from '../../world/isles/stage'
import map from './layout.json' with { type: 'json' }

// The quill has its own coordinates. Give each side a sweep of barbs,
// fading the individual lines out when a moving bird is too small.
function ravenFeather(m: T.MeshStandardMaterial) {
  m.roughness = 0.64
  m.customProgramCacheKey = () => 'raven-vane'
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec2 vane;\n' + s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvane=vec2(uv.x * 2. - 1., 1. - uv.y);',
    )
    s.fragmentShader = 'varying vec2 vane;\n' + s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float x = min(abs(vane.x), 1.), y = clamp(vane.y, 0., 1.);
      float sweep = y - .19*x + .082*x*x + .032*sin(7.*y + vane.x);
      float detail = 1.-smoothstep(.003,.023,fwidth(sweep));
      float barb = .51*sin(292.*sweep) + .32*sin(563.*sweep) + .17*sin(841.*sweep);
      float shaft = (1.-smoothstep(.018,.069,x))*(1.-y*y);
      vec3 eye = normalize(vViewPosition);
      float rim = 1.-clamp(dot(eye,normal),0.,1.);
      float sheen = .5+.5*cos(9.1*rim+1.47*normal.x+2.13*y);
      vec3 iridescence = mix(vec3(.043,.024,.095),vec3(.006,.091,.136),sheen);
      vec3 surface = outgoingLight*vec3(.81,.46,.81)+diffuseColor.rgb*.367;
      surface += iridescence*(.15+.72*rim+.26*y) + .034*shaft;
      surface *= (.64+.36*y) * (1.+.36*barb*detail-.27*x*x);
      outgoingLight = surface + vec3(.039,.086,.122)*smoothstep(.91,.999,x)*detail;
      #include <opaque_fragment>
      `,
    )
  }
}

function emerald(m: T.MeshStandardMaterial) {
  m.side = T.DoubleSide
  m.customProgramCacheKey = () => 'hart-emerald'
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 view = normalize(vViewPosition);
      vec3 ray = reflect(-view, normal);
      vec3 interior = refract(-view, normal, .59);
      float cut = .5+.5*sin(16.*interior.x-13.*interior.y);
      float strip = smoothstep(.72,.98,sin(12.*ray.x+5.6*ray.z));
      vec3 jade = mix(vec3(.004,.08,.069),vec3(.018,.91,.51),cut);
      outgoingLight = jade*(.5+diffuseColor.g) + .32*outgoingLight + strip*vec3(.69,1.15,.88);
      #include <opaque_fragment>
      `,
    )
  }
}

export function polish(m: T.MeshStandardMaterial) {
  const key = m.name
  if (key === 'Remex') return ravenFeather(m)
  if (key === 'Emerald') return emerald(m)
  if (key === 'Feather') {
    m.roughness = 0.69
    return
  }
  if (key === 'Iris') {
    m.emissive.setHex(0x052417)
    m.emissiveIntensity = 0.14
    return
  }
  if (key === 'Aurora' || key === 'Verdigris') m.emissiveIntensity = 0.81
  if (key === 'Lantern') m.emissiveIntensity = 0.753
  if (key === 'Stone') m.color.setRGB(1.367, 1.363, 1.411)
  const engraving = key === 'Spell',
    horn = key === 'Antler'
  if (
    !['Basalt', 'Orichalcum', 'Ebon', 'Silver'].includes(key) &&
    !engraving &&
    !horn
  )
    return
  m.customProgramCacheKey = () => 'rift-' + key
  m.onBeforeCompile = (s) => {
    s.uniforms.fume = { value: noiseMap }
    s.uniforms.bell = skyTime
    const vary = 'varying vec3 hand,site;\n'
    s.vertexShader =
      vary +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    hand=position; site=(modelMatrix*vec4(position,1.)).xyz;
 `,
      )
    s.fragmentShader =
      vary +
      'uniform sampler2D fume;uniform float bell;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec3 n=transformDirectionByInverseViewMatrix(normal,viewMatrix);
    vec3 e=normalize(cameraPosition-site);
    float edge=pow(1.-abs(clamp(dot(n,e),-1.,1.)),2.31);
    vec2 st=hand.xy+hand.z*vec2(.413,-.81);
    vec3 ch=texture2D(fume,st*.173).rgb;
    vec3 grit=texture2D(fume,st*3.17+ch.gg*.211).rgb;
    float wave=pow(clamp(dot(reflect(-e,n),normalize(vec3(-.481,.764,.813))),0.,1.),18.);
    vec3 light=normalize(vec3(.63,13.41,-2.28)-site);
    float k=max(0.,dot(n,light));
    outgoingLight*=.741+.216*grit.g+.243*ch.r;
    outgoingLight+=vec3(.031,.661,.219)*k*(.079+.253*edge)*smoothstep(-6.,4.,site.y);
    outgoingLight+=vec3(.169,.677,.469)*edge*(.093+.327*wave);
    ${
      horn
        ? `
       float glow = 0.54+0.46*sin(1.83*site.y-.94*bell+0.38*ch.g);
       float tip = smoothstep(15.,21.3,site.y);
       outgoingLight *= vec3(1.,.83,.87)*(.92+.15*grit.b);
       outgoingLight += vec3(.102,.548,.271)*tip*(.56+.56*glow+.33*edge);
    `
        : engraving
          ? `
       outgoingLight=diffuseColor.rgb*totalEmissiveRadiance*(1.393+.193*cos(bell+site.y)+.196*edge);
    `
          : `
       outgoingLight+=wave*vec3(.643,.653,.816)*(.227+.541*grit.r);
    `
    }
    #include <opaque_fragment>
 `,
      )
  }
}
export function enchant(v: Visit) {
  const { root } = v.world
  sky(
    root,
    {
      seed: 619,
      disk: [-0.638, 0.463, -0.829, 0.061],
      sun: [1.073, 1.237, 1.351],
      sky: [0x090d20, 0x1a3452, 0x65908b],
      land: [0x111832, 0x314861],
      hills: 1.733,
      stars: 0.001,
      clouds: 1.09,
      shore: 5.71,
    },
    storm,
  )
  const ground = mist(root, {
    origin: [0, 1, -0.711],
    count: 67,
    spread: [18.411, 0.786, 13.136],
    width: 11.617,
    height: 2.371,
    tint: 0x5ab69f,
    shade: 0x0a2f46,
    amount: 0.266,
    speed: 0.017,
    seed: 28,
  })
  const smoke = mist(root, {
    origin: [0, 11.13, -3.881],
    spread: [8.816, 5.217, 1.43],
    count: 26,
    width: 6.617,
    height: 5.62,
    tint: 0x57fd74,
    shade: 0x086537,
    amount: 0.196,
    speed: 0.068,
    lift: 3.242,
    seed: 821,
  })
  const flux = { value: 0 },
    blaze = { value: 0 },
    uniforms = { flux, blaze, t: { value: 0 }, cloud: { value: noiseMap } }
  const portal = new T.Mesh(
    new T.PlaneGeometry(22, 22),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: true,
      uniforms,
      vertexShader: `varying vec2 v;
 void main(){v=(uv-.5)*3.074;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
 uniform float flux,blaze,t;
 uniform sampler2D cloud;
 varying vec2 v;
 mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
 float turbulence(vec2 p){
 vec3 l=texture2D(cloud,p).rgb;
 vec3 h=texture2D(cloud,p*2.317+.116*l.rb).rgb;
 return .492*l.r+.261*l.g+.18*h.r+.113*h.g;
 }
 void main(){
  float d=length(v);
  if(d>1.063)discard;
  vec2 q=v*rot(t*.146+d*2.117);
  float a=turbulence(q*.894+.081*t);
  float b=turbulence((v*rot(-1.87*d-t*.213)+a*.343)*1.146-.027*t);
  float ripple=turbulence(q*2.917+vec2(a,b)*.177);
  float storm=.563*a+.417*b+.231*(ripple-.47);
  float band=d+.233*(storm-.41);
  float mantle=exp(-8.3*abs(band-.881));
  float ray=pow(clamp(1.-abs(ripple*.843+a*.467-.616)*1.997,0.,1.),12.);
  float trim=exp(-68.*abs(band-.931))+.477*exp(-151.*abs(d-.763+.031*b));
  float mouth=1.-smoothstep(.934,1.116,band);
  float charge=1.+flux*.817+blaze*.926;
  vec3 c=mix(vec3(.001,.014,.024),vec3(.006,.049,.027),storm*1.17);
  c+=vec3(.059,.481,.077)*pow(smoothstep(.277,.716,storm),2.)*(.241+.613*mantle);
  c+=vec3(.013,.513,.171)*(ray*.432+mantle*storm)*charge;
  c+=vec3(.337,1.33,.421)*trim*charge;
  c+=vec3(.591,.831,.267)*blaze*(.31+.713*ray);
  gl_FragColor=vec4(c,min(1.,mouth+mantle*.213)*(1.-smoothstep(1.19,1.42,d)));
  #include <colorspace_fragment>
 }`,
    }),
  )
  portal.raycast = () => {}
  portal.position.fromArray(map.gate)
  portal.position.z += 0.173
  portal.renderOrder = 1
  root.add(portal)
  // Twisting streamers fan out in depth from both sides of the breach.
  const ribbons = new T.InstancedBufferGeometry()
  const rib = new T.PlaneGeometry(1, 1, 84, 1)
  ribbons.setAttribute('position', rib.getAttribute('position'))
  ribbons.setAttribute('uv', rib.getAttribute('uv'))
  ribbons.setIndex(rib.index)
  ribbons.instanceCount = 24
  const data = Float32Array.from({ length: 96 }, sequence(565))
  ribbons.setAttribute('salt', new T.InstancedBufferAttribute(data, 4))
  const threads = new T.Mesh(
    ribbons,
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
 uniform float flux,blaze,t;
 attribute vec4 salt; varying vec2 v; varying float k;
 void main(){
  float u=uv.x;
  float a=salt.x*6.283+t*(.141+.224*salt.z)+u*(.82+.83*salt.x);
  v=uv;
  float f=sin(15.*u+salt.w*3.+t*1.611)+.57*cos(32.*u+.763*t+salt.x*19.);
  float radius=5.934+1.31*salt.y+2.797*u+.351*f+blaze*(u+.431);
  radius+=position.y*(.316+.743*salt.z)*sin(3.14159*u);
  k=(.807+.39*sin(t*1.742+salt.y*31.))*(1.+1.317*flux+blaze);
  vec3 p=vec3(radius*cos(a),radius*sin(a),1.157+1.617*cos(a*3.+salt.x*1.341)+f*.36);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
      fragmentShader: `varying vec2 v;varying float k;
 void main(){float u=abs(v.y-.5);
 float f=k*(.284*exp(-6.87*u)+.74*exp(-41.*u))*sin(v.x*3.14159);
 gl_FragColor=vec4(vec3(.183,1.,.384),f);
 #include <colorspace_fragment>
 }`,
    }),
  )
  threads.position.copy(portal.position)
  threads.raycast = () => {}
  threads.frustumCulled = false
  threads.renderOrder = 3
  root.add(threads)
  discharge(root, uniforms)
  const motes = new T.BufferGeometry()
  motes.setAttribute(
    'position',
    new T.Float32BufferAttribute(Float32Array.from({ length: 4950 }, sequence(4411)), 3),
  )
  const spirits = new T.Points(
    motes,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
  uniform float t,flux,blaze; varying vec2 ink;
  void main(){
   float u=fract(position.x+t*(.04+position.y*.054));
   float d=1.87+position.z*13.712;
   float a=6.283185*position.y+u*1.313+.18*sin(u*4.52+position.x*63.);
   vec3 pos=vec3(d*cos(a),.693+u*(15.+8.*position.z),.861+d*sin(a));
   vec4 eye=modelViewMatrix*vec4(pos,1.);
   ink=vec2(position.y,(.34+.574*position.x+.676*flux+blaze)*sin(3.14159*u)*smoothstep(1.,8.,-eye.z));
   gl_Position=projectionMatrix*eye;
   gl_PointSize=clamp((141.+86.*sin(3.*t+411.*position.y))/max(1.,-eye.z),1.,11.);
  }`,
      fragmentShader: `varying vec2 ink;void main(){
   float r=length(gl_PointCoord-.5);
   gl_FragColor=vec4(mix(vec3(.136,.963,.371),vec3(1.,.541,.144),step(.776,ink.x)),ink.y*(exp(-66.*r*r)+.181*exp(-12.*r*r)));
   #include <colorspace_fragment>
 }`,
    }),
  )
  spirits.frustumCulled = false
  spirits.renderOrder = 4
  root.add(spirits)
  const source = lamp(root, [0, 14.681, -1.681], 0x41ff79, 97, 15.117)
  const edge = lamp(root, [-1.637, 7.491, 3.137], 0x27ff86, 13, 9.14)
  const flame = lamp(root, [1.794, 5.371, -10.424], 0xffac4e, 23, 9.817)
  return (t: number, pulse: number, warm: boolean) => {
    const f = Math.min(1, v.celebration * 0.36)
    uniforms.t.value = t
    flux.value = pulse
    blaze.value = f
    ground(v.wind, 1 + 0.214 * f)
    smoke(v.wind, 1 + 0.337 * pulse)
    source.intensity = 73 + 12 * sin(t * 3.217) + 64 * pulse
    edge.intensity = 11 + 18 * pulse + 27 * f
    flame.intensity = warm ? 21 + sin(t * 7.391) * 2 : 0
  }
}

const storm = `
 void main(){
  vec3 n=normalize(site);
  float y=n.y,d=distance(n,direction);
  vec2 uv=n.xz/(.417+max(.016,y));
  vec2 flow=vec2(-time*.0053,time*.0021);
  float a=haze(uv*.524+flow);
  float b=haze(uv*1.426+.627*a+flow*1.51);
  float c=haze(uv*3.414+flow*1.761+b*.296);
  float f=.644*a+.379*b+.176*(c-.31);
  float roll=smoothstep(.217,.817,f);
  float halo=exp(-5.073*d);
  float low=1.-smoothstep(.02,.571,y);
  vec3 tint=mix(zenith,mid,.29+.571*low);
  tint+=mix(vec3(.007,.027,.071),vec3(.086,.208,.193),low)*roll;
  tint+=vec3(.017,.099,.104)*exp(-abs(f-.593)*12.)*smoothstep(.147,.873,b);
  tint=mix(edge,tint,smoothstep(.016,.191,y));
  tint+=disc*(halo*(.241+.311*roll)+.417*exp(-d*13.11));
  float dust=texture2D(cloud,n.xy*7.491).r;
  tint+=disc*(1.-smoothstep(radius-.002,radius+.001,d))*(.942-.383*roll+.651*dust);
  gl_FragColor=vec4(tint,1.);
  #include <colorspace_fragment>
 }`
// Charged filaments between the broken ring and the two roof finials.
// Noise bends the interior, while the ends stay pinned to the metal.
function discharge(root: T.Group, uniforms: Record<string, T.IUniform>) {
  const rib = new T.PlaneGeometry(1, 1, 96, 1)
  const web = new T.InstancedBufferGeometry()
  web.setAttribute('position', rib.getAttribute('position'))
  web.setAttribute('uv', rib.getAttribute('uv'))
  web.setIndex(rib.index)
  web.instanceCount = 10
  web.setAttribute(
    'strand',
    new T.InstancedBufferAttribute(new Float32Array(Array.from({ length: 10 }, (_, i) => i)), 1),
  )
  const silk = new T.Mesh(
    web,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      uniforms,
      vertexShader: `
 uniform float t,flux,blaze;
 uniform sampler2D cloud;
 attribute float strand;
 varying vec2 tex;
 varying float power;
 void main(){
  float s=mod(strand,2.)*2.-1.;
  float i=floor(.5*strand);
  float u=uv.x,m=sin(3.14159*u),a=1.175-.216*i;
  vec3 start=vec3(s*8.511*cos(a),13.416+8.511*sin(a),-3.38);
  vec3 end=vec3(10.431*s,23.901+s*1.072-.426*i,-2.433+s*1.691);
  vec3 p=mix(start,end,u);
  vec2 speed=vec2(t*.227+.08*cos(t*2.),strand*3.+t*.061);
  vec3 pat=texture2D(cloud,speed+vec2(u*1.231,0.)).rgb-.5;
  vec3 b=texture2D(cloud,speed*.634+vec2(u*3.417,0.)).rgb-.5;
  p+=vec3(pat.g+b.r,pat.r*1.874+.417*b.g,b.g+pat.r)*m*.967;
  p+=m*vec3(.123*s,1.412-i*.791,.773+.539*i);
  vec3 eye=normalize(cameraPosition-p),dir=normalize(end-start);
  p+=normalize(cross(dir,eye))*position.y*.417;
  power=(.174+.884*pow(.5+.5*cos(t*1.19+s+strand*1.133),4.)+.846*flux+blaze)*(.739-.068*i);
  tex=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
      fragmentShader: `
 varying vec2 tex;varying float power;
 void main(){
  float k=abs(tex.y-.5);
  float core=1.-smoothstep(.026,.088+fwidth(tex.y)*.317,k);
  vec3 c=mix(vec3(.036,.917,.253),vec3(.778,1.616,.847),core);
  gl_FragColor=vec4(c,power*(core+.537*exp(-8.73*k))*smoothstep(0.,.116,tex.x));
  #include <colorspace_fragment>
 }`,
    }),
  )
  silk.name = 'High current'
  silk.renderOrder = 4
  silk.raycast = () => {}
  silk.frustumCulled = false
  root.add(silk)
}
