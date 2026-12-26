import * as T from 'three'
import type { Models } from '../../world/models'
import { skinOf } from '../../world/pelt'
import { skyTime } from '../../world/materials'
import { sunset } from './dusk'
import { steady } from './finishes'
import { single } from './spare'

const { sin, min, max } = Math
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const across = v(1),
  up = v(0, 1)
const turned = (axis: T.Vector3, angle: number) => new T.Quaternion().setFromAxisAngle(axis, angle)

// A limb grows along its own y. z is the side it closes towards.
const basis = new T.Matrix4()
function aimed(way: T.Vector3, closing: T.Vector3) {
  const y = way.clone().normalize()
  const x = y.clone().cross(closing).normalize()
  return new T.Quaternion().setFromRotationMatrix(basis.makeBasis(x, y, x.clone().cross(y)))
}

// How the animal holds itself. An arm is the way its four parts point: shoulder, blade,
// shin and foot. Ways are given for the left side and mirrored for the right.
export interface Stance {
  height: number
  // Pitch of the body and of the long chest, and how tightly the tail curls.
  body: number
  chest: number
  curl: number
  lean: number
  // The head nods and tilts on top of wherever it looks.
  nod: number
  tilt: number
  turn: number
  // In the air the legs are drawn up and the four petals on its back stand out like wings.
  tuck: number
  wings: number
  left: number[]
  right: number[]
}
const folded = [0.24, -0.78, 0.58, -0.17, 0.72, 0.7, -0.1, -0.93, 0.26, -0.12, -0.72, 0.62]
export const waiting: Stance = {
  height: 0.94,
  body: 0.16,
  chest: 0.92,
  curl: 0.3,
  lean: 0,
  nod: 0,
  tilt: 0,
  turn: 0,
  tuck: 0,
  wings: 0,
  left: folded,
  right: folded,
}
export function between(a: Stance, b: Stance, f: number): Stance {
  const mix = (p: number, q: number) => p + (q - p) * f
  const both = (p: number[], q: number[]) => p.map((n, i) => mix(n, q[i]!))
  return {
    height: mix(a.height, b.height),
    body: mix(a.body, b.body),
    chest: mix(a.chest, b.chest),
    curl: mix(a.curl, b.curl),
    lean: mix(a.lean, b.lean),
    nod: mix(a.nod, b.nod),
    tilt: mix(a.tilt, b.tilt),
    turn: mix(a.turn, b.turn),
    tuck: mix(a.tuck, b.tuck),
    wings: mix(a.wings, b.wings),
    left: both(a.left, b.left),
    right: both(a.right, b.right),
  }
}

const lengths = {
  coxa: 0.13,
  femur: 0.62,
  tibia: 0.62,
  armCoxa: 0.36,
  armFemur: 0.5,
  armTibia: 0.31,
  ring: 0.142,
}
// Where the four walking feet rest, seen from the middle of the animal.
const feet = [v(0.78, 0, 0.4), v(0.7, 0, -0.62)]
const hips = [v(0.085, -0.052, 0.075), v(0.085, -0.052, -0.115)]

const kinds: Record<string, number> = { Porcelain: 0, MantisPetal: 1, MantisEye: 2, MantisFace: 3 }

// Porcelain over pearl. The eye has no pupil of its own: it is dark wherever one
// looks straight into it, so it follows the player wherever they go.
function porcelain() {
  const m = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    shadowSide: T.BackSide,
    roughness: 0.34,
    envMapIntensity: 0.75,
  })
  m.name = 'Mantis'
  m.onBeforeCompile = (s) => {
    steady(s)
    Object.assign(s.uniforms, { clock: skyTime, setting: { value: sunset } })
    s.vertexShader =
      'attribute float kind;varying float vKind;varying vec3 vOwn;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind=kind;vOwn=position;')
    s.fragmentShader =
      `varying float vKind;varying vec3 vOwn;uniform vec3 setting;uniform float clock;
      float line(float d,float w){float e=fwidth(d);return (1.-smoothstep(w-e,w+e,abs(d)))*min(1.,2.*w/max(e,1e-5));}
      // A painted face: liner drawn out past the eyes, a parting of gold, a small dark mouth.
      vec3 made(vec3 c,vec3 p){
        float x=abs(p.x);
        vec3 axis=normalize(vec3(.6,.8,.1)),q=vec3(x,p.yz)-vec3(.182,.118,.05)-.022*axis;
        float high=dot(q,axis);
        float round_=length(vec2(length(q-high*axis)/.0875,high/.126));
        c=mix(c,vec3(.86,.3,.42),.62*(1.-smoothstep(1.,1.42,round_)));
        c=mix(c,vec3(.13,.012,.05),1.-smoothstep(1.055,1.085,round_));
        float sweep=p.y-(.112+1.35*(x-.052)*(x-.052)*6.);
        float flick=line(sweep-.012,.0034*smoothstep(.125,.06,x))*smoothstep(.03,.05,x)*smoothstep(.13,.1,x)*step(.07,p.z);
        c=mix(c,vec3(.2,.02,.07),flick);
        float front=smoothstep(.1,.125,p.z);
        float ridge=x-mix(.0125,.05,smoothstep(-.05,.085,p.y))-.006*smoothstep(-.03,-.06,p.y);
        c=mix(c,vec3(.62,.14,.24),.75*line(ridge,.0015+.0012*smoothstep(-.05,.05,p.y))*front*smoothstep(-.055,-.04,p.y)*smoothstep(.09,.05,p.y));
        c=mix(c,vec3(1.,.84,.82),.5*(1.-smoothstep(-.012,.0,ridge))*front*smoothstep(-.05,.02,p.y));
        c=mix(c,vec3(.93,.58,.2),line(x,.0021)*smoothstep(.066,.074,p.y)*smoothstep(.2,.19,p.y)*step(.03,p.z));
        float mouth=smoothstep(1.05,.85,length(vec2(x/mix(.004,.013,smoothstep(-.11,-.078,p.y)),(p.y+.088)/.02)));
        c=mix(c,vec3(.42,.02,.09),.92*mouth*front);
        c=mix(c,vec3(.62,.1,.2),line(p.y+.0465-3.*x*x,.0016)*smoothstep(.034,.026,x)*front);
        return c;
      }
      ` +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          if(vKind>2.5)diffuseColor.rgb=made(diffuseColor.rgb,vOwn);`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          'bool lens=vKind>1.5&&vKind<2.5,petal=vKind>.5&&vKind<1.5;float roughnessFactor=lens?.13:petal?.52:.27;',
        )
        .replace(
          '#include <opaque_fragment>',
          `
          vec3 eye=normalize(vViewPosition);
          float facing=clamp(dot(normal,eye),0.,1.);
          float rim=pow(1.-facing,2.4);
          vec3 own=diffuseColor.rgb;
          vec3 sun=normalize((viewMatrix*vec4(setting,0.)).xyz);
          float behind=max(0.,dot(-eye,sun)*.6+.4);
          vec3 star=normalize((viewMatrix*vec4(-.42,.62,.66,0.)).xyz);
          float glint=max(0.,dot(reflect(-eye,normal),star));
          if(lens){
            // Clear outside, wine red within. The one spot that looks back is black.
            vec3 deep=own*own*(.5+.9*rim);
            outgoingLight=outgoingLight*.36+deep*.62;
            float echo=smoothstep(.035,.0,abs(facing-.86));
            outgoingLight*=1.-.35*echo;
            float pupil=smoothstep(.925,.958,facing);
            outgoingLight=mix(outgoingLight,vec3(.012,.001,.006),pupil*.985);
            outgoingLight+=vec3(1.,.93,.9)*(3.*pow(glint,420.)+.5*pow(glint,40.)*(1.-pupil));
          }else{
            // A thin film over the glaze: rose where it faces us, sea green where it turns away.
            vec3 film=.5+.5*cos(6.2831*(vec3(.0,.36,.68)+facing*1.15+.35*normal.y));
            outgoingLight*=.7;
            outgoingLight+=own*film*(petal?.04+.12*rim:.05+.3*rim);
            outgoingLight+=own*rim*(.1+.2*behind);
            if(petal)outgoingLight+=own*own*vec3(1.,.74,.72)*(.1+.3*behind);
            else outgoingLight+=vec3(1.,.93,.88)*.5*pow(glint,90.);
            // The low sun draws its outline from behind.
            outgoingLight+=vec3(1.5,.78,.46)*pow(1.-facing,3.)*clamp(dot(normal,sun)+.45,0.,1.)*(.35+behind);
          }
          #include <opaque_fragment>`,
        )
  }
  m.customProgramCacheKey = () => 'mantis-porcelain'
  return m
}

export function mantis(models: Models, parent: T.Object3D) {
  const root = new T.Group()
  root.name = 'The mantis'
  parent.add(root)
  const store = new T.Group()
  const units = new Map<string, { g: T.BufferGeometry; kind: number }[]>()
  function unit(name: string) {
    let list = units.get(name)
    if (!list) {
      list = []
      const host = models.piece('Mt' + name, store),
        found = list
      host.position.set(0, 0, 0)
      host.updateMatrixWorld(true)
      host.traverse((o) => {
        if (o instanceof T.Mesh) found.push({ g: skinOf(o, host), kind: kinds[o.material.name] ?? 0 })
      })
      units.set(name, list)
    }
    return list
  }
  const bones: T.Bone[] = []
  const data = {
    position: [] as number[],
    normal: [] as number[],
    color: [] as number[],
    kind: [] as number[],
    bone: [] as number[],
    index: [] as number[],
  }
  // Every hard part of its shell hangs on a joint of its own.
  function part(name: string, side = 1) {
    const bone = new T.Bone()
    const id = bones.push(bone) - 1
    root.add(bone)
    for (const { g, kind } of unit(name)) {
      const at = g.getAttribute('position'),
        to = g.getAttribute('normal'),
        tone = g.getAttribute('color'),
        base = data.position.length / 3
      for (let i = 0; i < at.count; i++) {
        data.position.push(side * at.getX(i), at.getY(i), at.getZ(i))
        data.normal.push(side * to.getX(i), to.getY(i), to.getZ(i))
        data.color.push(tone.getX(i), tone.getY(i), tone.getZ(i))
        data.kind.push(kind)
        data.bone.push(id, 0, 0, 0)
      }
      const index = g.index!
      for (let i = 0; i < index.count; i += 3) {
        const [a, b, c] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
        data.index.push(base + a, base + (side > 0 ? b : c), base + (side > 0 ? c : b))
      }
    }
    return bone
  }
  const body = part('Body'),
    chest = part('Chest'),
    head = part('Head'),
    rings = Array.from({ length: 7 }, (_, i) => part('Ring' + i))
  const sides = [1, -1].map((side) => ({
    side,
    antenna: part('Antenna', side),
    pads: [part('PadB', side), part('PadA', side)],
    arm: (['ArmCoxa', 'ArmFemur', 'ArmTibia', 'ArmTarsus'] as const).map((n) => part(n, side)),
    legs: feet.map(() => (['Coxa', 'Femur', 'Tibia', 'Tarsus'] as const).map((n) => part(n, side))),
  }))
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(data.position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(data.normal, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(data.color, 3))
  g.setAttribute('kind', new T.Float32BufferAttribute(data.kind, 1))
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(data.bone, 4))
  g.setAttribute(
    'skinWeight',
    new T.Float32BufferAttribute(
      data.bone.map((_, i) => (i % 4 ? 0 : 1)),
      4,
    ),
  )
  g.setIndex(data.index)
  const shell = new T.SkinnedMesh(g, porcelain())
  shell.name = 'Mantis shell'
  shell.castShadow = shell.receiveShadow = true
  shell.frustumCulled = false
  shell.raycast = () => {}
  root.add(single(shell, 8, 30, [0.4, 0.07]))
  const skeleton = new T.Skeleton(
    bones,
    bones.map(() => new T.Matrix4()),
  )
  shell.bind(skeleton, new T.Matrix4())

  const set = (b: T.Object3D, at: T.Vector3, q: T.Quaternion) => {
    b.position.copy(at)
    b.quaternion.copy(q)
  }
  const gaze = v(),
    want = v(),
    neck = new T.Quaternion()
  let look = 0,
    nod = 0
  // The head turns to whoever watches it, or to whatever it watches, as far as a neck may turn.
  function regard(eye: T.Vector3, share: number) {
    gaze.copy(root.worldToLocal(want.copy(eye))).sub(head.position)
    const yaw = Math.atan2(gaze.x, gaze.z),
      flat = Math.hypot(gaze.x, gaze.z)
    look += (T.MathUtils.clamp(yaw, -1.25, 1.25) - look) * share
    nod += (T.MathUtils.clamp(-Math.atan2(gaze.y, flat), -0.6, 0.5) - nod) * share
  }
  function hold(s: Stance, time = 0) {
    const breath = sin(time * 1.1),
      sway = sin(time * 0.62) * 0.5 + sin(time * 0.27 + 1) * 0.5
    const Bp = v(s.lean + 0.022 * sway, s.height + 0.006 * breath, -0.04 + 0.012 * sin(time * 0.41))
    const Bq = turned(across, -s.body).premultiply(turned(v(0, 0, 1), -0.03 * sway))
    const on = (p: T.Vector3, q: T.Quaternion, x: number, y: number, z: number) =>
      v(x, y, z).applyQuaternion(q).add(p)
    set(body, Bp, Bq)
    const Cp = on(Bp, Bq, 0, 0.012, 0.165),
      Cq = Bq.clone().multiply(turned(across, -s.chest + 0.012 * breath))
    set(chest, Cp, Cq)
    neck.setFromEuler(new T.Euler(nod + 0.05 + s.nod, look + s.turn, s.tilt - 0.02 * sway, 'YXZ'))
    set(head, on(Cp, Cq, 0, 0.012, 0.5), neck)
    // The tail curls over itself, ring by ring.
    let at = on(Bp, Bq, 0, -0.004, -0.2)
    const q = Bq.clone().multiply(turned(across, -0.14))
    rings.forEach((ring, i) => {
      q.multiply(turned(across, s.curl * (0.45 + 0.13 * i) + 0.012 * breath))
      set(ring, at, q)
      at = on(at, q, 0, 0, -lengths.ring)
    })
    for (const { side, antenna, pads, arm, legs } of sides) {
      const own = ([x, y, z]: number[]) => v(side * x!, y, z)
      const feeler = turned(v(0, 0, 1), side * (-0.05 + 0.05 * sin(time * 1.9 + side))).multiply(
        turned(across, 0.1 * sin(time * 1.3 + side * 2)),
      )
      set(antenna, on(head.position, neck, side * 0.036, 0.086, 0.136), neck.clone().multiply(feeler))
      pads.forEach((pad, k) => {
        // Spread, they beat faster than the eye can follow.
        const beat = s.wings * (0.12 + 0.2 * s.tuck) * sin(time * 58 + 1.3 * k)
        const way = own([
          0.27 + 0.2 * k + s.wings * (1.25 - 0.1 * k),
          0.4 - 0.12 * k + s.wings * (0.35 - 0.5 * k) + beat,
          -1 + 0.35 * s.wings,
        ]).applyQuaternion(Bq)
        set(
          pad,
          on(Bp, Bq, side * (0.04 + 0.035 * k), 0.088 - 0.012 * k, 0.03 - 0.07 * k),
          aimed(way, own([(0.55 + 0.3 * k) * (1 - s.wings), 1, 0]).applyQuaternion(Bq)),
        )
      })
      // An arm: shoulder, blade, the shin that closes on it, and a small foot.
      let p = on(Cp, Cq, side * 0.092, -0.045, 0.31)
      const front = v(0, -0.35, 1)
      const held = side > 0 ? s.left : s.right
      const ways = [0, 3, 6, 9].map((i) => held.slice(i, i + 3))
      ways.forEach((way, k) => {
        const w = own(way).normalize()
        const closing =
          k === 2
            ? own(ways[1]!)
                .multiplyScalar(-1)
                .add(v(0, 0, -0.6))
            : front
        set(arm[k]!, p, aimed(w, closing))
        p = p.clone().addScaledVector(w, [lengths.armCoxa, lengths.armFemur, lengths.armTibia, 0][k]!)
      })
      legs.forEach((leg, k) => {
        const h = hips[k]!,
          hip = on(Bp, Bq, side * h.x, h.y, h.z),
          foot = v(side * feet[k]!.x, 0.022, feet[k]!.z)
        // Drawn up in a leap, they trail behind the body.
        if (s.tuck > 0)
          foot.lerp(v(side * (0.5 - 0.12 * k), s.height - 0.62 - 0.1 * k, k ? -0.95 : -0.12), s.tuck)
        const out = foot.clone().sub(hip).setY(0).normalize()
        const first = out
          .clone()
          .multiplyScalar(0.8)
          .add(v(0, -0.5, 0))
          .normalize()
        const knee = v(),
          start = hip.clone().addScaledVector(first, lengths.coxa)
        // Two bones of known length meet at a knee that points up and outwards.
        const line = foot.clone().sub(start),
          d = min(line.length(), lengths.femur + lengths.tibia - 0.004)
        const along = (d * d + lengths.femur ** 2 - lengths.tibia ** 2) / (2 * d),
          rise = Math.sqrt(max(0, lengths.femur ** 2 - along * along))
        line.normalize()
        const pole = up.clone().multiplyScalar(0.9).add(out)
        pole.addScaledVector(line, -pole.dot(line)).normalize()
        knee.copy(start).addScaledVector(line, along).addScaledVector(pole, rise)
        const [c, f, t, r] = leg as [T.Bone, T.Bone, T.Bone, T.Bone]
        const down = v(0, -1, 0).addScaledVector(out, 0.2)
        set(c, hip, aimed(first, down))
        set(f, start, aimed(knee.clone().sub(start), down))
        set(t, knee, aimed(foot.clone().sub(knee), out))
        set(r, foot, aimed(out.clone().add(v(0, 0.02, 0)), up))
      })
    }
  }
  hold(waiting)
  const blade = (side: number) => sides[side > 0 ? 0 : 1]!.arm[3]!
  return { root, hold, regard, head, shell, blade }
}
export type Mantis = ReturnType<typeof mantis>
