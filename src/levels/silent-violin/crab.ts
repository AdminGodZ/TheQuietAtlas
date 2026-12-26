import * as T from 'three'
import { action } from '../../world/craft'
import type { Visit } from '../../world/isles/stage'
import { measured } from './measure'

// Where the eight legs grow out of the shell, and where their tips like to stand.
const hips = [
  [0.43, -0.11, 0.2, 0.86, 0.42, 1],
  [0.445, -0.11, 0.07, 1.0, 0.15, 1.07],
  [0.42, -0.11, -0.06, 0.97, -0.16, 1.05],
  [0.35, -0.11, -0.17, 0.78, -0.44, 0.93],
] as const
const high = 0.36,
  stride = 0.62
const up = new T.Vector3(0, 1, 0)

export interface Pose {
  // Where it stands, in the violin's frame, and which way it looks.
  x: number
  z: number
  yaw: number
  // Metres walked so far, and how fast it goes sideways at the moment.
  walked: number
  pace: number
  // From 0 to 1: how hard the ground shakes it, and how desperately it runs on
  // the spot when the sand goes from under its feet.
  shaken: number
  scrabble: number
  // The big claw, from -1 on the ground to 1 high in the air, and how hard
  // something pushes back.
  lift: number
  strain: number
  // Small habits: polishing the claw like an instrument, drumming with one leg.
  polish: number
  drum: number
  // What it looks at, in the violin's frame, and how much it cares.
  gaze: readonly [number, number]
  heed: number
  // On the way home with everything it has looked for, it hops.
  merry: number
  time: number
}

export function fiddler(v: Visit, home: T.Group, dress: (o: T.Object3D) => T.Object3D) {
  const root = new T.Group(),
    body = new T.Group()
  root.name = 'Fiddler crab'
  home.add(root)
  root.add(body)
  const part = (name: string, host: T.Object3D) =>
    dress(action(v.parts.piece(name, host), 'crab', 'Fiddler crab'))
  part('Crab', body)
  const eyes = [-1, 1].map((side) => {
    const eye = part('CrabEye', body)
    eye.position.set(0.075 * side, -0.005, 0.3)
    return eye
  })
  const joint = (host: T.Object3D, x: number, y: number, z: number) => {
    const g = new T.Group()
    g.position.set(x, y, z)
    host.add(g)
    return g
  }
  // The big claw is on its right, the small one that feeds it on its left.
  const shoulder = joint(body, -0.36, -0.09, 0.26)
  part('CrabArm', shoulder)
  const wrist = joint(shoulder, 0.34, 0, 0)
  part('CrabClaw', wrist)
  const thumb = joint(wrist, 0.4, 0.085, 0)
  part('CrabThumb', thumb)
  const elbow = joint(body, 0.33, -0.1, 0.27)
  part('CrabElbow', elbow)
  const hand = joint(elbow, 0.2, 0, 0)
  part('CrabHand', hand)

  // Two handles in front of the big claw, one above the other. They always face
  // the player, and never get too small for a finger.
  const grip = new T.Group()
  root.add(grip)
  for (const [id, label, up_] of [
    ['peg-up', 'Raise the big claw', 0.5],
    ['peg-down', 'Lower the big claw', -0.5],
  ] as const) {
    const handle = action(
      new T.Mesh(
        new T.PlaneGeometry(2.3, 1),
        new T.MeshBasicMaterial({ visible: false, side: T.DoubleSide }),
      ),
      id,
      label,
    )
    handle.position.y = up_
    grip.add(handle)
  }
  const palm = new T.Vector3()
  // Where the big claw is in the world.
  function claw(out: T.Vector3) {
    wrist.updateWorldMatrix(true, false)
    return wrist.localToWorld(out.set(0.34, 0.02, 0))
  }
  function hold(eye: T.PerspectiveCamera, high: number) {
    claw(palm)
    const away = eye.position.distanceTo(palm)
    const metre = high / (2 * away * Math.tan((eye.fov * Math.PI) / 360))
    grip.scale.setScalar(T.MathUtils.clamp(34 / metre, 0.42, 1.5))
    grip.position.copy(palm).addScaledVector(aside.subVectors(eye.position, palm).normalize(), 0.7)
    root.worldToLocal(grip.position)
    root.getWorldQuaternion(q).invert()
    grip.quaternion.copy(q).multiply(eye.quaternion)
  }
  const aside = new T.Vector3()

  // Eight legs of three parts each are drawn as three batches.
  const limb = (name: string) => {
    const alone = new T.Group()
    let mesh!: T.InstancedMesh
    measured(part(name, alone), alone).traverse((o) => {
      if (o instanceof T.Mesh) mesh = new T.InstancedMesh(o.geometry, o.material, 8)
    })
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    mesh.raycast = () => {}
    mesh.name = name
    root.add(mesh)
    return mesh
  }
  const thighs = limb('CrabThigh'),
    shins = limb('CrabShin'),
    toes = limb('CrabToe')

  const aim = new T.Matrix4(),
    size = new T.Vector3(),
    q = new T.Quaternion()
  const x_ = new T.Vector3(),
    y_ = new T.Vector3(),
    z_ = new T.Vector3()
  function along(from: T.Vector3, to: T.Vector3, upward: T.Vector3) {
    x_.subVectors(to, from).normalize()
    z_.crossVectors(x_, upward).normalize()
    y_.crossVectors(z_, x_)
    return aim.makeBasis(x_, y_, z_)
  }
  function lay(
    mesh: T.InstancedMesh,
    i: number,
    from: T.Vector3,
    to: T.Vector3,
    upward: T.Vector3,
    k: number,
  ) {
    along(from, to, upward)
    aim.scale(size.setScalar(k)).setPosition(from)
    mesh.setMatrixAt(i, aim)
  }
  const point = (g: T.Object3D, x: number, y: number, z: number, roll = 0) => {
    q.setFromRotationMatrix(along(zero, tip.set(x, y, z), up))
    g.quaternion.copy(q)
    if (roll) g.rotateX(roll)
  }
  const zero = new T.Vector3(),
    tip = new T.Vector3()
  const hip = new T.Vector3(),
    foot = new T.Vector3(),
    ankle = new T.Vector3(),
    knee = new T.Vector3(),
    out = new T.Vector3(),
    reach = new T.Vector3(),
    rise = new T.Vector3()

  // "ground" gives the height under a point of the violin, "firm" the nearest
  // point beside it that is not a hole.
  function pose(
    p: Pose,
    ground: (x: number, z: number) => number,
    firm: (x: number, z: number) => [number, number],
  ) {
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw)
    const under = (x: number, z: number) => ground(p.x + x * c + z * s, p.z - x * s + z * c)
    // It rests on what its feet stand on, not on the crest under its belly.
    const west = (under(-0.9, 0.3) + under(-0.9, -0.3)) / 2,
      east = (under(0.9, 0.3) + under(0.9, -0.3)) / 2,
      front = (under(0.6, 0.45) + under(-0.6, 0.45)) / 2,
      rear = (under(0.6, -0.45) + under(-0.6, -0.45)) / 2
    const middle = Math.max((west + east + front + rear) / 4, under(0, 0) - 0.07)
    const t = p.time,
      busy = Math.min(1, Math.abs(p.pace) / 2)
    const hop = p.merry * (busy * Math.abs(Math.sin(p.walked * 2.6)) ** 1.4 * 0.19)
    root.position.set(p.x, middle + hop, p.z)
    root.rotation.set(0, p.yaw, 0)
    const breath = Math.sin(t * 2.1) * 0.006 - 0.035 * p.scrabble - 0.012 * p.strain
    const jolt = p.shaken * Math.sin(t * 61) * 0.02
    body.position.set(
      p.shaken * Math.sin(t * 47) * 0.012,
      high +
        breath +
        jolt +
        busy * 0.03 * Math.abs(Math.sin((p.walked / stride) * Math.PI * 2)) -
        0.05 * p.shaken,
      0,
    )
    body.rotation.set(
      Math.atan2(rear - front, 0.9) * 0.8 + 0.02 * Math.sin(t * 0.9),
      0,
      Math.atan2(east - west, 1.8) * 0.8 - 0.07 * busy * Math.sign(p.pace) + jolt,
    )
    body.updateMatrix()

    // The eyes look round, each a little on its own, and duck when it shakes.
    // Whatever is touched on the island gets their attention.
    const gx = (p.gaze[0] - p.x) * c - (p.gaze[1] - p.z) * s,
      gz = (p.gaze[0] - p.x) * s + (p.gaze[1] - p.z) * c
    const aim_ = T.MathUtils.clamp(Math.atan2(gx, gz), -1.5, 1.5),
      low = 0.3 * Math.exp(-0.35 * Math.hypot(gx, gz))
    eyes.forEach((eye, i) => {
      const side = i ? 1 : -1
      const glance = Math.sin(t * 0.43 + 1.3 * Math.sin(t * 0.19)) * 0.24 * (1 - p.heed)
      const duck = 0.5 * Math.max(p.shaken, 0.8 * p.scrabble)
      eye.rotation.set(
        -0.05 + 0.05 * Math.sin(t * 0.7 + i) + duck + p.heed * low + 0.3 * p.polish,
        glance * (1 - p.polish) - 0.45 * p.polish + p.heed * aim_ + 0.4 * busy * Math.sign(p.pace),
        -side * (0.13 + 0.03 * Math.sin(t * 0.83 + 2 * i)) -
          0.16 * busy * Math.sign(p.pace) -
          0.42 * p.heed * Math.sin(aim_),
      )
    })
    // The great claw answers the player's hand. Otherwise it goes up now and
    // then, as if to an audience.
    const swell =
      Math.max(0, Math.sin(t * 0.37)) ** 12 *
      (1 - busy) *
      (1 - p.shaken) *
      (1 - Math.min(1, Math.abs(p.lift) * 4))
    const shudder = p.strain * Math.sin(t * 57) * 0.05
    // Drumming, it nods along with the claw.
    const nod = p.drum * Math.max(0, Math.sin(t * 7.4)) ** 2
    const cheer = p.merry * (0.35 + 0.4 * busy * (0.5 + 0.5 * Math.sin(p.walked * 5.2)))
    const lift = p.lift + swell * (1 - p.polish) + 0.24 * p.polish + 0.13 * nod + shudder + cheer
    const over = Math.max(0, lift),
      under_ = Math.max(0, -lift)
    point(shoulder, -0.55 + 0.08 * over, 0.12 + 0.75 * over - 0.2 * under_, 0.8 - 0.25 * over)
    q.setFromEuler(
      turned.set(
        0.14 + shudder,
        -0.14 + 0.25 * over - 0.1 * under_,
        -0.07 + 0.5 * over - 0.2 * under_ + 0.015 * Math.sin(t * 1.3),
      ),
    )
    wrist.quaternion.copy(shoulder.quaternion).invert().multiply(q)
    thumb.rotation.z =
      0.2 +
      0.16 * over -
      0.1 * under_ +
      0.12 * p.strain +
      0.16 * nod -
      0.12 * p.polish +
      0.05 * Math.max(0, Math.sin(t * 0.71)) ** 6 +
      0.3 * p.merry * busy * Math.max(0, Math.sin(p.walked * 5.2))
    // The small one picks at the sand and brings it to the mouth, or reaches over
    // and rubs the big claw until it shines.
    const bite =
      Math.max(0, Math.sin(t * 0.9)) ** 2 * (1 - busy) * (1 - p.polish) * (0.5 + 0.5 * Math.sin(t * 0.13 + 1))
    const rub = Math.sin(t * 4.6)
    const w = p.polish
    point(
      elbow,
      T.MathUtils.lerp(0.45 - 0.2 * bite, -0.34 + 0.16 * rub, w),
      T.MathUtils.lerp(-0.1 - 0.22 * bite, 0.62, w),
      T.MathUtils.lerp(0.85, 0.72, w),
    )
    tip.set(
      T.MathUtils.lerp(-0.62 + 0.3 * bite, -0.62 + 0.42 * rub, w),
      T.MathUtils.lerp(0.12 - 0.62 * bite, -0.42 + 0.06 * Math.cos(t * 9.2), w),
      T.MathUtils.lerp(0.55, 0.75, w),
    )
    q.setFromRotationMatrix(along(zero, tip, up))
    hand.quaternion.copy(elbow.quaternion).invert().multiply(q)

    for (let i = 0; i < 8; i++) {
      const [hx, hy, hz, fx, fz, k] = hips[i % 4]!
      const side = i < 4 ? -1 : 1
      // Neighbours take turns, and the two sides work against each other.
      // Without sand under them they run on the spot.
      const beat =
        p.walked / stride + 5.5 * t * p.scrabble + (i % 2) * 0.5 + (i < 4 ? 0.25 : 0) + (i % 4) * 0.07
      const f = beat - Math.floor(beat)
      const swing = f > 0.62 ? (f - 0.62) / 0.38 : 0
      const travel = f > 0.62 ? -0.5 + swing * swing * (3 - 2 * swing) : 0.5 - f / 0.62
      const stir = Math.max(busy, 0.7 * p.scrabble)
      const wantX = side * fx * (1 + 0.1 * p.scrabble) + stir * travel * stride * 0.62,
        wantZ = fz + 0.02 * Math.sin(i * 7)
      const [ax, az] = firm(p.x + wantX * c + wantZ * s, p.z - wantX * s + wantZ * c)
      const x = (ax - p.x) * c - (az - p.z) * s,
        z = (ax - p.x) * s + (az - p.z) * c
      foot.set(x, under(x, z) - middle + 0.004 + stir * 0.15 * Math.sin(swing * Math.PI), z)
      if (i === 0) foot.y += p.drum * 0.17 * Math.max(0, Math.sin(t * 7.4 + 1.6)) ** 2
      if (p.shaken) foot.y += Math.max(0, Math.sin(t * 53 + i * 2.4)) * 0.03 * p.shaken
      hip.set(side * hx, hy, hz).applyMatrix4(body.matrix)
      out.set(foot.x - hip.x, 0, foot.z - hip.z).normalize()
      ankle
        .copy(foot)
        .addScaledVector(up, 0.19 * k)
        .addScaledVector(out, -0.05)
      const a = 0.31 * k,
        b = 0.32 * k
      reach.subVectors(ankle, hip)
      const far = Math.min(reach.length(), a + b - 0.002)
      reach.normalize()
      const cos = (a * a + far * far - b * b) / (2 * a * far)
      rise.copy(up).addScaledVector(reach, -reach.y).normalize()
      knee
        .copy(hip)
        .addScaledVector(reach, a * cos)
        .addScaledVector(rise, a * Math.sqrt(Math.max(0, 1 - cos * cos)))
      lay(thighs, i, hip, knee, up, k)
      lay(shins, i, knee, ankle, up, k)
      lay(toes, i, ankle, foot, out, k)
    }
    for (const m of [thighs, shins, toes]) m.instanceMatrix.needsUpdate = true
  }
  const turned = new T.Euler()
  return { root, body, wrist, hand, pose, claw, hold }
}
export type Fiddler = ReturnType<typeof fiddler>
