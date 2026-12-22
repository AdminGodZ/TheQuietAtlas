import * as T from 'three'
import { lids } from '../../world/lids'
import { grow, skinOf } from '../../world/pelt'
import { action, PI, sin, cos, v, tau } from '../../world/craft'
import type { Models } from '../../world/models'
import { eastWing } from './design'
import { railway } from './mechanics'

const { smoothstep, lerp } = T.MathUtils

// Joints of the standing body, as sculpted in art/blossom-line/residents.py.
const hip = 0.3,
  ankle = 0.062,
  bone = 0.142
const stance = [
  { x: -0.108, z: 0.165, bend: -1 },
  { x: -0.112, z: -0.205, bend: 1 },
  { x: 0.108, z: 0.165, bend: -1 },
  { x: 0.112, z: -0.205, bend: 1 },
]
const poses = {
  rest: { at: v(-0.215, 0.35, 0.2), rise: 0.12 },
  walk: { at: v(0, 0.52, 0.275), rise: 0.035 },
}

// Thigh and shin of equal length, measured from straight down towards the head.
function fold(y: number, z: number, bend: number) {
  const reach = Math.min(Math.hypot(y, z), bone * 1.998)
  const swing = Math.atan2(z, -y),
    open = Math.acos(reach / (2 * bone)) * bend
  return [swing + open, swing - open] as const
}

type Weigh = (x: number, y: number, z: number) => [bone: number, share: number][]
type Skin = { skin: T.BufferGeometry; coat: T.BufferGeometry }

// Three animals share one head, one tail and one coat for each.
function furrier() {
  const cut = new Map<string, Skin>()
  const hair = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 1,
  })
  // The skin only shows between the hairs, where little light arrives.
  const under = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    color: 0xb8b8b8,
  })
  const lining = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 1,
  })
  function weigh(shape: T.BufferGeometry, skin: T.BufferGeometry, by: Weigh, roots?: Uint32Array) {
    const at = skin.getAttribute('position')
    const count = shape.getAttribute('position').count
    const ids = new Uint8Array(count * 4),
      weights = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) {
      const j = roots?.[i] ?? i
      by(at.getX(j), at.getY(j), at.getZ(j)).forEach(([id, share], k) => {
        ids[i * 4 + k] = id
        weights[i * 4 + k] = share
      })
    }
    shape.setAttribute('skinIndex', new T.BufferAttribute(ids, 4))
    shape.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
  }
  return {
    lining,
    dress(part: T.Object3D, hairs: number, locks: number, bones?: T.Bone[], by?: Weigh) {
      const base = part.getObjectByName(part.name + 'Surface')!
      let source: T.Mesh | undefined
      base.traverse((n) => {
        if (n instanceof T.Mesh) source = n
      })
      part.updateWorldMatrix(true, true)
      let model = cut.get(part.name)
      if (!model) {
        const skin = skinOf(source!, part)
        const { coat, roots } = grow(skin, {
          hairs,
          seed: hairs + part.name.length,
          locks,
        })
        if (by) {
          weigh(coat, skin, by, roots)
          weigh(skin, skin, by)
        }
        cut.set(part.name, (model = { skin, coat }))
      }
      base.removeFromParent()
      const skeleton = bones && new T.Skeleton(bones)
      const [body, fur] = [[model.skin, under] as const, [model.coat, hair] as const].map(
        ([shape, material]) => {
          const mesh = skeleton ? new T.SkinnedMesh(shape, material) : new T.Mesh(shape, material)
          part.add(mesh)
          mesh.updateWorldMatrix(true, false)
          if (skeleton && mesh instanceof T.SkinnedMesh) mesh.bind(skeleton, mesh.matrixWorld)
          mesh.receiveShadow = true
          return mesh
        },
      )
      body!.castShadow = true
      Object.assign(body!.userData, source!.userData)
      fur!.raycast = () => {}
      return skeleton
    },
  }
}
type Furrier = ReturnType<typeof furrier>

// The tail is sculpted straight along -Z and laid along a curve by its bones.
// Size of the cub beside a grown panda of 1.176.
const young = 0.89

const joints = 12,
  tailLength = 1.1
function brush(part: T.Object3D, dress: Furrier['dress']) {
  const bones = Array.from({ length: joints }, (_, i) => {
    const b = new T.Bone()
    b.position.z = (-i * tailLength) / (joints - 1)
    part.add(b)
    return b
  })
  dress(part, 8000, 0.036, bones, (_x, _y, z) => {
    const u = T.MathUtils.clamp((-z / tailLength) * (joints - 1), 0, joints - 1.001),
      i = Math.floor(u),
      f = smoothstep(u - i, 0, 1)
    return [
      [i, 1 - f],
      [i + 1, f],
    ]
  })
  const line = new T.CatmullRomCurve3([]),
    way = v(),
    back = v(0, 0, -1),
    turn = new T.Quaternion()
  return (knots: T.Vector3[], fat = 1) => {
    line.points = knots
    line.updateArcLengths()
    let last = back
    bones.forEach((b, i) => {
      line.getPointAt(i / (joints - 1), b.position)
      line.getTangentAt(i / (joints - 1), way)
      // Carry the frame along, so the fur never twists.
      turn.setFromUnitVectors(last, way)
      b.quaternion.copy(i ? bones[i - 1]!.quaternion : turn.identity())
      if (i) b.quaternion.premultiply(turn.setFromUnitVectors(last, way))
      else b.quaternion.setFromUnitVectors(back, way)
      last = way.clone()
      b.scale.set(fat, fat, 1)
    })
  }
}

const knots = (...at: [number, number, number][]) => at.map((p) => v(...p))
const curled = knots(
  [0.3, 0.165, 0.15],
  [0.42, 0.145, 0.29],
  [0.41, 0.13, 0.43],
  [0.25, 0.125, 0.52],
  [0.02, 0.12, 0.53],
  [-0.2, 0.115, 0.5],
  [-0.38, 0.1, 0.4],
)
const wrapped = knots(
  [0, 0.34, -0.27],
  [0.06, 0.3, -0.39],
  [0.18, 0.18, -0.42],
  [0.29, 0.122, -0.31],
  [0.33, 0.115, -0.12],
  [0.31, 0.112, 0.07],
  [0.26, 0.105, 0.22],
)
const trailing = knots(
  [0, 0.34, -0.27],
  [0, 0.33, -0.42],
  [0.02, 0.29, -0.58],
  [0.03, 0.26, -0.74],
  [0.03, 0.27, -0.89],
  [0.02, 0.31, -1.03],
  [0, 0.37, -1.14],
)

function panda(
  parent: T.Group,
  parts: Models,
  { dress, lining }: Furrier,
  rest: boolean,
  scale: number,
  key: string,
  cap = false,
) {
  const root = action(parts.piece(rest ? 'Napping' : 'Walking', parent), key, 'Red panda')
  const torso = root.getObjectByName(rest ? 'RestCoat' : 'Flank')!
  const tail = parts.piece('Tail', root)
  const skull = parts.piece('PandaMask', root)
  const pose = rest ? poses.rest : poses.walk
  skull.position.copy(pose.at)
  if (cap) {
    const hat = parts.piece('PorterCap', skull)
    hat.position.set(0, 0.128, -0.05)
    hat.scale.setScalar(0.9)
    hat.rotation.x = -0.2
    hat.rotation.z = 0.087
  }

  // The end of the neck is bound to the skull itself, so the cheeks always
  // meet the shoulders wherever the head turns.
  const [ground, chest, neck] = [new T.Bone(), new T.Bone(), new T.Bone()]
  neck.position.copy(pose.at)
  torso.add(ground, chest, neck)
  const bones = [ground, chest, neck]
  const legs = rest
    ? []
    : stance.map(({ x, z, bend }) => {
        const [upper, lower] = fold(ankle - hip, 0, bend)
        const [thigh, shin, foot] = [new T.Bone(), new T.Bone(), new T.Bone()]
        thigh.position.set(x, hip, z)
        shin.position.set(0, -bone * cos(upper), bone * sin(upper))
        foot.position.set(0, -bone * cos(lower), bone * sin(lower))
        chest.add(thigh)
        thigh.add(shin)
        shin.add(foot)
        bones.push(thigh, shin, foot)
        return {
          thigh,
          shin,
          foot,
          x,
          z,
          bend,
          upper,
          lower,
          side: x * z < 0 ? 1 : -1,
        }
      })
  if (rest) {
    chest.position.set(0.05, 0.09, -0.09)
    dress(torso, 15000, 0.032, bones, (x, y, z) => {
      const nape = smoothstep(z, -0.16, 0.06) * smoothstep(-x, 0, 0.13) * smoothstep(y, 0.13, 0.27)
      const free = smoothstep(y, 0.08, 0.24) * (1 - nape)
      return [
        [0, 1 - nape - free],
        [1, free],
        [2, nape],
      ]
    })
  } else
    dress(torso, 15000, 0.03, bones, (x, y, z) => {
      const nape = smoothstep(0.55 * (y - 0.42) + 0.83 * (z - 0.21), -0.05, 0.07)
      const i = stance.findIndex((s) => s.x * x > 0 && s.z * (z + 0.02) > 0)
      if (i < 0) return [[1, 1]]
      const limb =
        smoothstep(Math.abs(x), 0.025, 0.07) *
        (1 - smoothstep(y, 0.2, 0.31)) *
        (1 - smoothstep(Math.abs(z - stance[i]!.z - (y < 0.1 ? 0.03 : 0)), 0.1, 0.17))
      const below = 1 - smoothstep(y, 0.145, 0.215),
        sole = 1 - smoothstep(y, 0.055, 0.1)
      if (nape > 0)
        return [
          [1, 1 - nape],
          [2, nape],
        ]
      return [
        [1, 1 - limb],
        [3 + i * 3, limb * (1 - below)],
        [4 + i * 3, limb * (below - sole)],
        [5 + i * 3, limb * sole],
      ]
    })
  const kerchief = root.getObjectByName('Kerchief')
  if (kerchief) chest.attach(kerchief)

  dress(skull, 18000, 0.02)
  const ears = ['EarL', 'EarR'].map((n) => skull.getObjectByName(n)!)
  ears.forEach((ear) => dress(ear, 2400, 0.014))
  const perk = ears.map((e) => new T.Euler().setFromQuaternion(e.quaternion, 'YXZ'))
  const eyes = [-1, 1].map((side) =>
    lids(skull.getObjectByName(side < 0 ? 'IrisL' : 'IrisR')!, {
      side,
      lining,
      above: 0x9c4422,
      below: 0x5e2616,
      slant: -0.04,
      converge: 0.15,
      width: 0.0338,
      gape: [0.0222, 0.0188],
      face: [0.0245, 0, 0.002],
      sink: 0.0065,
    }),
  )
  const lay = brush(tail, dress)
  const path = curled.map((p) => p.clone())
  root.scale.setScalar(scale)
  // A cub has some growing into its head to do.
  if (key === 'cub') skull.scale.setScalar(1.1)

  let response = 0,
    raise = 0
  return {
    root,
    notice(still: boolean) {
      response = still && response ? 0 : 4.1
    },
    reset() {
      response = raise = 0
    },
    step(
      t: number,
      dt: number,
      still: boolean,
      walking = 0,
      travel = 0,
      attention = 0,
      greeting = 0,
      floor?: (z: number) => number,
    ) {
      response = Math.max(0, response - dt)
      const alert = Math.min(1, response + attention + walking)
      raise += (alert - raise) * (still ? 1 : 1 - Math.exp(-dt * 5))
      const breathe = still ? 0 : sin(2.548 * t)
      const stride = (tau * travel) / 0.525
      const bob = 0.007 * walking * cos(2 * stride)
      if (rest) chest.scale.set(1 + 0.008 * breathe, 1 + 0.03 * breathe, 1 + 0.014 * breathe)
      else {
        chest.position.y = bob
        chest.scale.setScalar(1 + 0.006 * breathe)
      }
      skull.position.copy(pose.at)
      skull.position.y += pose.rise * raise + breathe * 0.005 + 1.4 * bob
      if (rest) skull.position.z += 0.02 * raise
      skull.rotation.set(
        rest ? 0.12 - 0.26 * raise : 0.14 + 0.1 * sin(t * 0.868) - 0.24 * raise,
        (rest ? 0.174 : 0.36 * sin(t * 0.68)) + 0.23 * raise * sin(t * 1.53),
        (rest ? 0.1 * (1 - raise) : 0) + 0.08 * cos(t * 1.42) * (rest ? raise : 1),
      )
      if (greeting) {
        skull.rotation.y *= 1 - greeting
        skull.rotation.x = lerp(skull.rotation.x, key === 'cub' ? -0.146 : 0.089, greeting)
      }
      neck.position.copy(skull.position)
      neck.quaternion.copy(skull.quaternion)
      const sway = still ? 0 : sin(1.6 * t) * (0.02 + 0.03 * raise)
      // The tail lifts off the floor once there is room behind.
      const trail = walking * smoothstep(travel, 0.42, 0.95)
      const [from, to] = rest ? [curled, curled] : [wrapped, trailing]
      path.forEach((p, i) => {
        p.lerpVectors(from[i]!, to[i]!, trail)
        // The cub curls up the other way, clear of the gangplank.
        if (key === 'cub') p.x = -p.x
        // Swings wider towards the tip, a little later than at the root.
        const loose = (i / 6) ** 2
        p.x += loose * (walking * 0.05 * sin(stride - i * 0.7) + (rest ? 0 : sway))
        p.y += loose * (rest ? 0.3 : 1) * Math.max(0, still ? 0 : sin(1.6 * t - i * 0.5)) * 0.05 * raise
      })
      lay(path, rest ? 1.08 : 0.92)
      const blink = still ? 1 : 1 - Math.max(0, cos(t * 2.66)) ** 82
      eyes.forEach((open) => open((rest ? raise : 1) * blink))
      ears.forEach((ear, i) => {
        const flick = still ? 0 : Math.max(0, sin(t * 1.179 + i * 2)) ** 38
        const { x, y, z } = perk[i]!,
          side = i ? 1 : -1
        ear.rotation.set(
          x - 0.15 * (1 - raise) + 0.15 * flick,
          y + side * 0.2 * (1 - raise),
          z - side * (0.16 * (1 - raise) + 0.18 * flick),
          'YXZ',
        )
      })
      for (const { thigh, shin, foot, x, z, bend, upper, lower, side } of legs) {
        // Diagonal paws plant together. During stance their displacement
        // exactly cancels travel along a straight section of the path.
        const phase = (stride / tau + (side < 0 ? 0.5 : 0)) % 1
        const swing = Math.max(0, 2 * phase - 1)
        const step =
          0.525 * (phase < 0.5 ? 0.25 - phase : 0.5 * swing * swing * (3 - 2 * swing) - 0.25) * walking
        const lift = 0.06 * walking * sin(PI * swing) ** 2
        const under = root.position.z + scale * ((z + step) * cos(root.rotation.y) - x * sin(root.rotation.y))
        const height = floor ? (floor(under) - root.position.y) / scale : 0
        const [a, b] = fold(ankle + height + lift - hip - bob, step, bend)
        thigh.rotation.x = upper - a
        shin.rotation.x = lower - b - thigh.rotation.x
        // The paw stays level on the ground and droops as it swings.
        foot.rotation.x = b - lower + 0.7 * walking * sin(PI * swing) * (1 - swing)
      }
    },
  }
}

export function family(parent: T.Group, roof: T.Group, parts: Models) {
  const coats = furrier()
  const adult = panda(roof, parts, coats, true, 1.517, 'panda')
  adult.root.position.set(3.05, 3.213, 0.081)
  adult.root.rotation.y = 0.274
  const guardian = panda(parent, parts, coats, false, 1.176, 'panda', true)
  guardian.root.position.set(eastWing + 1.791, railway.landing, 2.187)
  guardian.root.rotation.y = 0.781
  const cub = panda(parent, parts, coats, false, young, 'cub')
  const from = eastWing + railway.left
  const path = new T.CubicBezierCurve3(
    v(from, 0, railway.cableDepth - 0.055),
    v(from, 0, 2.956),
    v(from, 0, 2.187),
    v(from - 0.4, 0, 2.187),
  )
  const distance = path.getLength()
  const center = v(),
    heading = v()
  return {
    adult,
    guardian,
    cub,
    clear() {
      adult.reset()
      guardian.reset()
      cub.reset()
    },
    step(t: number, dt: number, still: boolean, level: number, arrival: number, attention: number) {
      const d = Math.max(0, Math.min(1, (arrival - 0.86) / 2.28))
      const u = d * d * (3 - 2 * d)
      const walk = Math.min(1, d * 8, (1 - d) * 8)
      const greeting = T.MathUtils.smoothstep(u, 0.69, 1)
      const floor = (z: number) => {
        if (!arrival) return level + 0.016
        const bridge = T.MathUtils.lerp(
          railway.landing,
          level + 0.081,
          T.MathUtils.smoothstep(z, 2.324, 2.44),
        )
        return T.MathUtils.lerp(bridge, level + 0.016, T.MathUtils.smoothstep(z, 3.082, 3.207))
      }
      path.getPointAt(u, center)
      path.getTangentAt(u, heading)
      cub.root.position.set(center.x, floor(center.z), center.z)
      const facing = -PI + Math.atan2(-heading.x, -heading.z)
      cub.root.rotation.y = T.MathUtils.lerp(-0.33, facing, T.MathUtils.smoothstep(arrival, 0, 0.82))
      guardian.root.rotation.y = T.MathUtils.lerp(0.71, PI / 2, u)
      adult.step(t, dt, still, 0, 0, Math.max(attention, arrival > 0.1 ? 0.615 : 0))
      guardian.step(t + 1.22, dt, still, 0, 0, 0.31 + u, greeting)
      cub.step(
        t * 0.973 + 0.562,
        dt,
        still,
        walk,
        (distance * u) / young,
        Math.max(walk, greeting),
        greeting,
        floor,
      )
    },
  }
}
