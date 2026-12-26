import * as T from 'three'
import { lids } from '../../world/lids'
import type { Tailor, Weigh } from '../../world/tailor'
import type { Models } from '../../world/models'
import { shared } from './noon'
import site from './layout.json' with { type: 'json' }

const { smoothstep } = T.MathUtils
// The same from 1 to 0, for everything that ends below or behind a joint.
const fade = (x: number, low: number, high: number) => 1 - smoothstep(x, low, high)
const vec = (p: readonly number[] = [0, 0, 0]) => new T.Vector3(p[0], p[1], p[2])
const X = vec([1, 0, 0]),
  Y = vec([0, 1, 0])

// How a goat holds itself. Angles are in radians, lengths in its own metres.
export interface Pose {
  // The trunk: height above its usual place, slope, and how far the spine bends.
  rise: number
  slope: number
  curl: number
  // The neck leans forward from upright and turns to the side.
  neck: number
  turn: number
  // The head keeps its own slope, whatever the neck does.
  nod: number
  look: number
  tilt: number
  // Ears point forward at 1, sideways at 0 and back at -1.
  ears: [number, number]
  tail: number
  // Offsets of the feet: fore left, fore right, hind left, hind right.
  feet: [number, number, number][]
  lids: number
}
export const stance = (change: Partial<Pose> = {}): Pose => ({
  rise: 0,
  slope: 0,
  curl: 0,
  neck: 0.3,
  turn: 0,
  nod: 0.5,
  look: 0,
  tilt: 0,
  ears: [0, 0],
  tail: 0,
  feet: [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ],
  lids: 1,
  ...change,
})
export function blend(a: Pose, b: Pose, f: number): Pose {
  const mix = (p: number, q: number) => p + (q - p) * f
  return {
    rise: mix(a.rise, b.rise),
    slope: mix(a.slope, b.slope),
    curl: mix(a.curl, b.curl),
    neck: mix(a.neck, b.neck),
    turn: mix(a.turn, b.turn),
    nod: mix(a.nod, b.nod),
    look: mix(a.look, b.look),
    tilt: mix(a.tilt, b.tilt),
    ears: [mix(a.ears[0], b.ears[0]), mix(a.ears[1], b.ears[1])],
    tail: mix(a.tail, b.tail),
    feet: a.feet.map((p, i) => p.map((n, k) => mix(n, b.feet[i]![k]!)) as [number, number, number]),
    lids: mix(a.lids, b.lids),
  }
}

// The coats differ in length and in how flat they lie.
const coats = [
  { body: 46000, head: 15000, rise: 0.42, locks: 0.034, above: 0xe9d3ae, below: 0xf0dfc2 },
  { body: 40000, head: 13000, rise: 0.55, locks: 0.022, above: 0x7a3f20, below: 0xa8653a },
  { body: 40000, head: 13000, rise: 0.4, locks: 0.026, above: 0x18151a, below: 0x18151a },
]
const chain = { fore: 3, hind: 4 }

// Long hair streams in the wind, and more so when the goat flies through it.
function flowing(hair: T.MeshStandardMaterial, rush: T.IUniform<T.Vector3>) {
  const m = hair.clone()
  m.customProgramCacheKey = () => 'cliffs-coat'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { rush, clock: shared.clock, noises: shared.noises })
    s.vertexShader =
      'attribute float slack;uniform vec3 rush;uniform float clock;uniform sampler2D noises;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
      vec3 stood=(modelMatrix*vec4(transformed,1.)).xyz;
      float gust=textureLod(noises,stood.xz*.021-vec2(.019,.006)*clock,0.).r;
      float lick=textureLod(noises,stood.xy*.31+stood.z*.17-vec2(.33,.05)*clock,0.).g-.5;
      vec3 drift=rush+vec3(.10+.55*gust*gust+.5*lick,.12*lick,.22*lick);
      // Turned into the space of this part. No hair is pressed into the skin.
      drift=transpose(mat3(modelMatrix))*drift/length(modelMatrix[0].xyz);
      drift-=objectNormal*min(0.,dot(objectNormal,drift));
      transformed+=slack*.2*drift/max(1.,1.15*length(drift));
      #include <project_vertex>
      `,
      )
  }
  return m
}

// A kid is the same goat, but little more than half as large, and it wears nothing yet.
export function goat(parts: Models, dress: Tailor, kind: number, kid = false) {
  const { lift } = site.herd[kind]!
  const size = site.herd[kind]!.size * (kid ? 0.6 : 1)
  const tag = 'Goat' + kind
  // The same change of proportions as in goats.py.
  const up = ([x, y, z]: readonly number[]) =>
    y! < 0.42 ? vec([x!, y! * (1 + lift / 0.42), z!]) : vec([x!, y! + lift, z!])
  const root = new T.Group()
  root.name = tag
  const frame = site.frame
  const nape = up(frame.neck),
    poll = up(frame.poll),
    bend = nape.clone().lerp(poll, 0.5),
    // How far the neck leans forward when the model stands at rest.
    lean = Math.atan2(poll.z - nape.z, poll.y - nape.y),
    middle = vec([0, 0.6 + lift, -0.05])

  // Flat bones under one root. Each frame places them all, no parent needed.
  const bones: T.Bone[] = [],
    rest: T.Vector3[] = []
  const bone = (at: T.Vector3) => {
    const b = new T.Bone()
    b.position.copy(at)
    root.add(b)
    bones.push(b)
    rest.push(at.clone())
    return bones.length - 1
  }
  const pelvis = bone(up(frame.hind[0]!).setX(0)),
    chest = bone(up(frame.chest)),
    low = bone(nape),
    high = bone(bend)
  const legs = (['fore', 'hind'] as const).flatMap((end) =>
    [-1, 1].map((side) => {
      const joints = frame[end].map((p) => up([p[0]! * side, p[1]!, p[2]!]))
      return { end, side, joints, first: joints.slice(0, chain[end]).map(bone)[0]! }
    }),
  )
  const weigh: Weigh = (x, y, z) => {
    const out: [number, number][] = []
    const front = smoothstep(z, -0.17, 0.08)
    // The neck begins above a slanting line from the withers to the breast.
    const along = (y - nape.y) * Math.cos(lean) + (z - nape.z) * Math.sin(lean)
    const neck = smoothstep(along + 0.35 * Math.max(0, z - 0.3), -0.03, 0.13) * smoothstep(z, 0.12, 0.24)
    const upper = smoothstep(along, 0.07, 0.25)
    const right = smoothstep(x, -0.022, 0.022)
    let leg = 0
    for (const { end, side, joints, first } of legs) {
      const share = side > 0 ? right : 1 - right
      const fore = end === 'fore'
      const top = fore
        ? fade(y, joints[0]!.y - 0.17, joints[0]!.y + 0.02) * smoothstep(z, 0.07, 0.15)
        : fade(y + 0.35 * (z + 0.27), joints[0]!.y - 0.19, joints[0]!.y + 0.03) * fade(z, -0.17, -0.08)
      const w = top * share
      if (w < 0.002) continue
      leg += w
      let left = w
      // From the hoof upwards, each joint hands over within a finger's breadth.
      for (let k = chain[end] - 1; k > 0; k--) {
        const j = joints[k]!
        const wide = fore ? 0.026 : k === 1 ? 0.06 : 0.026
        const below = k === chain[end] - 1 ? 0.016 : wide
        // The hock and the stifle bend along a slanted line.
        const lean = !fore && k < 3 ? (z - j.z) * (k === 1 ? -0.5 : 0.35) : 0
        const s = left * fade(y + lean, j.y - below, j.y + below)
        if (s > 0.002) out.push([first + k, s])
        left -= s
      }
      if (left > 0.002) out.push([first, left])
    }
    const body = Math.max(0, 1 - leg)
    out.push(
      [pelvis, body * (1 - front)],
      [chest, body * front * (1 - neck)],
      [low, body * front * neck * (1 - upper)],
      [high, body * front * neck * upper],
    )
    const best = out
      .filter(([, s]) => s > 0.001)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
    const sum = best.reduce((t, [, s]) => t + s, 0) || 1
    return best.map(([b, s]) => [b, s / sum])
  }

  const look = coats[kind]!
  const rush = { value: new T.Vector3() }
  const material = flowing(dress.hair, rush)
  const fur = (hairs: number, seed: number, locks = look.locks) => ({
    fur: { hairs, seed, locks, rise: look.rise },
    material,
    loose: true,
  })
  // A skeleton remembers where its bones are when it is made.
  root.updateMatrixWorld(true)
  const body = parts.piece(tag + 'Body', root)
  dress.dress(body, fur(look.body, 11 + kind), bones, weigh)
  body.traverse((n) => {
    n.frustumCulled = false
  })
  const head = new T.Group()
  head.position.copy(poll)
  root.add(head)
  const wear = (name: string, hairs: number, host: T.Object3D, locks?: number) => {
    const part = parts.piece(tag + name, host)
    dress.dress(part, fur(hairs, 31 + kind, locks))
    return part
  }
  wear('Head', look.head, head, 0.014)
  const horns = parts.piece(tag + 'Horns', head)
  const beard = wear('Beard', kind ? 1100 : 2200, head, 0.012)
  beard.position.set(0, -0.084, 0.198)
  const ears = [-1, 1].map((side) => {
    const ear = wear(side < 0 ? 'EarL' : 'EarR', 1300, head, 0.01)
    ear.position.set(0.052 * side, 0.016, 0.002)
    return ear
  })
  const blink = [-1, 1].map((side) => {
    const eye = parts.piece(tag + 'Eye', head)
    eye.position.set(0.0535 * side, 0.0005, 0.0885)
    eye.rotation.set(-0.02, 1.13 * side, 0)
    eye.scale.setScalar(0.0212 / 0.0382)
    return lids(eye, {
      side,
      lining: dress.lining,
      above: look.above,
      below: look.below,
      slant: 0.05,
      converge: 0,
      width: 0.0375,
      gape: [0.0205, 0.0185],
      face: [0.021, -0.004, -0.003],
    })
  })
  const tail = wear('Tail', 1100, root, 0.012),
    tailAt = up(frame.tail)
  const collar = parts.piece(tag + 'Collar', root),
    bell = parts.piece(tag + 'Bell', root),
    ribbon = parts.piece(tag + 'Ribbon', root)
  if (kid) {
    head.scale.setScalar(1.22)
    for (const o of [horns, beard, collar, bell, ribbon]) o.visible = false
  }
  const hooves = legs.map(() => parts.piece(tag + 'Hoof', root))

  const q = new T.Quaternion(),
    trunk = new T.Quaternion(),
    breast = new T.Quaternion(),
    first = new T.Quaternion(),
    second = new T.Quaternion(),
    e = new T.Euler(0, 0, 0, 'YXZ'),
    p = vec(),
    d = vec(),
    pole = vec()
  const place = (i: number, at: T.Vector3, turn: T.Quaternion) => {
    bones[i]!.position.copy(at)
    bones[i]!.quaternion.copy(turn)
  }
  // Move a point of the resting body along with the front or rear of the trunk.
  const carry = (at: T.Vector3, pose: Pose, front: boolean, out: T.Vector3) =>
    out
      .copy(at)
      .sub(middle)
      .applyQuaternion(front ? breast : trunk)
      .add(middle)
      .setY(out.y + pose.rise)

  // Two bones that have to reach a point. Returns the direction of each.
  const reach = (from: T.Vector3, to: T.Vector3, a: number, b: number, forward: number) => {
    d.subVectors(to, from)
    const far = Math.min(d.length(), (a + b) * 0.9995)
    d.normalize()
    pole
      .set(0, 0, forward)
      .addScaledVector(d, -forward * d.z)
      .normalize()
    const c = T.MathUtils.clamp((a * a + far * far - b * b) / (2 * a * far), -1, 1)
    const one = d
      .clone()
      .multiplyScalar(c)
      .addScaledVector(pole, Math.sqrt(1 - c * c))
    const two = d.clone().multiplyScalar(far).addScaledVector(one, -a).normalize()
    return [one, two] as const
  }
  const swing = (was: T.Vector3, now: T.Vector3, out: T.Quaternion) =>
    out.setFromUnitVectors(was.clone().normalize(), now)

  function draw(pose: Pose) {
    trunk.setFromAxisAngle(X, pose.slope - pose.curl)
    breast.setFromAxisAngle(X, pose.slope + pose.curl)
    place(pelvis, carry(rest[pelvis]!, pose, false, p), trunk)
    place(chest, carry(rest[chest]!, pose, true, p), breast)
    const bow = pose.neck - lean
    q.setFromEuler(e.set(bow * 0.55, pose.turn * 0.45, 0))
    first.copy(breast).multiply(q)
    place(low, carry(nape, pose, true, p), first)
    const at = p.add(d.subVectors(bend, nape).applyQuaternion(first)).clone()
    q.setFromEuler(e.set(bow * 1.1, pose.turn, 0))
    second.copy(breast).multiply(q)
    place(high, at, second)
    head.position.copy(at).add(d.subVectors(poll, bend).applyQuaternion(second))
    head.quaternion.setFromEuler(e.set(pose.nod, pose.turn + pose.look, pose.tilt))

    // Long hair hangs down, however the head is held.
    beard.rotation.x = -0.85 * pose.nod
    ears.forEach((ear, i) => {
      const side = i ? 1 : -1,
        f = pose.ears[i]!
      // Out to the side at rest, up and forward when something has to be heard.
      ear.rotation.set(
        -0.5 + 0.35 * f,
        side * (0.55 - 0.75 * f),
        side * (-1.35 + 0.62 * Math.max(0, f)),
        'ZYX',
      )
    })
    blink.forEach((lid) => lid(pose.lids))
    carry(tailAt, pose, false, tail.position)
    tail.quaternion.copy(trunk).multiply(q.setFromEuler(e.set(-pose.tail, 0, 0)))

    // The band sits around the neck, the bell hangs from it whatever happens.
    const band = p.lerpVectors(nape, poll, 0.6).sub(bend).applyQuaternion(second).add(at)
    collar.position.copy(band)
    const axis = d.subVectors(poll, nape).normalize().applyQuaternion(second)
    collar.quaternion.setFromUnitVectors(Y, axis).multiply(q.setFromAxisAngle(Y, pose.turn))
    const throat = vec([0, 0, 1]).applyQuaternion(collar.quaternion)
    bell.position.copy(band).addScaledVector(throat, 0.095)
    bell.rotation.set(0, pose.turn, 0)
    ribbon.position.copy(band).addScaledVector(throat, 0.1).addScaledVector(axis, 0.012)
    ribbon.rotation.set(0, pose.turn, 0)

    legs.forEach(({ end, joints, first: base }, i) => {
      const [dx, dy, dz] = pose.feet[i]!
      const fore = end === 'fore',
        last = joints.length - 1
      const shift = vec([dx, dy, dz])
      const from = carry(joints[0]!, pose, fore, vec())
      const fetlock = joints[last - 1]!.clone().add(shift)
      const bone = (k: number) => d.subVectors(joints[k + 1]!, joints[k]!).clone()
      const turned = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()]
      if (fore) {
        const [a, b] = [bone(0), bone(1)]
        const [one, two] = reach(from, fetlock, a.length(), b.length(), 1)
        swing(a, one, turned[0]!)
        swing(b, two, turned[1]!)
      } else {
        // In a hind leg the thigh and the cannon bone stay parallel.
        const [a, b, c] = [bone(0), bone(1), bone(2)]
        const pair = a.clone().add(c)
        const [one, two] = reach(from, fetlock, pair.length(), b.length(), 1)
        swing(pair, one, turned[0]!)
        swing(b, two, turned[1]!)
        turned[2]!.copy(turned[0]!)
      }
      const joint = from.clone()
      for (let k = 0; k < last - 1; k++) {
        place(base + k, joint, turned[k]!)
        joint.add(bone(k).applyQuaternion(turned[k]!))
      }
      // A lifted foot hangs, a loaded one stands flat.
      const hang = smoothstep(dy, 0.02, 0.2)
      q.setFromAxisAngle(X, 0.9 * hang)
      place(base + last - 1, joint, q)
      const hoof = hooves[i]!
      hoof.position.copy(joint).add(bone(last - 1).applyQuaternion(q))
      hoof.quaternion.copy(q)
    })
  }
  draw(stance())
  root.scale.setScalar(size)
  return { root, head, draw, size, rush: rush.value }
}
export type Goat = ReturnType<typeof goat>
