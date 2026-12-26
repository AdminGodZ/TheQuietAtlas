import * as T from 'three'
import { arches, behind, worlds, type Walk } from './rules.ts'
import { gates, side, facing, reach } from './gates.ts'
import site from './layout.json' with { type: 'json' }

// Which world is at a point? Every pixel answers that for itself: follow the
// line of sight from the eye, and change worlds with each arcade it passes
// through, just like somebody who walks. One drawing of the town is enough for
// all the pictures in all the windows, and a window inside a window is right
// as well.
const count = gates.length
// The five slices around the tower at the very end, in degrees. The island lies
// before the tower. Behind it the same five go on into the sky.
const degree = Math.PI / 180
const fan = { from: -49, slice: 21, back: 23, eye: 0.6 }

export const elsewhereCode = `
uniform vec4 gate[${count}],span[${count}],lens[${count}];
// Where each arcade leads from each world, for both stages.
uniform vec4 route[${(count * worlds * 2) / 4}];
// The world that falls out of an arch, and how far it reaches.
uniform vec2 spill[${count}];
uniform float here;
uniform vec4 tide;
uniform vec3 hub;
uniform float parted;
int leads(int i,int w,int stage){int k=i*${worlds}+w+(stage==1?${count * worlds}:0);return int(route[k>>2][k&3]);}
// The world at a point, a second one where two of them meet, and its share.
// "s" is the stage it belongs to: 0 where the peacock is, 1 where the tide has
// already carried it, -1 for whatever is only seen through an arch, and -2 when
// all the walls between the worlds are open. "e" is how far the tide has passed.
struct Place{int w;int o;float f;int s;float e;};
float rough(vec2 p);
// The sky waits until the tide has crossed the whole sea.
float lag=0.;
// How far a point is from the nearest of the four golden cuts.
float cut=9.;
int slice(vec3 p){
  vec2 d=p.xz-hub.xz;
  float far=length(d),a=atan(d.x,d.y);
  float b=(a-(${(fan.from * degree).toFixed(4)}))/${(fan.slice * degree).toFixed(4)};
  float wide=${(fan.slice * degree).toFixed(4)};
  float c=mod(a-(${(fan.eye - Math.PI).toFixed(4)})+3.14159265,6.2831853)-3.14159265;
  if(abs(c)<${(2.5 * fan.back * degree).toFixed(4)}){wide=${(fan.back * degree).toFixed(4)};b=2.5-c/wide;}
  b+=.012*rough(p.xz*.5);
  float k=clamp(round(b),1.,4.);
  cut=abs(b-k)*wide*far;
  return int(clamp(b,0.,4.99));
}
Place where(vec3 p){
  float w=here,o=here,f=0.;
  int stage=0;
  float e=-99.;
  if(parted>0.){
    // At the very end all five lie around the tower at once.
    e=parted-lag-length(p.xz-hub.xz)+.5*rough(p.xz*.4+p.y*.3);
    if(e>0.)return Place(slice(p),0,0.,-2,e);
  }
  if(tide.w>=0.){
    // It spreads like water: along the ground first, then up the walls.
    float d=tide.z-lag-length(p.xz-tide.xy)-.5*max(0.,p.y-hub.y+1.2)+.5*rough(p.xz*.4+p.y*.3)+.16*rough(p.xz*1.7-p.y*.9);
    e=max(e,d);
    if(d>0.){w=tide.w;stage=1;}
  }
  int from=stage;
  bool far=false;
  for(int i=0;i<${count};i++){
    vec4 g=gate[i],s=span[i],e=lens[i];
    float n=g.x*p.x+g.y*p.z-g.z;
    float u=g.y*p.x-g.x*p.z-g.w;
    float v=p.y-s.x;
    if(n*e.x<0.){
      float t=e.x/(e.x-n);
      u=mix(e.y,u,t);
      v=mix(e.z,v,t);
      float b=u/s.w+.5*e.w;
      if(b<0.||b>e.w||v<-.03)continue;
      float x=abs(fract(b)-.5)*s.w;
      if((v<s.z?x:length(vec2(x,v-s.z)))>s.y)continue;
      int next=leads(i,int(w),from);
      if(next>=0&&next!=int(w)){w=float(next);far=true;}
    }
    #ifndef WALKER
    else if(!far&&stage==0&&spill[i].x>=0.&&spill[i].y>.01){
      // Seen from outside, the other world falls out of the arch like light
      // through an open door, and lies on the ground in the shape of the arch.
      float away=abs(n)-.02;
      float b=u/s.w+.5*e.w;
      if(b<0.||b>e.w)continue;
      float x=abs(fract(b)-.5)*s.w;
      float h=v+.86*away/spill[i].y;
      float edge=s.y-(h<s.z?x:length(vec2(x,h-s.z)));
      edge+=.035*rough(p.xz*2.3+p.y);
      if(edge>0.){o=spill[i].x;f=smoothstep(0.,.05,edge);}
    }
    #endif
  }
  if(far){f=0.;stage=-1;}
  if(f>=1.){w=o;f=0.;}
  return Place(int(w),int(o),f,stage,e);
}
`

export function elsewhere() {
  const vectors = (n = count) => ({ value: Array.from({ length: n }, () => new T.Vector4()) })
  const put = (list: T.Vector4[], i: number, x: number) => list[i >> 2]!.setComponent(i & 3, x)
  const uniforms = {
    gate: vectors(),
    span: vectors(),
    lens: vectors(),
    route: vectors((count * worlds * 2) / 4),
    spill: { value: Array.from({ length: count }, () => new T.Vector2(-1, 1)) },
    // By the number of the arcade: the worlds in which it is walled up, as
    // bits, for both stages, and how brightly its gilded rib glows.
    shut: vectors((count * 2) / 4),
    ready: vectors(count / 4),
    here: { value: 0 },
    tide: { value: new T.Vector4(0, 0, 0, -1) },
    hub: { value: new T.Vector3(...site.tower) },
    parted: { value: 0 },
  }
  const order = gates.map((_, i) => i)
  const depth = new Array<number>(count).fill(0)
  let state: Walk,
    next: Walk | undefined,
    awake = 1
  const eye = new T.Vector3(NaN)
  // From the far side one looks back at the square where the peacock stands.
  // What lies ahead of it spills out towards the viewer instead.
  function lead(i: number, near: number, w: number, s: Walk) {
    const { a, b } = arches[i]!
    if ((s.at === a || s.at === b) && w === s.world && near !== s.at) return behind(i, s.at, w) < 0 ? -1 : w
    return behind(i, near, w)
  }
  function look() {
    for (let i = 0; i < count; i++) {
      const [x, , z] = gates[i]!.at
      depth[i] = (x - eye.x) ** 2 + (z - eye.z) ** 2
    }
    order.sort((i, j) => depth[i]! - depth[j]!)
    order.forEach((i, k) => {
      const { at, bays, pitch, half, spring } = gates[i]!
      const [nx, nz] = facing(i)
      uniforms.gate.value[k]!.set(nx, nz, nx * at[0] + nz * at[2], nz * at[0] - nx * at[2])
      uniforms.span.value[k]!.set(at[1], half, spring, pitch)
      uniforms.lens.value[k]!.set(
        reach(i, eye.x, eye.z),
        nz * eye.x - nx * eye.z - (nz * at[0] - nx * at[2]),
        eye.y - at[1],
        bays,
      )
      const near = side(i, eye.x, eye.z)
      ;[state, next ?? state].forEach((s, stage) => {
        let shut = 0
        for (let w = 0; w < worlds; w++) {
          const to = lead(i, near, w, s)
          put(uniforms.route.value, (stage * count + k) * worlds + w, to)
          if (to < 0) shut |= 1 << w
        }
        put(uniforms.shut.value, stage * count + i, shut)
      })
      const { a, b } = arches[i]!
      const beside = state.at === a || state.at === b
      const ahead = beside ? behind(i, state.at, state.world) : -1
      uniforms.spill.value[k]!.set(
        beside && near !== state.at && ahead !== state.world ? ahead : -1,
        Math.min(1, awake),
      )
      put(uniforms.ready.value, i, ahead < 0 ? 0 : awake)
    })
  }
  return {
    uniforms,
    // The arches fall asleep while nobody can choose one.
    wake(n: number) {
      if (awake === n) return
      awake = n
      eye.x = NaN
    },
    show(s: Walk) {
      state = s
      next = undefined
      uniforms.here.value = s.world
      uniforms.tide.value.w = -1
      eye.x = NaN
    },
    // Another world comes in through an arch, from this point on the ground.
    cross(to: Walk, x: number, z: number) {
      if (next) this.show(next)
      next = to
      uniforms.tide.value.set(x, z, 0, to.world)
      eye.x = NaN
    },
    flow(radius: number) {
      uniforms.tide.value.z = radius
    },
    get flowing() {
      return next !== undefined
    },
    draw(camera: T.Vector3) {
      if (eye.equals(camera)) return
      eye.copy(camera)
      look()
    },
    // The worlds that can be seen from where the camera is, as bits.
    seen() {
      if (uniforms.parted.value > 0) return 31
      let bits = (1 << state.world) | (1 << (next ?? state).world)
      for (const v of uniforms.route.value)
        for (let i = 0; i < 4; i++) if (v.getComponent(i) >= 0) bits |= 1 << v.getComponent(i)
      return bits
    },
  }
}
export type Elsewhere = ReturnType<typeof elsewhere>
// The same slices for whoever has to know them outside the picture.
export function slice(x: number, z: number) {
  const a = Math.atan2(x - site.tower[0]!, z - site.tower[2]!) / degree
  return Math.min(4, Math.max(0, Math.floor((a - fan.from) / fan.slice)))
}
