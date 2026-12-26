import * as T from 'three'
import type { Lighting } from '../../game/types'
import { sky } from '../../world/isles/sky'
import { noiseMap, skyTime } from '../../world/materials'
import site from './layout.json' with { type: 'json' }

// How much of each weather there is at the moment: sun, rain, snow and fog.
// Every surface of the island reads the same few numbers.
export const weather = { value: new T.Vector4(1, 0, 0, 0) }
// One for a weather that is coming, nothing for one that is going. Water runs
// down a wall when it comes and leaves the top of it first when it goes.
export const coming = { value: new T.Vector4(1, 1, 1, 1) }
export const water = {
  level: { value: site.canal.low },
  ice: { value: 0 },
}
export const clock = skyTime

// Where the sky glows, and where the light comes from when it is veiled.
const at = [-13.5, 11.2, 9.4] as const
export const towardsSun = new T.Vector3(...at).normalize()
// The bare sun stands low behind whoever looks at the island, so that the
// shadows of the village lie long and upright on the open sea behind it.
export const rays = new T.Vector3().setFromSphericalCoords(1, Math.PI / 2 - 0.33, -0.2)
const from = (d: T.Vector3) => d.toArray().map((v) => v * 34) as [number, number, number]
const sun = from(towardsSun)

// Four mornings.
const mornings: Lighting[] = [
  {
    key: [...from(rays), 6.2, 0xffd3a0],
    edge: [9, 8, -13, 1.1, 0xc9bcff],
    fill: [0.3, 0xd9ccff],
    sky: [0xcfd2ff, 0xe8c4c0, 0.92],
    fog: [0xd9cfe2, 0.0045],
    sea: [0x8f9cc4, 0xc3bcd8, 0x40331f],
    shafts: 0x2a2018,
    shadows: 0xe2daff,
    saturation: 1.18,
  },
  {
    key: [...sun, 1.5, 0xe5e9ff],
    edge: [9, 8, -13, 2.2, 0xc9dcff],
    fill: [0.3, 0xb9c6ea],
    sky: [0xa3b1da, 0x5c6484, 0.95],
    fog: [0x6c7698, 0.011],
    sea: [0x3f4c70, 0x6d7799, 0x18202e],
    shafts: 0x0a0c12,
    shadows: 0xd0dcff,
    saturation: 1.16,
  },
  {
    key: [...sun, 4.3, 0xffe2c8],
    edge: [9, 8, -13, 1.9, 0xb0c8ff],
    fill: [0.24, 0xb8caff],
    sky: [0xa6bcff, 0x9aa2d0, 0.86],
    fog: [0x8c97c6, 0.007],
    sea: [0x4d62a0, 0x8390c4, 0x2a2a36],
    shafts: 0x10121c,
    shadows: 0xccd8ff,
    saturation: 1.14,
  },
  {
    key: [...sun, 3.2, 0xffcf9a],
    edge: [9, 8, -13, 1.5, 0xffdcc0],
    fill: [0.3, 0xcfc2f2],
    sky: [0xbdb4e2, 0x8d7f9f, 0.9],
    fog: [0x8f86ac, 0.008],
    sea: [0x4a4d78, 0x7d7499, 0x30241c],
    shafts: 0x241a12,
    shadows: 0xd8ceff,
    saturation: 1.14,
  },
]
export const light = structuredClone(mornings[0]!)
light.extent = 18.5

const beam = new T.Vector3()
const a = new T.Color(),
  b = new T.Color()
function blend(pick: (l: Lighting) => number, colour = false) {
  const w = weather.value.toArray()
  if (!colour) return mornings.reduce((sum, l, i) => sum + pick(l) * w[i]!, 0)
  a.setRGB(0, 0, 0)
  mornings.forEach((l, i) => a.add(b.set(pick(l)).multiplyScalar(w[i]!)))
  return a.getHex()
}
export function lighting(): Lighting {
  beam.copy(towardsSun).lerp(rays, weather.value.x).setLength(34).toArray(light.key)
  light.key[3] = blend((l) => l.key[3])
  light.key[4] = blend((l) => l.key[4], true)
  light.edge[3] = blend((l) => l.edge[3])
  light.edge[4] = blend((l) => l.edge[4], true)
  light.fill = [blend((l) => l.fill[0]), blend((l) => l.fill[1], true)]
  light.sky = [blend((l) => l.sky[0], true), blend((l) => l.sky[1], true), blend((l) => l.sky[2])]
  light.fog = [blend((l) => l.fog[0], true), blend((l) => l.fog[1])]
  light.sea = [0, 1, 2].map((i) => blend((l) => l.sea[i]!, true)) as never
  light.shafts = blend((l) => l.shafts, true)
  light.shadows = blend((l) => l.shadows, true)
  light.saturation = blend((l) => l.saturation)
  return light
}

// The same sky for the dome, the sheen of wet walls and the water in the canal.
export const heavens = `
uniform vec4 weather;
uniform vec3 towardsSun;
vec3 heavens(vec3 d){
  float y=max(d.y,0.);
  float toward=max(0.,dot(normalize(vec3(d.x,max(d.y,.02),d.z)),towardsSun));
  float side=.5+.5*dot(normalize(d.xz+vec2(1e-4)),normalize(towardsSun.xz));
  // Mother of pearl: the blue shade of the earth, the rose belt above it, then
  // straw, pale green and at last blue.
  vec3 clear=mix(vec3(.74,.64,.88),vec3(1.10,.72,.74),smoothstep(-.02,.15,y));
  clear=mix(clear,vec3(1.12,.93,.74),smoothstep(.13,.32,y));
  clear=mix(clear,vec3(.62,.86,.92),smoothstep(.30,.56,y));
  clear=mix(clear,vec3(.30,.48,.88),smoothstep(.55,1.,y));
  clear=mix(clear,vec3(1.30,.96,.66),.6*side*side*smoothstep(.75,.0,y));
  clear+=vec3(1.,.66,.34)*(.4*pow(toward,6.)+.7*pow(toward,40.));
  vec3 wet=mix(mix(vec3(.17,.21,.34),vec3(.40,.43,.57),side),vec3(.10,.13,.25),smoothstep(.0,.7,y));
  wet+=vec3(.36,.36,.40)*pow(toward,3.);
  vec3 white=mix(mix(vec3(.23,.28,.55),vec3(.66,.52,.68),side*side),vec3(.13,.21,.50),smoothstep(.0,.62,y));
  white+=vec3(.6,.36,.26)*pow(toward,5.);
  vec3 dim=mix(mix(vec3(.11,.12,.27),vec3(.60,.40,.37),side*side),vec3(.10,.14,.34),smoothstep(.0,.6,y));
  dim+=vec3(.9,.55,.28)*pow(toward,5.);
  return clear*weather.x+wet*weather.y+white*weather.z+dim*weather.w;
}
`
export const shared = {
  weather,
  coming,
  towardsSun: { value: towardsSun },
  grain: { value: noiseMap },
  clock,
  level: water.level,
  ice: water.ice,
}

// Sky and sea are one shell of light. Nothing marks where they meet.
export function shell(root: T.Group, bending: string, uniforms: Record<string, T.IUniform>) {
  sky(
    root,
    {
      seed: 5,
      disk: [...towardsSun.toArray(), 0.02] as never,
      sun: [1, 0.8, 0.6],
      sky: [0, 0, 0],
      land: [0, 0],
      hills: 0,
      stars: 0,
      clouds: 0,
    },
    `
  ${heavens}
  void main(){
    vec3 n=normalize(site);
    float y=n.y;
    float a=atan(n.x,-n.z)/6.2831853;
    vec3 col=heavens(vec3(n.x,abs(y),n.z));
    // Long thin clouds, mother of pearl in the sun and torn in the rain.
    vec2 p=vec2(a*3.,y*3.4)+vec2(.0009*time,0.);
    float one=haze(p*vec2(1.,2.2)+.2);
    float two=haze(p*vec2(2.,7.)+.21*one);
    float band=smoothstep(.36,.78,.55*one+.5*two)*smoothstep(-.02,.16,y);
    vec3 pearl=.5+.5*cos(6.2831*(vec3(.0,.33,.67)+2.1*two+1.3*one+3.*y));
    vec3 lit=mix(vec3(1.05,.95,.98),vec3(.94,.86,1.02)+.16*pearl,.6);
    col=mix(col,lit*weather.x+vec3(.60,.64,.80)*weather.y+vec3(.84,.80,.98)*weather.z+col*weather.w,band*dot(weather,vec4(.42,.2,.25,.1)));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
  }`,
  )
  root.traverse((o) => {
    if (o.name !== 'Distant sky' || !(o instanceof T.Mesh)) return
    Object.assign((o.material as T.ShaderMaterial).uniforms, { weather, towardsSun: { value: towardsSun } })
  })

  // A skin of light over the whole sea. It carries what the weather does to
  // calm water, and far out it becomes the sky.
  const sheet = new T.Mesh(
    new T.RingGeometry(0.1, 51.97, 128, 24).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...shared, ...uniforms },
      vertexShader: `varying vec3 here;
void main(){here=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+vec3(0.,.045,0.),1.);}`,
      fragmentShader: `varying vec3 here;
uniform sampler2D grain;
uniform float clock;
${heavens}
${bending}
float rings(vec2 p,float size,float t){
  vec2 c=floor(p/size),f=fract(p/size)-.5;
  vec3 r=texture2D(grain,(c+.5)/512.*7.13).rgb;
  float k=texture2D(grain,(c+.5)/512.).b;
  float age=fract(t*(.5+.4*k)+k*7.);
  float d=length(f-(vec2(k,fract(k*31.7))-.5)*.5);
  float w=d-age*.42;
  return exp(-w*w*900.)*(1.-age)*(1.-age);
}
void main(){
  vec3 eye=cameraPosition-here;
  float range=length(eye);
  vec3 view=eye/range;
  float far=smoothstep(13.,44.,length(here.xz));
  vec3 up=heavens(reflect(-view,normalize(vec3(.012*sin(here.x*.7+clock*.3),1.,.012*cos(here.z*.9)))));
  vec2 p=here.xz;
  float slow=texture2D(grain,p*vec2(.013,.034)+.0016*clock).r;
  float fine=texture2D(grain,p*vec2(.041,.15)-.0024*clock).r;
  // Calm lanes lie between places where a breath of wind has roughened it.
  float lane=smoothstep(.40,.66,.72*slow+.3*fine);
  vec3 pearl=.5+.5*cos(6.2831*(vec3(0.,.33,.67)+1.4*slow+.6*fine+.02*p.x));
  vec3 col=up*mix(.92,1.05,lane)+weather.x*.035*(pearl-.5);
  float a=mix(.30,.46,lane);
  float close=1.-smoothstep(14.,30.,length(here.xz));
  float drop=close*(rings(p,.25,clock)+rings(p+3.7,.19,clock*1.1));
  col+=weather.y*drop*vec3(.22,.25,.32);
  a=max(a,weather.y*min(1.,drop)*.45);
  vec3 veil=vec3(0.);
  if(weather.x>.001){
    // The shadow of a whole village lies on the calm water behind it.
    veil=shadowed(vec3(here.x,.05,here.z),clock)*weather.x;
  }
  a=mix(a,1.,far);
  col=mix(col,heavens(vec3(-view.x,0.02,-view.z)),far*far);
  // Without the glare of the sky one looks a little way down into the sea.
  float dark=veil.x*(1.-.75*veil.y)*mix(.92,.74,smoothstep(18.,46.,length(here.xz)));
  col=mix(col,mix(vec3(.17,.23,.52),vec3(.30,.31,.60),.5*lane),dark);
  a=max(a,dark);
  float warm=.55*veil.x*veil.y+.5*veil.z;
  col+=vec3(1.,.62,.32)*warm;
  a=max(a,min(.8,warm));
  gl_FragColor=vec4(col,a);
  #include <colorspace_fragment>
}`,
    }),
  )
  sheet.name = 'Pearl sea'
  sheet.renderOrder = -2
  sheet.raycast = () => {}
  root.add(sheet)
}
