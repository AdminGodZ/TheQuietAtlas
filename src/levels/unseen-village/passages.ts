import site from './layout.json' with { type: 'json' }

// The covered ways through the village: under the gatehouse, through the
// arcade of the blue house and up the walled stair. Nobody sees their walls,
// but in fog there is light inside, and it falls on floor, side and vault.
// All of this is worked out along the line of sight, so it has real depth.
interface Way {
  at: number[]
  turn: number
  // Half its width, and the crown of its arch above the origin.
  wide: number
  crown: number
  // The two mouths, the front one first.
  mouths: [number, number]
  // The height of the floor at the front, and how both floor and vault climb.
  floor: number
  climb: [number, number]
}
const house = (id: string) => site.houses.find((h) => h.id === id)!
const gate = house('Gatehouse'),
  blue = house('Cobalt')
const flat: [number, number] = [0, 0]
const covered: Way[] = [
  { ...gate, wide: 0.53, crown: 1.8, mouths: [1.52, -1.52], floor: -0.33, climb: [0.274, 0] },
  {
    at: [3.05, 0, 0],
    turn: 0,
    wide: 0.48,
    crown: 3.46,
    mouths: [-1.1, -2.57],
    floor: 1.9,
    climb: [0.68, 0.68],
  },
  { ...along(blue, 0.78, 0), wide: 0.43, crown: 1.7, mouths: [1.52, -1.52], floor: 0.02, climb: flat },
  { ...along(blue, 0, 0.72), wide: 0.47, crown: 1.58, mouths: [1.32, 0.3], floor: 0.02, climb: flat },
  { ...along(blue, 0, -0.62), wide: 0.47, crown: 1.58, mouths: [1.32, 0.3], floor: 0.02, climb: flat },
]
// A way that leaves a house through its front or, with "side", to the right.
function along(h: { at: number[]; turn: number }, x: number, side: number) {
  const { at, turn } = h
  const z = -side
  const c = Math.cos(turn),
    s = Math.sin(turn)
  return {
    at: [at[0]! + c * x + s * z, at[1]!, at[2]! - s * x + c * z],
    turn: side ? turn + Math.PI / 2 : turn,
  }
}
const n = (v: number) => v.toFixed(4)
const list = (kind: string, pick: (w: Way) => number[]) =>
  `${kind}[${covered.length}](${covered.map((w) => `${kind}(${pick(w).map(n).join()})`).join()})`

export const passages = `
const vec4 stands[${covered.length}]=${list('vec4', (w) => [...w.at, w.turn])};
const vec4 form[${covered.length}]=${list('vec4', (w) => [w.wide, w.crown, ...w.mouths])};
const vec3 lie[${covered.length}]=${list('vec3', (w) => [w.floor, ...w.climb])};
vec3 turned(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x-s*v.z,v.y,s*v.x+c*v.z);}
struct Look{float at,mask,through;vec3 light;float cover;};
// What one sees who looks into the nearest open way.
Look passage(vec3 eye,vec3 ray,float end,float t){
  Look k=Look(1e4,0.,0.,vec3(0.),0.);
  for(int i=0;i<${covered.length};i++){
    vec3 o=turned(eye-stands[i].xyz,stands[i].w),d=turned(ray,stands[i].w);
    vec4 f=form[i];
    float w=f.x,near=d.z<0.?f.z:f.w,far=d.z<0.?f.w:f.z;
    float t0=(near-o.z)/d.z;
    if(t0<=0.||t0>end||t0>k.at)continue;
    vec3 m=o+d*t0;
    float spring=f.y-w+lie[i].z*(f.z-m.z);
    float room=w-length(vec2(m.x,max(0.,m.y-spring)));
    float mask=smoothstep(-.07,.11,room)*smoothstep(-.1,.03,m.y-lie[i].x-lie[i].y*(f.z-m.z));
    if(mask<=0.)continue;
    // Where the line of sight ends: floor, side, vault, or the other mouth.
    float t1=(far-o.z)/d.z;
    int face=3;
    float down=d.y+lie[i].y*d.z;
    float a=(lie[i].x+lie[i].y*(f.z-o.z)-o.y)/down;
    if(down<0.&&a>t0-.05&&a<t1){t1=a;face=0;}
    a=((d.x>0.?w:-w)-o.x)/d.x;
    if(a<t1&&o.y+d.y*a<f.y-w+lie[i].z*(f.z-o.z-d.z*a)){t1=max(a,t0);face=1;}
    vec2 q=vec2(o.x,o.y-(f.y-w+lie[i].z*(f.z-o.z))),v=vec2(d.x,d.y+lie[i].z*d.z);
    float A=dot(v,v),B=dot(q,v),C=dot(q,q)-w*w,D=B*B-A*C;
    if(D>0.){
      a=(-B+sqrt(D))/A;
      if(a<t1&&a>t0&&q.y+v.y*a>0.){t1=a;face=2;}
    }
    vec3 p=o+d*t1;
    float deep=clamp((p.z-near)/(far-near),0.,1.);
    float grit=textureLod(grain,p.xz*.09+p.y*.07,2.).r;
    // The light stands near the far end and reaches out along the walls.
    float reach=mix(.3,1.2,deep*deep)*(.88+.24*grit);
    float corner=smoothstep(0.,.3,w-abs(p.x));
    vec3 seen_;
    if(face==0)seen_=vec3(1.42,.66,.22)*reach*mix(.55,1.,corner)*mix(.8,1.,smoothstep(.0,.12,abs(fract(p.z/.27)-.5)));
    else if(face==1)seen_=(p.x*(stands[i].w>1.?-1.:1.)>0.?vec3(1.38,.66,.24):vec3(.46,.24,.27))*reach;
    else if(face==2)seen_=vec3(.62,.30,.22)*reach;
    else seen_=vec3(1.66,1.02,.50);
    // Fog drifts through it, slowly, from one mouth to the other.
    float middle=(t0+min(t1,end))*.5;
    vec3 h=o+d*middle;
    float wisp=textureLod(grain,vec2(h.z*.045+h.x*.03+t*.006,h.y*.05+float(i)*.3),2.).g;
    float air=1.-exp(-(min(t1,end)-t0)*mix(.1,.62,smoothstep(.3,.72,wisp)));
    float solid=step(end,t1-.12);
    k=Look(t0,mask,air,mix(mix(seen_,vec3(0.),solid),vec3(1.38,.80,.38),air),mix(1.,air,solid));
  }
  return k;
}
// The light that falls out onto the ground before a mouth.
float spilt(vec3 p){
  float sum=0.;
  for(int i=0;i<${covered.length};i++){
    vec3 q=turned(p-stands[i].xyz,stands[i].w);
    vec4 f=form[i];
    float out_=max(q.z-f.z,f.w-q.z);
    float ground=lie[i].x+lie[i].y*(f.z-clamp(q.z,f.w,f.z));
    sum+=exp(-1.5*max(0.,out_))*smoothstep(-.12,.1,out_)*smoothstep(f.x+.12+.45*out_,f.x*.3,abs(q.x))*smoothstep(.6,.15,abs(q.y-ground));
  }
  return min(1.,sum);
}`
