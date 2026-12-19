import * as T from 'three'
import { action, Craft, mat, panel, sequence, v, cos, sin, PI, tau, type Point } from '../../world/craft'
import { eastWing } from './design'
import { railway } from './mechanics'

const rust = 0xb74418,
  mahogany = 0x862f13,
  socks = 0x271817,
  white = 0xffeacf,
  brown = 0x3c1d13
const furBall = new T.SphereGeometry(1, 30, 16)
const wisp = panel([-0.5, 0, 0, 0.5, 0, 0, 0, 0, 1], [0, 1, 2])
const normal = v(),
  base = v(),
  axis = v(0, 0, 1),
  q = new T.Quaternion()
function pelt(h: Craft, p: Point, r: Point, tint: number, n: number, seed: () => number, tuft = 0.044) {
  h.part(furBall, p, r, tint, mat.fur)
  const color = new T.Color()
  for (let j = 0; j < n; j++) {
    const a = seed() * tau,
      u = seed() * 2 - 1,
      f = Math.sqrt(1 - u * u)
    normal.set(f * sin(a), u, f * cos(a))
    base.set(p[0] + r[0] * normal.x, p[1] + r[1] * u, p[2] + r[2] * normal.z)
    normal.y -= 0.61
    normal.z -= 0.32
    const w = 0.41 + 0.67 * seed()
    color.set(tint).multiplyScalar(0.63 + seed() * 0.76)
    h.part(
      wisp,
      base.toArray(),
      [tuft * 0.17 * w, 1, tuft * w],
      color,
      mat.fur,
      q.setFromUnitVectors(axis, normal.normalize()),
    )
  }
}
function brush(parent: T.Group, path: Point[], seed: () => number) {
  const tail = new Craft(parent, 'Ringed brush', path[0]!)
  const curve = new T.CatmullRomCurve3(path.map((p) => v(...p).sub(tail.root.position)))
  const g = new T.TubeGeometry(curve, 64, 1, 18),
    pos = g.getAttribute('position')
  const colors = []
  const color = new T.Color()
  for (let i = 0; i < pos.count; i++) {
    const u = Math.floor(i / 19) / 64
    const r = 0.03 + 0.099 * (0.84 + 0.2 * sin(u * PI)) * (1 - u ** 7) ** 0.52
    const center = curve.getPointAt(u)
    const direction = curve.getTangentAt(u)
    const rad = v().fromBufferAttribute(pos, i).sub(center).normalize()
    const p = center.clone().addScaledVector(rad, r)
    pos.setXYZ(i, p.x, p.y, p.z)
    const band = Math.floor((u + 0.014 * seed()) * 11) % 2 === 0
    color.set(band ? mahogany : 0xf7994c).multiplyScalar(0.75 + 0.22 * rad.y + seed() * 0.176)
    colors.push(color.r, color.g, color.b)
    for (let k = 0; k < 2; k++) {
      if (u > 0.97) continue
      const out = rad.clone().applyAxisAngle(direction, seed() * 0.36)
      q.setFromUnitVectors(axis, direction.clone().addScaledVector(out, 0.65).normalize())
      tail.part(
        wisp,
        center
          .clone()
          .addScaledVector(out, r)
          .addScaledVector(direction, 0.021 * seed())
          .toArray(),
        [0.009, 1, 0.015 + seed() * 0.038],
        color,
        mat.fur,
        q,
      )
    }
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  tail.part(g, [0, 0, 0], [1, 1, 1], 0xffffff, mat.fur)
  return tail.build()
}

// The pale patches, rusty cheeks and dark tear tracks share the same
// continuous surface. Short guard hairs follow the normals of that surface.
function mask(skull: Craft, seed: () => number) {
  const g = new T.SphereGeometry(1, 60, 44)
  const points = g.getAttribute('position')
  const colors = []
  const red = new T.Color(0xd75419),
    light = new T.Color(0xffeccf),
    brownFur = new T.Color(0x66210e)
  const c = new T.Color()
  const mix = (s: number, w: number) => T.MathUtils.smoothstep(s, -w, w)
  function shape(x: number, y: number, z: number) {
    const face = mix(z - 0.2, 0.23)
    const u = Math.abs(x)
    const cheek = mix(0.07 - 0.38 * y - 0.15 * (z - 0.5) - y * 0.55, 0.105)
    const brow = mix(1 - ((u - 0.49) / 0.299) ** 2 - ((y - 0.381) / 0.166) ** 2, 0.36)
    const stripe = mix(0.132 - Math.abs(u - 0.437 + 0.32 * y), 0.048) * mix(0.18 - y, 0.091)
    c.copy(red)
      .lerp(light, face * Math.max(cheek, brow))
      .lerp(brownFur, stripe * face)
    const rounding = 1 + 0.126 * Math.exp(-((y + 0.25) ** 2) / 0.126)
    return base.set(x * 0.248 * rounding, y * 0.214, z * 0.207)
  }
  for (let i = 0; i < points.count; i++) {
    const p = shape(points.getX(i), points.getY(i), points.getZ(i))
    points.setXYZ(i, p.x, p.y, p.z)
    colors.push(c.r, c.g, c.b)
  }
  g.computeVertexNormals()
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  skull.part(g, [0, 0, 0], [1, 1, 1], 0xffffff, mat.fur)
  for (let i = 0; i < 3700; i++) {
    const a = seed() * tau,
      u = seed() * 2 - 1,
      r = Math.sqrt(1 - u * u)
    const p = shape(r * sin(a), u, r * cos(a))
    normal.set(p.x * 6, u - 0.44, p.z * 3 - 0.31)
    const s = 0.013 + 0.018 * seed()
    skull.part(
      wisp,
      p.toArray(),
      [0.006, 1, s],
      c.clone().multiplyScalar(0.69 + 0.59 * seed()),
      mat.fur,
      q.setFromUnitVectors(axis, normal.normalize()),
    )
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const y = -0.059 - 0.007 * i
      skull.line(
        [
          [s * 0.056, y, 0.238],
          [s * 0.137, y + 0.014 - i * 0.003, 0.258],
          [s * (0.161 + 0.09 * seed()), y + 0.039 - i * 0.012, 0.268],
        ],
        0.00137,
        0xddd1b4,
        mat.fur,
        5,
      )
    }
  }
}

function panda(parent: T.Group, rest: boolean, scale: number, key: string) {
  const seed = sequence(2097)
  const pose = new Craft(parent, 'Red panda')
  pose.root.scale.setScalar(scale)
  const haunch = new Craft(pose.root, 'Flank')
  const skull = new Craft(pose.root, 'Mask', rest ? [-0.238, 0.264, 0.203] : [0, 0.524, 0.225])
  const ears: T.Group[] = [],
    eyes: T.Group[] = [],
    legs: { bone: T.Group; paw: T.Group; side: number }[] = []
  pelt(
    haunch,
    rest ? [0.053, 0.238, -0.063] : [0, 0.342, -0.061],
    rest ? [0.442, 0.256, 0.362] : [0.217, 0.216, 0.368],
    rust,
    2620,
    seed,
  )
  pelt(
    haunch,
    rest ? [0.032, 0.147, 0.026] : [0, 0.274, -0.024],
    rest ? [0.336, 0.146, 0.296] : [0.193, 0.15, 0.34],
    socks,
    604,
    seed,
  )
  if (rest) pelt(haunch, [0.264, 0.216, 0.124], [0.228, 0.212, 0.223], 0xdd5a19, 570, seed)
  const tail = brush(
    pose.root,
    rest
      ? [
          [0.28, 0.214, -0.203],
          [0.454, 0.181, 0.049],
          [0.37, 0.127, 0.274],
          [0.16, 0.118, 0.421],
          [-0.118, 0.117, 0.468],
          [-0.328, 0.071, 0.431],
        ]
      : [
          [0, 0.341, -0.307],
          [0.133, 0.202, -0.391],
          [0.269, 0.147, -0.319],
          [0.337, 0.121, -0.108],
          [0.339, 0.106, 0.128],
          [0.292, 0.071, 0.269],
        ],
    seed,
  )
  mask(skull, seed)
  for (const s of [-1, 1]) {
    const ear = new Craft(skull.root, 'Ear', [s * 0.148, 0.118, -0.031])
    pelt(ear, [0, 0.063, 0], [0.095, 0.123, 0.066], white, 246, seed, 0.022)
    ear.ball([0, 0.064, 0.033], [0.069, 0.091, 0.035], socks, mat.fur)
    ear.ball([0, 0.03, 0.055], [0.061, 0.039, 0.018], mahogany, mat.fur)
    ears.push(ear.build())
    const eye = new Craft(skull.root, 'Eye', [s * 0.114, 0.012, 0.188])
    eye.ball([0, 0, 0], [0.029, 0.031, 0.021], 0x160f0d)
    eye.ball([-0.008, 0.01, 0.015], [0.008, 0.008, 0.004], 0xfff7e8, mat.glow)
    eyes.push(eye.build())
    skull.line(
      [
        [s * 0.077, -0.002, 0.192],
        [s * 0.105, -0.008, 0.201],
        [s * 0.146, 0.006, 0.178],
      ],
      0.006,
      socks,
      mat.paint,
      7,
    )
    if (rest) {
      pelt(pose, [-0.258 + s * 0.101, 0.066, 0.284], [0.065, 0.061, 0.104], socks, 121, seed, 0.019)
    } else
      for (const end of [-1, 1]) {
        const leg = new Craft(pose.root, 'Leg', [s * 0.123, 0.292, end * 0.195])
        leg.ball([0, -0.092, -0.007], [0.087, 0.145, 0.092], socks, mat.fur)
        const paw = new Craft(leg.root, 'Paw', [0, -0.237, 0])
        paw.ball([0, 0, 0], [0.069, 0.055, 0.111], socks, mat.fur)
        legs.push({ bone: leg.build(), paw: paw.build(), side: s * end })
      }
  }
  skull.ball([0, -0.065, 0.185], [0.092, 0.077, 0.098], white, mat.fur)
  skull.ball([0, -0.036, 0.269], [0.042, 0.034, 0.028], 0x170f0f)
  skull.line(
    [
      [-0.039, -0.077, 0.264],
      [0, -0.085, 0.271],
      [0.039, -0.077, 0.264],
    ],
    0.004,
    brown,
    mat.paint,
    6,
  )
  skull.build()
  haunch.build()
  const root = action(pose.build(), key, 'Red panda')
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
      ground?: (z: number) => number,
    ) {
      response = Math.max(0, response - dt)
      const alert = Math.min(1, response + attention + walking)
      raise += (alert - raise) * (still ? 1 : 1 - Math.exp(-dt * 5))
      const breathe = still ? 0 : sin(2.548 * t)
      const stride = (tau * travel) / 0.525
      haunch.root.scale.y = 1 + 0.028 * breathe + 0.037 * walking * cos(2 * stride)
      skull.root.position.y =
        (rest ? 0.277 + 0.12 * raise : 0.489 + 0.043 * raise) +
        breathe * 0.006 +
        0.011 * walking * cos(stride * 2)
      skull.root.rotation.set(
        rest ? 0.237 - 0.396 * raise : 0.188 + 0.16 * sin(t * 0.868) - 0.34 * raise,
        (rest ? 0.174 : 0.433 * sin(t * 0.68)) + 0.23 * raise * sin(t * 1.53),
        0.093 * cos(t * 1.42),
      )
      if (greeting) {
        skull.root.rotation.y *= 1 - greeting
        skull.root.rotation.x = T.MathUtils.lerp(
          skull.root.rotation.x,
          key === 'cub' ? -0.146 : 0.089,
          greeting,
        )
      }
      tail.rotation.y = sin(1.6 * t) * (0.038 + 0.081 * raise)
      ears.forEach((ear, i) => {
        ear.rotation.z =
          (i ? 1 : -1) * (-0.462 + 0.339 * raise - 0.28 * Math.max(0, sin(1.179 * t + i * 2)) ** 38)
      })
      for (const eye of eyes)
        eye.scale.y = Math.max(
          0.007,
          (rest ? raise : 1) * (still ? 1 : 1 - Math.max(0, cos(t * 2.66)) ** 82),
        )
      for (const { bone, paw, side } of legs) {
        // Diagonal paws plant together. During stance their displacement
        // exactly cancels travel along a straight section of the path.
        const phase = (stride / tau + (side < 0 ? 0.5 : 0)) % 1
        const swing = Math.max(0, 2 * phase - 1)
        const z =
          0.525 * (phase < 0.5 ? 0.25 - phase : 0.5 * swing * swing * (3 - 2 * swing) - 0.25) * walking
        const lift = 0.071 * walking * sin(PI * swing) ** 2
        const angle = -Math.asin(z / 0.237)
        const footZ =
          root.position.z +
          scale * ((bone.position.z + z) * cos(root.rotation.y) - bone.position.x * sin(root.rotation.y))
        const height = ground ? (ground(footZ) - root.position.y) / scale : 0
        bone.rotation.x = angle
        bone.position.y = 0.055 + 0.237 * cos(angle) + height + lift
        paw.rotation.x = -angle
      }
    },
  }
}

export function family(parent: T.Group, roof: T.Group) {
  const adult = panda(roof, true, 1.34, 'panda')
  adult.root.position.set(2.996, 3.197, 0)
  adult.root.rotation.y = 0.16
  const guardian = panda(parent, false, 1.1, 'panda')
  guardian.root.position.set(eastWing + 1.791, railway.landing, 2.187)
  guardian.root.rotation.y = 0.781
  const cub = panda(parent, false, 0.977, 'cub')
  const from = eastWing + railway.left
  const path = new T.CubicBezierCurve3(
    v(from, 0, railway.cableDepth),
    v(from, 0, 2.956),
    v(from, 0, 2.187),
    v(from - 0.512, 0, 2.187),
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
          level + 0.075,
          T.MathUtils.smoothstep(z, 2.47, 2.556),
        )
        return T.MathUtils.lerp(bridge, level + 0.016, T.MathUtils.smoothstep(z, 2.954, 3.055))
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
        (distance * u) / 0.977,
        Math.max(walk, greeting),
        greeting,
        floor,
      )
    },
  }
}
