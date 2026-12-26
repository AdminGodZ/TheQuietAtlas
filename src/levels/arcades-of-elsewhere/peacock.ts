import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import type { Painter, Pose } from './paint'
import type { Shades } from './shade'

// The white peacock. Its body is one piece with ten joints. The train is a
// single feather, drawn a hundred times over: a shader lays them along the path
// the bird has walked, or raises them to a wheel.
const big = 1.95
// The train was drawn for a bird of 1.3 and grows with it.
const size = big / 1.3
const at = (x: number, y: number, z: number) => new T.Vector3(x, y, z).multiplyScalar(big)
// Where each joint sits in the resting bird, and the one it hangs on.
const rest: [T.Vector3, number][] = [
  [at(0, 0.5, 0), -1],
  [at(0, 0.66, 0.19), 0],
  [at(0, 0.86, 0.288), 1],
  [at(0, 1.07, 0.275), 2],
  [at(0.066, 0.5, 0), 0],
  [at(0.078, 0.275, -0.045), 4],
  [at(0.078, 0.03, 0.012), 5],
  [at(-0.066, 0.5, 0), 0],
  [at(-0.078, 0.275, -0.045), 7],
  [at(-0.078, 0.03, 0.012), 8],
]
const links = 14,
  link = 0.16

const limbs = `
uniform mat4 bones[10];
mat4 bone(float j){
  int a=int(j+.004);
  float f=max(0.,j-float(a));
  return f<.01?bones[a]:bones[a]*(1.-f)+bones[min(a+1,9)]*f;
}`
const bend = `
  mat4 joint=bones[0]*(1.-uv.y)+bone(uv.x)*uv.y;
  p=joint*p;
  n=mat3(joint)*n;`

const trailing = `
in vec4 own;
uniform vec3 spine[${links}];
uniform mat4 rump;
uniform float open;
vec3 line(float d){
  float f=clamp(d/${link},0.,${links - 2}.);
  int i=int(f);
  float t=f-float(i);
  vec3 a=spine[max(i-1,0)],b=spine[i],c=spine[min(i+1,${links - 1})];
  // A smooth curve through the middles of the links.
  return mix(mix(mix(a,b,.5),b,t),mix(b,mix(b,c,.5),t),t);
}
// A point of the train: so far from the root, so far to the side.
vec3 cloak(float d,float a,float rank){
  vec3 c=line(d),way=line(d+.04)-line(d-.04);
  vec3 side=normalize(vec3(-way.z,0.,way.x));
  float wide=mix(.085,.4,smoothstep(0.,1.35,d))*(1.-.28*rank);
  float drape=.15*smoothstep(-.05,.3,d)*exp(-d*1.4)+.012;
  vec3 low=c+side*sin(a*1.25)*wide*.92*${size.toFixed(3)};
  low.y+=(drape*(cos(a*1.75)-.55)+(.01+.07*rank)*smoothstep(0.,.25,d)*exp(-d*.5))*${size.toFixed(3)};
  if(open<=0.)return low;
  float turn=a*1.95;
  vec4 q=vec4(vec3(sin(turn)*(d+.04),cos(turn)*(d+.04),-.1-.16*d+.1*d*d+.05*rank)*${size.toFixed(3)},1.);
  return mix(low,(rump*q).xyz,open);
}`
const lay = `
  float near0=smoothstep(.85,.87,p.z);
  // The short ones on the back are small in every way, like scales.
  float full=1.3*mix(.4,1.,smoothstep(.1,1.1,own.z));
  float d=mix(p.z*own.z,own.z*.905+(p.z-.905)*full,near0);
  float a=own.x+(own.w-.5)*.05*p.z;
  vec3 o=cloak(d,a,own.y);
  vec3 t=normalize(cloak(d+.02,a,own.y)-o);
  vec3 s=cloak(d,a+.03,own.y)-o;
  s=normalize(s-t*dot(s,t));
  vec3 u=cross(s,t);
  // Darker towards its edges, where the next one lies over it, and near the
  // root, where they are all pressed together.
  dim=(1.-.25*smoothstep(.015,.085,abs(p.x))*(1.-near0))*mix(.88,1.,smoothstep(0.,.4,p.z))*(.88+.12*fract(own.w*7.));
  // Feathers in the same rank lie over each other like the slats of a fan.
  float lap=.003*own.w+.02*own.y;
  p.xyz=o+(s*p.x*full+u*(p.y*full+lap+p.x*.1))*${size.toFixed(3)};
  n=normalize(s*n.x+u*n.y-t*n.z*-1.);`

// The model keeps its points in a few bits and stretches them afterwards. A
// joint has to turn them in real metres.
function loosen(m: T.Mesh) {
  m.updateWorldMatrix(true, false)
  const from = m.geometry,
    to = new T.BufferGeometry()
  const p = new T.Vector3(),
    turn = new T.Matrix3().getNormalMatrix(m.matrixWorld)
  to.index = from.index
  for (const [k, a] of Object.entries(from.attributes)) {
    if (k !== 'position' && k !== 'normal') {
      to.setAttribute(k, a)
      continue
    }
    const plain = new Float32Array(a.count * 3)
    for (let i = 0; i < a.count; i++) {
      p.fromBufferAttribute(a, i)
      if (k === 'normal') p.applyMatrix3(turn).normalize()
      else p.applyMatrix4(m.matrixWorld)
      p.toArray(plain, i * 3)
    }
    to.setAttribute(k, new T.BufferAttribute(plain, 3))
  }
  return to
}

export function peacock(v: Visit, painter: Painter, shades: Shades, small = false) {
  const body = new T.Group()
  body.name = 'Peacock'
  const bones = rest.map(() => new T.Matrix4())
  const turns = rest.map(() => new T.Euler())
  const spine = Array.from({ length: links }, () => new T.Vector3())
  const rump = new T.Matrix4()
  const uniforms = {
    bones: { value: bones },
    spine: { value: spine },
    rump: { value: rump },
    open: { value: 0 },
  }
  const limb: Pose = { head: limbs, body: bend, uniforms }
  const fan: Pose = { head: trailing, body: lay, uniforms }
  const skin = painter.material('Feather', 1, { THIN: '.4', WALKER: 1, CLOSED: 1 }, limb)
  const silk = painter.material('Plumage', 1, { THIN: '.55', WALKER: 1 }, fan)
  const cast = (pose: Pose) =>
    new T.ShaderMaterial({
      glslVersion: T.GLSL3,
      uniforms,
      side: T.DoubleSide,
      vertexShader: `${pose.head}
void main(){vec4 p=vec4(position,1.);vec3 n=normal;float dim=1.;{${pose.body}}
gl_Position=projectionMatrix*viewMatrix*modelMatrix*p;}`,
      fragmentShader: 'out vec4 c;void main(){c=vec4(1.);}',
    })
  const dark = [cast(limb), cast(fan)] as const
  const twin = new T.Group()
  twin.matrixAutoUpdate = false
  shades.lively.add(twin)
  const made: T.BufferGeometry[] = []
  function dress(name: string) {
    const all: T.Mesh[] = []
    const whole = v.parts.piece(name)
    whole.traverse((m) => {
      if (!(m instanceof T.Mesh)) return
      const cut = loosen(m)
      made.push(cut)
      const mesh = new T.Mesh(cut, skin),
        shadow = new T.Mesh(cut, dark[0])
      mesh.name = name
      mesh.frustumCulled = shadow.frustumCulled = false
      twin.add(shadow)
      body.add(mesh)
      all.push(mesh, shadow)
    })
    whole.removeFromParent()
    return all
  }
  dress('Peacock')
  const cradle = dress('Cradle')

  // The eyes of a train sit like the seeds of a sunflower: each feather is a
  // little longer than the last one and a golden step further round. That
  // fills the closed train as evenly as the open wheel.
  const own: number[] = []
  const feathers = small ? 104 : 156
  for (let i = 0; i < feathers; i++) {
    const t = (i + 0.5) / feathers
    const a = ((i * 0.61803 + 0.23) % 1) * 2 - 1
    own.push(a, 1 - t, 0.15 + 1.81 * t ** 0.78 - 0.13 * a * a * t, (i * 0.7548) % 1)
  }
  let quill: T.BufferGeometry | undefined
  const one = v.parts.piece('Quill')
  one.traverse((m) => {
    if (m instanceof T.Mesh) made.push((quill = loosen(m)))
  })
  one.removeFromParent()
  const lace = new T.InstancedBufferGeometry()
  if (quill) {
    lace.index = quill.index
    for (const [k, a] of Object.entries(quill.attributes)) lace.setAttribute(k, a)
  }
  lace.setAttribute('own', new T.InstancedBufferAttribute(new Float32Array(own), 4))
  lace.instanceCount = own.length / 4
  const train = new T.Mesh(lace, silk),
    trainShadow = new T.Mesh(lace, dark[1])
  train.name = 'Train of feathers'
  train.frustumCulled = trainShadow.frustumCulled = false
  train.raycast = () => {}
  shades.lively.add(trainShadow)
  v.world.root.add(body, train)

  const m = new T.Matrix4(),
    p = new T.Vector3()
  function bow() {
    rest.forEach(([joint, parent], i) => {
      const own = bones[i]!
      own.makeRotationFromEuler(turns[i]!)
      own.premultiply(m.makeTranslation(joint)).multiply(m.makeTranslation(p.copy(joint).negate()))
      if (parent >= 0) own.premultiply(bones[parent]!)
    })
  }
  return {
    body,
    turns,
    uniforms,
    // Stand here, facing that way, with the train laid out straight behind.
    stand(world: number, x: number, y: number, z: number, turn: number, laden: boolean) {
      body.position.set(x, y, z)
      body.rotation.y = turn
      body.updateMatrixWorld(true)
      const fall = [0.75, 0.74, 0.665, 0.54, 0.39, 0.25, 0.145, 0.08, 0.045, 0.03]
      let out = -0.17 * 1.3
      spine.forEach((s, i) => {
        const high = fall[Math.min(i, fall.length - 1)]!
        if (i) out -= Math.sqrt(Math.max(0.004, link ** 2 - (fall[Math.min(i - 1, 9)]! - high) ** 2))
        s.set(0.05 * Math.sin(i * 0.3), high, out).multiplyScalar(size).applyMatrix4(body.matrixWorld)
      })
      rump.makeTranslation(0, 0.61 * big, -0.2 * big).premultiply(body.matrixWorld)
      skin.uniforms.worlds!.value = silk.uniforms.worlds!.value = 1 << world
      for (const m of cradle) m.visible = laden
      // One foot a little ahead, the breast up, the head turned to whoever looks.
      turns[4]!.set(-0.16, 0, 0)
      turns[5]!.set(0.12, 0, 0)
      turns[6]!.set(0.04, 0, 0)
      turns[7]!.set(0.14, 0, 0)
      turns[8]!.set(-0.1, 0, 0)
      turns[9]!.set(-0.04, 0, 0)
      turns[1]!.set(-0.06, -0.1, 0)
      turns[2]!.set(0.05, -0.18, -0.03)
      turns[3]!.set(0.04, -0.4, 0)
      bow()
      twin.matrix.copy(body.matrixWorld)
      twin.matrixWorldNeedsUpdate = true
      const middle = p.set(0, 1.12, -1.27).applyMatrix4(body.matrixWorld)
      shades.follow(world, middle, 2.9)
      shades.uniforms.moving.value.set(x, y + 0.45, z, 1)
      painter.shared.stand.value.set(middle.x, y, middle.z, 1)
    },
    dispose() {
      lace.dispose()
      for (const g of made) g.dispose()
      for (const d of dark) d.dispose()
    },
  }
}
export type Peacock = ReturnType<typeof peacock>
