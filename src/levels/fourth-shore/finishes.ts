import * as T from 'three'
import { material, type Look } from './body'
import { openings } from './places'
import { still } from './frame'
import { stones } from './stone'

// How each stuff of the garden looks. Corners bring their colour, and in the
// alpha channel one number that each stuff uses in its own way.
const { gate, window, apart, gateWide, windowWide } = openings
const opened = `
#ifdef BOX
if(nature.x>.5){
  vec3 q=here.xyz-core;
  q-=vec3(nature.z<.5,nature.z>.5&&nature.z<1.5,nature.z>1.5)*q;
  float high=here.w-(nature.x>1.5?${gate.toFixed(3)}:${window.toFixed(3)});
  if(nature.x>1.5){
    if(length(vec2(length(q)*2.,high))<${gateWide.toFixed(3)})discard;
  }else{
    vec3 o=(vec3(1.)-vec3(nature.z<.5,nature.z>.5&&nature.z<1.5,nature.z>1.5))*${apart.toFixed(3)};
    if(min(length(vec2(length(q-o)*2.,high)),length(vec2(length(q+o)*2.,high)))<${windowWide.toFixed(3)})discard;
  }
}
#endif`
// Smooth stone gives the void back.
const polish = (much: number) => `
  vec3 e=normalize(cameraPosition-abroad);
  vec3 n=inverseTransformDirection(normal,viewMatrix);
  float f=.03+.8*pow(1.-max(0.,dot(e,n)),4.5);
  outgoingLight+=pearl(reflect(-e,n))*f*${much.toFixed(2)}*(1.-roughnessFactor);`
const cut = (hole = ''): Look => ({
  hole,
  head: stones,
  body: `Stone s=stoneOf(nature.y,vec4(here.xyz*2.,here.w));
    diffuseColor.rgb=s.colour*min(vec3(1.25),vColor.rgb*1.08);roughnessFactor=s.rough;metalnessFactor=s.glint;
    // Rain and moss settle where a stone meets the ground.
    vec4 g=grit(vec4(here.xyz*2.,here.w),.34);
    float low=smoothstep(.34,.0,here.w+.32*(g.r-.5))*step(-.05,here.w);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.60,.66,.50),low*.75);
    lift=s.height;
    // While the island turns, light goes through the stone it is cutting.
    lamp+=s.colour*vec3(1.,.84,.66)*stir*.45*(.4+.6*g.g);`,
  relief: `normal=bump(normal,lift,1.);`,
  shine: polish(0.75),
})
const double = { side: T.DoubleSide }

export const finishes: Record<string, [Look, T.MeshStandardMaterialParameters?]> = {
  Planter: [cut()],
  Wall: [cut(opened)],
  Bed: [
    {
      body: `vec4 p=vec4(here.xyz*2.,here.w);
        vec4 a=grit(p,.9),b=grit(p,3.1);
        diffuseColor.rgb=vColor.rgb*(.55+.9*(a.g*.45+b.b*.55));
        roughnessFactor=1.;lift=(a.g*.5+b.b*.5)*.045;`,
      relief: `normal=bump(normal,lift,1.);`,
      // The tips of moss catch the light from behind.
      shine: `vec3 e=normalize(cameraPosition-abroad);
        vec3 n=inverseTransformDirection(normal,viewMatrix);
        outgoingLight+=diffuseColor.rgb*vec3(1.1,1.1,.7)*pow(1.-max(0.,dot(e,n)),2.5)*.7;`,
    },
  ],
  Snow: [
    {
      body: `vec4 p=vec4(here.xyz*2.,here.w);
        vec4 a=calm(p,.16,1.5),b=grit(p,6.),c=calm(p,.9,1.);
        diffuseColor.rgb=vColor.rgb*vec3(.95,.97,1.)*(.95+.1*a.r);
        roughnessFactor=.75;lift=a.g*.05+c.g*.006;
        lamp+=vec3(.75,.85,1.)*smoothstep(.80,.86,b.g)*.35;`,
      relief: `normal=bump(normal,lift,1.);`,
    },
  ],
  Bark: [
    {
      body: `vec4 a=grit(vec4(here.xyz*2.,here.w*.16),1.5),b=grit(vec4(here.xyz*2.,here.w*.5),.7);
        float ridge=smoothstep(.30,.62,a.g*.7+a.r*.3);
        diffuseColor.rgb=vColor.rgb*(.42+.95*ridge)*(.8+.4*b.r);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.26,.12),.55*smoothstep(.56,.72,b.g)*smoothstep(3.,.8,here.w));
        roughnessFactor=.95;lift=ridge*.035;`,
      relief: `normal=bump(normal,lift,1.);`,
    },
  ],
  Leaf: [
    {
      body: `vec4 a=grit(vec4(here.xyz*2.,here.w),1.1);
        diffuseColor.rgb=vColor.rgb*(.86+.3*a.r);roughnessFactor=.62;
        // Red leaves turn to wine in the blue light of the night.
        float red=smoothstep(.05,.40,vColor.r-max(vColor.g,1.25*vColor.b))*dark(here.z);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.045,.075)*(.30+.75*diffuseColor.r),red*.9);`,
      // Light comes through a leaf and takes its colour along.
      shine: `vec3 c=diffuseColor.rgb;
        outgoingLight+=c*c*vec3(1.25,1.05,.8)*vColor.a*.85;`,
    },
    double,
  ],
  Rock: [
    {
      body: `vec4 p=vec4(here.xyz*2.,here.w);
        vec4 a=grit(p,.35),b=grit(p,1.7);
        diffuseColor.rgb=vColor.rgb*(.5+.95*(a.g*.5+b.g*.5));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.60,.50),.5*smoothstep(.60,.70,a.b));
        roughnessFactor=.88;lift=(a.g+b.b)*.03;`,
      relief: `normal=bump(normal,lift,1.);`,
    },
  ],
  Granite: [
    {
      body: `vec4 p=vec4(mine*.9,here.w);
        vec4 a=grit(p,.4),b=grit(p,4.3);
        diffuseColor.rgb=vColor.rgb*(.66+.42*a.r)*(.80+.42*b.g);
        diffuseColor.rgb*=1.-.45*smoothstep(.62,.72,b.r);
        roughnessFactor=.8;lift=(b.g*.6+a.b*.4)*.012;
        // A lantern is cut from a darker stone than everything around it, and rain
        // has darkened its roof even more.
        float lantern=step(.01,glowing);
        diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.62,.61,.66),vec3(.34,.35,.42),smoothstep(1.42,1.62,mine.y)),lantern);
        // The chamber warms the stone around it from within.
        float near=exp(-pow(abs(mine.y-1.29)/.34,2.)*1.4);
        lamp+=vec3(.42,.19,.06)*glowing*near;`,
      relief: `normal=bump(normal,lift,1.);`,
    },
  ],
  Alabaster: [
    {
      body: `vec4 a=grit(vec4(mine,mine.y),.55),b=grit(vec4(mine,mine.y)+vec4(0.,.02,0.,.03)*time,.2);
        float cloud=.72+.55*a.r;
        float h=abs(mine.y-1.27)/.24;
        // It breathes, as if something inside were asleep.
        float breath=.94+.06*sin(time*.9+core.x*3.+core.y*5.)+.10*(b.g-.5);
        diffuseColor.rgb=vec3(.9,.72,.5);roughnessFactor=.45;
        lamp+=mix(vec3(3.0,1.45,.50),vec3(1.9,.62,.14),smoothstep(.1,1.,h))*cloud*glowing*breath;`,
    },
  ],
  Brass: [
    {
      body: `vec4 a=grit(vec4(here.xyz*2.,here.w),1.3);
        diffuseColor.rgb=vColor.rgb*(.72+.5*a.r);
        metalnessFactor=.85;roughnessFactor=.22+.25*a.g;
        lamp+=vColor.rgb*vec3(1.,.6,.3)*stir*.5;`,
    },
    { envMapIntensity: 1.7 },
  ],
  Nacre: [
    {
      body: `vec4 a=grit(vec4(here.xyz*2.,here.w),.45);
        vec3 e=normalize(cameraPosition-abroad);
        vec3 n=inverseTransformDirection(normalize(vNormal),viewMatrix);
        float t=dot(e,n);
        vec3 sheen=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+a.r*1.7+t*1.5));
        diffuseColor.rgb=vColor.rgb*mix(vec3(.93),.66+.55*sheen,.62);
        roughnessFactor=.18;metalnessFactor=.12;
        // Petals under a lantern that has come home.
        lamp+=vColor.rgb*vec3(1.35,.66,.22)*glowing*(.85+.15*sin(time*.9));`,
      shine: polish(1.1),
    },
    { envMapIntensity: 1.3 },
  ],
  Geode: [
    {
      body: `vec4 p=vec4(here.xyz*2.,here.w);
        vec4 a=grit(p,1.2);
        diffuseColor.rgb=vColor.rgb*(.8+.4*a.r);roughnessFactor=.28;
        lamp+=vColor.rgb*vec3(1.,.8,.7)*.4*stir;`,
      shine: polish(0.5),
    },
    double,
  ],
  Crystal: [
    {
      body: `vec4 a=grit(vec4(here.xyz*2.,here.w),2.1);
        vec3 e=normalize(cameraPosition-abroad);
        vec3 n=inverseTransformDirection(normalize(vNormal),viewMatrix);
        float edge=pow(1.-max(0.,dot(e,n)),2.);
        diffuseColor.rgb=vColor.rgb*(.7+.5*a.g);
        roughnessFactor=.07;metalnessFactor=0.;
        // Clear at the point, clouded at the root.
        lamp+=vColor.rgb*vColor.rgb*(.05+.40*vColor.a*edge+.8*stir)*vec3(1.08,.96,.94);`,
      shine: polish(1.3),
    },
    { ...double, envMapIntensity: 1.8, flatShading: false },
  ],
  Water: [still],
}

const made = new Map<string, T.Material>()
export const finish = (name: string, way: Look, key: string) => {
  const id = name + key
  let m = made.get(id)
  if (!m) {
    const [look, settings] = finishes[name]!
    m = material({ ...look, ...way }, settings)
    m.name = name
    made.set(id, m)
  }
  return m
}
