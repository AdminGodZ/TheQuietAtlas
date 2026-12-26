import * as T from 'three'

// What a giant does to the island, told to every shader at once: the ground
// jumps and carries a wave outwards, leaves are blown aside, and a shadow lies
// on the ground before anything has arrived. Because all copies of the island
// are drawn with the same shaders, the model on the table shakes with it.
export const rings = 11
// Lamps of the evening: the lighthouse, the workshop, its stove, the keeper, the boat, and the
// model itself, which shines at the tortoise.
export const lamps = 6
export const stir = {
  // Where something has just come down, and how many seconds ago.
  shock: { value: new T.Vector4(0, 0, 0, 99) },
  force: { value: 0 },
  // The time for leaves, and the wind below something that hangs over them.
  breeze: { value: 0 },
  squall: { value: 0 },
  // The shadow that arrives first: its middle, the height below which it falls, how dark it is.
  loom: { value: new T.Vector4(0, 0, 0, 0) },
  // Half its length and width without the round corners, and how it is turned.
  loomSize: { value: new T.Vector4(1, 1, 1, 0) },
  // The size of its corners and the softness of its edge.
  loomEdge: { value: new T.Vector2(1, 1) },
  // Rings of light on the ground: places for the thing in the hand.
  ring: { value: Array.from({ length: rings }, () => new T.Vector4()) },
  shine: { value: new Float32Array(rings) },
  marking: { value: 0 },
  // From noon at 0 to the evening at 1.
  dusk: { value: 0 },
  // Where the lamps hang and how far they reach, and their colour.
  lamp: { value: Array.from({ length: lamps }, () => new T.Vector4(0, 0, 0, 1)) },
  glow: { value: Array.from({ length: lamps }, () => new T.Vector3()) },
  // The beam of the lighthouse: where it points and how bright it is.
  beam: { value: new T.Vector3(1, 0, 0) },
  // How far from the lighthouse the windows are lit already.
  waking: { value: 0 },
  // The boat under way, its heading, and the white water behind it.
  trail: { value: new T.Vector4(0, 0, 0, 1) },
  trailing: { value: 0 },
}

// Seconds the wave needs for one metre.
const pace = 0.05
export const tremor = `
uniform vec4 shock;uniform float force,breeze,squall;uniform vec4 loom;
float jolt(vec3 p){
 float d=distance(p.xz,shock.xz),w=shock.w-d*${pace};
 return w<=0.?0.:force*.12*exp(-d*.12)*exp(-w*5.5)*sin(w*24.);
}
vec3 sway(vec3 p){
 float a=sin(breeze*1.1+p.x*.9+p.z*.7)+.5*sin(breeze*2.3+p.x*2.1-p.z*1.7);
 vec3 o=vec3(a,.4*sin(breeze*1.7+p.z*1.3+p.y*2.),.6*a)*.022;
 vec2 out1=p.xz-shock.xz,out2=p.xz-loom.xy;
 float d=length(out1),w=shock.w-d*${pace};
 if(w>0.)o.xz+=out1/max(d,.1)*force*.42*exp(-d*.075)*exp(-w*1.9)*(1.-exp(-w*26.))*cos(w*10.);
 float e=length(out2);
 o.xz+=out2/max(e,.1)*squall*.3*exp(-e*e*.022)*(1.+.35*sin(breeze*19.+p.x*5.+p.y*3.));
 return o;
}
`
export const touched = `
uniform vec4 loom,loomSize;uniform vec2 loomEdge;
uniform vec4 ring[${rings}];uniform float shine[${rings}];uniform float marking,dusk;
uniform vec4 lamp[${lamps}];uniform vec3 glow[${lamps}];uniform vec3 beam;uniform float waking;
float looming(vec3 p){
 if(p.y>loom.z)return 0.;
 vec2 q=p.xz-loom.xy;
 q=vec2(q.x*loomSize.z-q.y*loomSize.w,q.x*loomSize.w+q.y*loomSize.z);
 vec2 a=abs(q)-loomSize.xy;
 float d=length(max(a,0.))+min(max(a.x,a.y),0.)-loomEdge.x;
 return loom.w*smoothstep(loomEdge.y,-.5*loomEdge.y,d);
}
// Warm light of the evening on a surface that looks along n.
vec3 lamplight(vec3 p,vec3 n){
 vec3 sum=vec3(0.);
 for(int i=0;i<${lamps};i++){
  vec3 d=lamp[i].xyz-p;
  float r=length(d),f=max(0.,1.-r/lamp[i].w);
  sum+=glow[i]*f*f*(.25+.75*max(0.,dot(n,d/max(r,.01))));
 }
 vec3 d=lamp[0].xyz-p;
 vec2 q=-d.xz;
 float r=max(.1,length(q)),wide=abs(dot(q/r,beam.xy));
 float lit=smoothstep(.955,.997,wide)*smoothstep(1.,5.,r)*exp(-r*.045);
 return sum+beam.z*vec3(1.,.72,.36)*lit*(.3+.7*max(0.,dot(n,normalize(d))));
}
vec3 marks(vec3 p,vec3 light){
 for(int i=0;i<${rings};i++){
  float s=shine[i];
  if(s<=0.)continue;
  // The ring is where a ball around the place meets the ground, or a door.
  vec3 q=p-ring[i].xyz;
  float r=ring[i].w,d=length(q);
  // On the ground only, except at the lock, which is in a door.
  if(d>r*1.3||(i!=1&&abs(q.y)>.42*r))continue;
  float wide=r*.055+fwidth(d);
  float line=1.-smoothstep(wide*.5,wide*1.4,abs(d-r));
  float dark=1.-smoothstep(wide,wide*3.2,abs(d-r));
  float inside=smoothstep(r,r*.2,d);
  light*=1.-s*.34*dark;
  light+=s*vec3(1.3,.95,.42)*(line+.1*inside);
 }
 return light;
}
`

/** Something heavy comes down at a spot. */
export function thump(x: number, z: number, force: number) {
  stir.shock.value.set(x, 0, z, 0)
  stir.force.value = force
}
/** The shadow of a thing over the ground. "high" is its height, which makes the edge soft. */
export function shadow(
  x: number,
  z: number,
  top: number,
  dark: number,
  [long, wide, corner]: readonly [number, number, number],
  yaw: number,
  high: number,
) {
  stir.loom.value.set(x, z, top, dark)
  stir.loomSize.value.set(long - corner, wide - corner, Math.cos(yaw), Math.sin(yaw))
  stir.loomEdge.value.set(corner, 0.12 + 0.16 * high)
}
export function calm() {
  stir.shock.value.w = 99
  stir.force.value = stir.squall.value = stir.loom.value.w = stir.marking.value = 0
  stir.shine.value.fill(0)
}
export function stirring(dt: number, still: boolean) {
  const { shock, force, breeze, shine, marking } = stir
  if (!still) breeze.value += dt
  shock.value.w += dt
  if (shock.value.w > 4) force.value = 0
  marking.value = shine.value.some((s) => s > 0) ? 1 : 0
}
