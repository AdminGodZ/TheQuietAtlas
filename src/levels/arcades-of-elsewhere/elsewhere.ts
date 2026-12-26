import * as T from 'three'
import { arches, behind, type Walk } from './rules.ts'
import site from './layout.json' with { type: 'json' }

// Which world is at a point? Every pixel answers that for itself: follow the
// line of sight from the eye, and change worlds with each arcade it passes
// through, just like somebody who walks. One drawing of the town is enough for
// all the pictures in all the windows, and a window inside a window is right
// as well.
interface Gate {
  at: [number, number, number]
  axis: 'x' | 'z'
  bays: number
  pitch: number
  half: number
  spring: number
  top: number
}
// The rules say which arches are low.
export const gates = (site.gates as Gate[]).map((g, i) => (arches[i]!.low ? { ...g, ...site.low, top: g.top } : g))
const count = gates.length
const normal = (i: number): [number, number] => (gates[i]!.axis === 'x' ? [1, 0] : [0, 1])
const reach = (i: number, p: { x: number; z: number }) => {
  const [x, z] = normal(i),
    [a, , c] = gates[i]!.at
  return x * (p.x - a) + z * (p.z - c)
}
// The square on the positive side of an arcade.
const front = gates.map((_, i) => {
  const { a, b } = arches[i]!
  const middle = (n: number) => {
    const [x0, x1, z0, z1] = site.squares[n]!.box as [number, number, number, number]
    return { x: (x0 + x1) / 2, z: (z0 + z1) / 2 }
  }
  return reach(i, middle(a)) > reach(i, middle(b)) ? a : b
})

export const elsewhereCode = `
uniform vec4 gate[${count}],span[${count}],lens[${count}];
uniform float route[${count * 5}];
// The world that falls out of an arch, and how far it reaches.
uniform vec2 spill[${count}];
uniform float here;
uniform vec4 tide;
uniform vec3 hub;
uniform float parted;
// The world at a point, a second one where two of them meet, and its share.
// "s" is the stage it belongs to: 0 where the peacock is, 1 where the tide has
// already carried it, and -1 for whatever is only seen through an arch.
struct Place{int w;int o;float f;int s;float e;};
float rough(vec2 p);
// The sky waits until the tide has crossed the whole sea.
float lag=0.;
Place where(vec3 p){
  float w=here,o=here,f=0.;
  int stage=0;
  float e=-99.;
  if(tide.w>=0.){
    // It spreads like water: along the ground first, then up the walls.
    float d=tide.z-lag-length(p.xz-tide.xy)-.5*max(0.,p.y-hub.y+1.2)+.5*rough(p.xz*.4+p.y*.3)+.16*rough(p.xz*1.7-p.y*.9);
    e=d;
    if(d>0.){w=tide.w;stage=1;}
  }
  if(parted>0.){
    // At the very end all five lie around the tower like slices.
    float a=atan(p.x-hub.x,p.z-hub.z)/3.14159265+.5;
    float s=floor(clamp(a*5.,0.,4.99));
    if(length(p.xz-hub.xz)<parted){w=s;stage=-1;}
  }
  float start=w;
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
      float next=route[i*5+int(w)];
      if(next>=0.&&next!=w){w=next;far=true;}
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
  const vectors = () => ({ value: Array.from({ length: count }, () => new T.Vector4()) })
  const uniforms = {
    gate: vectors(),
    span: vectors(),
    lens: vectors(),
    route: { value: new Array<number>(count * 5).fill(-1) },
    spill: { value: Array.from({ length: count }, () => new T.Vector2(-1, 1)) },
    // By the number of the arcade, for the bricks and the gilded ribs.
    shut: { value: new Array<number>(count * 5).fill(0) },
    ready: { value: new Array<number>(count).fill(0) },
    here: { value: 0 },
    tide: { value: new T.Vector4(0, 0, 0, -1) },
    hub: { value: new T.Vector3(...site.tower) },
    parted: { value: 0 },
  }
  const order = gates.map((_, i) => i)
  const depth = new Array<number>(count).fill(0)
  let state: Walk
  const eye = new T.Vector3(NaN)
  function look() {
    for (let i = 0; i < count; i++) {
      const [x, , z] = gates[i]!.at
      depth[i] = (x - eye.x) ** 2 + (z - eye.z) ** 2
    }
    order.sort((i, j) => depth[i]! - depth[j]!)
    order.forEach((i, k) => {
      const { at, bays, pitch, half, spring } = gates[i]!
      const [nx, nz] = normal(i)
      const side = reach(i, eye)
      uniforms.gate.value[k]!.set(nx, nz, nx * at[0] + nz * at[2], nz * at[0] - nx * at[2])
      uniforms.span.value[k]!.set(at[1], half, spring, pitch)
      uniforms.lens.value[k]!.set(
        side,
        nz * eye.x - nx * eye.z - (nz * at[0] - nx * at[2]),
        eye.y - at[1],
        bays,
      )
      const { a, b } = arches[i]!
      const near = side > 0 ? front[i]! : a + b - front[i]!
      const beside = state.at === a || state.at === b
      for (let w = 0; w < 5; w++) {
        let next = behind(i, near, w)
        // From the far side one looks back at the square where the peacock
        // stands. What lies ahead of it spills out towards the viewer instead.
        if (beside && w === state.world && near !== state.at) next = behind(i, state.at, w) < 0 ? -1 : w
        uniforms.route.value[k * 5 + w] = next
        uniforms.shut.value[i * 5 + w] = next < 0 ? 1 : 0
      }
      const ahead = beside ? behind(i, state.at, state.world) : -1
      uniforms.spill.value[k]!.x = beside && near !== state.at && ahead !== state.world ? ahead : -1
      uniforms.ready.value[i] = ahead < 0 ? 0 : 1
    })
  }
  return {
    uniforms,
    show(s: Walk) {
      state = s
      uniforms.here.value = s.world
      eye.x = NaN
    },
    draw(camera: T.Vector3) {
      if (eye.equals(camera)) return
      eye.copy(camera)
      look()
    },
    // The worlds that can be seen from where the camera is, as bits.
    seen() {
      let bits = 1 << state.world
      for (const w of uniforms.route.value) if (w >= 0) bits |= 1 << w
      return bits
    },
  }
}
export type Elsewhere = ReturnType<typeof elsewhere>
