import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'
import { sky } from '../../world/isles/sky'
import { figures, type Voices } from './belly'
import { waters, type Plate } from './plate'

// The last hour of the day. The sky and the haze over the sea come from the
// same formula, so that the horizon is a breath and not a line.
// "dusk" turns it into the afterglow of the ending.
const heaven = `
uniform float dusk;
vec3 heaven(vec3 n,vec3 sunAt,vec3 glow,sampler2D cloud,float time){
  float y=max(n.y,0.);
  float d=distance(n,sunAt);
  float toward=clamp(.5+.5*dot(normalize(n.xz+1e-5),normalize(sunAt.xz)),0.,1.);
  // Between the rose of the horizon and the green above it lies a pale band.
  // Without it the two would meet in a dirty grey.
  vec3 low=mix(vec3(.86,.50,.36),vec3(1.30,.70,.27),pow(toward,2.2));
  vec3 pale=mix(vec3(.62,.60,.44),vec3(1.05,.72,.34),toward*toward);
  vec3 middle=mix(vec3(.13,.38,.38),vec3(.42,.47,.33),toward*toward);
  vec3 high=vec3(.012,.115,.135);
  if(dusk>0.){
    low=mix(low,mix(vec3(.60,.27,.33),vec3(1.50,.47,.17),pow(toward,1.7)),dusk);
    pale=mix(pale,mix(vec3(.45,.29,.42),vec3(1.12,.47,.33),toward*toward),dusk);
    middle=mix(middle,mix(vec3(.085,.15,.32),vec3(.40,.25,.40),toward*toward),dusk);
    high=mix(high,vec3(.010,.036,.125),dusk);
  }
  vec3 c=mix(low,pale,smoothstep(-.01,.085,y));
  c=mix(c,middle,smoothstep(.06,.24,y));
  c=mix(c,high,smoothstep(.17,.52,y));
  // Long thin streaks of cloud, lit from below.
  vec2 p=n.xz/(y+.16);
  p=vec2(p.x*.86+p.y*.5,p.y*.86-p.x*.5);
  float a=texture2D(cloud,p*vec2(.035,.115)+vec2(.0009*time,.13)).r;
  float b=texture2D(cloud,p*vec2(.11,.47)+.05*a+vec2(.0014*time,.4)).r;
  float wisp=smoothstep(.50,.80,.62*a+.46*b)*smoothstep(.015,.12,y)*(1.-smoothstep(.13,.36,y));
  c=mix(c,mix(mix(vec3(.62,.40,.27),vec3(.55,.24,.32),dusk),mix(vec3(1.25,.74,.36),vec3(1.55,.50,.28),dusk),toward),wisp*.62);
  c+=glow*(.4*exp(-5.2*d)+.5*exp(-13.*d));
  return c;
}
`

export function evening(root: T.Group, towards: T.Vector3) {
  const glow = [2.3, 1.25, 0.5] as [number, number, number]
  sky(
    root,
    {
      seed: 417,
      disk: [...towards.toArray(), 0.03],
      sun: glow,
      sky: [0x0b3a42, 0x5c8f8a, 0xffc98a],
      land: [0x2d5a5a, 0x7f9f90],
      hills: 0,
      stars: 0,
      clouds: 0.7,
    },
    `${heaven}
    void main(){
      vec3 n=normalize(site);
      vec3 c=heaven(n,direction,disc,cloud,time);
      c+=disc*(1.-smoothstep(radius-.003,radius+.002,distance(n,direction)));
      if(dusk>.3){
        // The first stars.
        vec2 t=vec2(atan(n.x,-n.z)*114.,n.y*128.);
        vec3 seed=texture2D(cloud,(floor(t)+.5)/512.).rgb;
        vec2 off=fract(t)-.5;
        c+=vec3(.9,.86,.8)*smoothstep(.93,1.,seed.b)*exp(-34.*dot(off,off))*(.7+.3*sin(2.3*time+60.*seed.g))*smoothstep(.16,.42,n.y)*smoothstep(.3,1.,dusk);
      }
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  )
  // This island is long. Its horizon has to lie further out than usual.
  const dome = root.getObjectByName('Distant sky') as T.Mesh<T.BufferGeometry, T.ShaderMaterial>
  dome.scale.setScalar(1.58)
  const { uniforms } = dome.material
  const dusk = (uniforms.dusk = { value: 0 })
  const sunAt = uniforms.direction as T.IUniform<T.Vector3>,
    shine = uniforms.disc as T.IUniform<T.Vector3>
  const first = towards.clone()
  return {
    dusk,
    sunAt,
    glow: shine,
    // The sun one sees sinks into the sea. The light on the island comes from a
    // little higher, or there would be nothing but shadow.
    set(k: number) {
      dusk.value = k
      sunAt.value.set(first.x, first.y * (1 - 1.12 * k), first.z).normalize()
      shine.value.fromArray(glow).multiplyScalar(1 - 0.45 * k)
      shine.value.y *= 1 - 0.3 * k
      towards.set(first.x, first.y * (1 - 0.42 * k), first.z).normalize()
    },
  }
}
export type Evening = ReturnType<typeof evening>

// What the shared sea does not know: where the sun stands here, that the water
// ends in haze, and that the instrument hums into it.
export function shimmer(violin: T.Object3D, plate: Plate, voice: Voices, { dusk, sunAt, glow }: Evening) {
  const { left, right, far, near, reach } = waters
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    uniforms: {
      ...voice,
      shore: { value: plate.shore },
      cloud: { value: noiseMap },
      time: skyTime,
      sunAt,
      glow,
      dusk,
    },
    vertexShader: `varying vec3 site,abroad;
    void main(){
      site=position;
      vec4 w=modelMatrix*vec4(position,1.);
      abroad=w.xyz;
      vec4 near=viewMatrix*w;
      gl_Position=projectionMatrix*near;
      // The swell lifts the water by a few fingers. This skin always lies on top.
      near.z+=.055*length(near.xyz)/max(.2,cameraPosition.y);
      vec4 closer=projectionMatrix*near;
      gl_Position.z=closer.z/closer.w*gl_Position.w;
    }`,
    fragmentShader: `${figures}
    ${heaven}
    varying vec3 site,abroad;
    uniform sampler2D shore,cloud;
    uniform vec3 sunAt,glow;
    uniform float time;
    float bank(vec2 p){
      return texture2D(shore,(p-vec2(${left.toFixed(1)},${far.toFixed(1)}))/vec2(${(right - left).toFixed(1)},${(near - far).toFixed(1)})).r*${reach.toFixed(1)};
    }
    void main(){
      vec3 eye=cameraPosition-abroad;
      float range=length(eye);
      eye/=range;
      vec2 p=abroad.xz;
      vec2 a=texture2D(cloud,p*vec2(.071,.049)+vec2(.011,.006)*time).rg-.5;
      vec2 b=texture2D(cloud,p*vec2(.23,.171)-vec2(.013,.021)*time).gr-.5;
      vec2 c=texture2D(cloud,p*.77+vec2(.03,-.024)*time).ga-.5;
      vec2 ripple=a*.05+b*.055+c*.045;
      float body=bank(site.xz);
      vec2 step2=vec2(.12,0.);
      vec2 out2=vec2(bank(site.xz+step2)-body,bank(site.xz+step2.yx)-body)/.12;
      // Fine rings run out from the wood for as long as it sounds.
      float hum=exp(-1.15*body)*smoothstep(3.6,2.2,body)*step(.001,body);
      float ring=sin(body*21.-time*7.+2.*a.x);
      ripple+=out2*ring*hum*(.045+.25*pace.y);
      vec3 n=normalize(vec3(ripple.x,1.,ripple.y));
      vec3 h=normalize(sunAt+eye);
      float fine=mix(520.,90.,smoothstep(14.,60.,range));
      float glitter=pow(max(0.,dot(n,h)),fine);
      float path=pow(max(0.,dot(normalize(vec3(0.,1.,0.)*.9+n*.1),h)),26.);
      vec3 light=glow*(glitter*2.1+path*.05);
      light+=glow*.05*max(0.,dot(ripple,-normalize(sunAt.xz)))*hum*9.;
      float shade=.34*max(0.,dot(ripple,normalize(sunAt.xz)))*hum*9.;
      // A dark wet seam where the water climbs the wood, and a bright hair beside it.
      float seam=1.-smoothstep(.02,.16+.05*a.y,body);
      shade=max(shade,.5*seam*step(.0005,body));
      float lace=smoothstep(.028,.0,abs(body-.13-.12*b.x))*smoothstep(-.05,.22,a.y+c.x*.6);
      light+=vec3(.42,.30,.17)*.42*lace*step(.0005,body);
      float away=length(abroad.xz);
      // Haze gathers towards the horizon, whichever way one looks. The water
      // itself is round and ends at 84 metres.
      float high=cameraPosition.y/84.;
      float haze=max(smoothstep(52.,80.,away),1.-smoothstep(high*1.04,high+.16,eye.y));
      vec3 level=normalize(vec3(-eye.x,0.,-eye.z));
      // Far out the sea is nothing but a mirror of the sky just over the horizon.
      vec3 air=heaven(normalize(vec3(level.x,.004+(.95*eye.y+.05*ripple.x)*(1.-.94*haze*haze),level.z)),sunAt,glow,cloud,time)*mix(.86,1.,haze);
      // Cat's paws: a breath of wind that roughens the water here and there.
      float paws=smoothstep(.46,.72,texture2D(cloud,p*vec2(.013,.021)+vec2(.0031,.0017)*time).r);
      float streak=texture2D(cloud,p*vec2(.33,.93)+vec2(.02,.043)*time).g;
      light+=vec3(.006,.034,.031)*paws*smoothstep(.42,.8,streak);
      light*=1.-haze;
      gl_FragColor=vec4(mix(vec3(.004,.05,.052)*shade,air,haze)+light,0.);
      #include <colorspace_fragment>
      gl_FragColor.a=mix(shade,1.,haze);
    }`,
  })
  const g = new T.PlaneGeometry(178, 178, 48, 48).rotateX(-Math.PI / 2)
  // Far off, a finger's breadth is too little to keep two surfaces apart.
  const at = g.getAttribute('position')
  for (let i = 0; i < at.count; i++)
    at.setY(i, 0.012 + 0.0022 * Math.max(0, Math.hypot(at.getX(i), at.getZ(i)) - 17))
  const mesh = new T.Mesh(g, m)
  mesh.name = 'Shimmer'
  mesh.renderOrder = 2
  mesh.raycast = () => {}
  violin.add(mesh)
  return mesh
}
