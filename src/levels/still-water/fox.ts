import * as T from 'three'
import { action, Craft, mat, panel, v, PI, sin, cos, tau, sequence, type Point } from '../../world/craft'
import { roofHeight } from '../../world/understory'

// A curled red fox. All lengths below are in the animal's own frame, with
// +Z pointing down the pitch of the roof. The handles for the ears, neck and
// chest are separate so the sleeping pose remains planted when the fox wakes.
export function fox(parent: T.Group) {
  const den = new Craft(parent, 'Roof garden', [0.51, roofHeight(0.51, 1.69) + 0.07, 1.69])
  den.root.rotation.set(0.344, 0.15, -0.045)
  den.root.scale.setScalar(1.27)
  const seed = sequence(285),
    ivory = 0xfff0cb,
    russet = 0xd15b1f,
    black = 0x1c1618
  const hair = panel([-0.5, 0, 0, 0.5, 0, 0, 0, 0, 1], [0, 1, 2])
  const fur = new T.SphereGeometry(1, 26, 16)
  const body = new Craft(den.root, 'Flank'),
    head = new Craft(den.root, 'Head', [-0.265, 0.279, 0.135])
  const direction = v(),
    q = new T.Quaternion(),
    zAxis = v(0, 0, 1)
  function tuft(part: Craft, base: T.Vector3, flow: T.Vector3, color: T.Color, scalar: number) {
    q.setFromUnitVectors(zAxis, flow.normalize())
    part.part(hair, base.toArray(), [0.0067 * scalar, 1, 0.047 * scalar], color, mat.fur, q)
  }
  function hide(part: Craft, center: Point, radius: Point, tint: number, count: number, cheeks = false) {
    const middle = v(...center),
      scale = v(...radius)
    part.part(fur, center, radius, tint, mat.fur)
    const position = v(),
      c = new T.Color()
    for (let i = 0; i < count; i++) {
      const az = seed() * tau,
        dy = 2 * seed() - 1,
        r = Math.sqrt(1 - dy * dy)
      direction.set(cos(az) * r, dy, sin(az) * r)
      position.copy(direction).multiply(scale).multiplyScalar(1.008).add(middle)
      let tone = tint
      if (cheeks) {
        if (direction.y < -0.025 - 0.15 * direction.z + 0.07 * seed()) tone = ivory
        direction.x *= 1.52
        direction.z -= 0.84
        direction.y -= 0.55
      } else {
        direction.z -= 0.53
        direction.x += 0.54
      }
      c.set(tone).multiplyScalar(0.69 + seed() * 0.8)
      tuft(part, position, direction, c, 0.38 + seed() * 0.54)
    }
  }
  // Nest and back haunch, smaller forepaws tucked beneath the muzzle.
  const moss = new T.IcosahedronGeometry(1, 0)
  for (let i = 0; i < 200; i++) {
    const a = seed() * tau,
      r = Math.sqrt(seed())
    den.part(
      moss,
      [r * 0.737 * cos(a), -0.067, r * 0.585 * sin(a)],
      [0.083, 0.065, 0.075],
      i % 2 ? 0x6a7828 : 0x4a5c16,
      mat.leaf,
    )
  }
  hide(body, [0.04, 0.26, -0.098], [0.543, 0.307, 0.391], 0xbc521c, 5180)
  hide(body, [0.29, 0.233, 0.051], [0.318, 0.261, 0.338], russet, 2450)
  for (const s of [-1, 1]) {
    den.ball([-0.267 + s * 0.115, 0.078, 0.322], [0.086, 0.058, 0.124], ivory, mat.fur)
  }
  // Tufts along the curved tail follow the spine of the tail. The last
  // quarter makes a cream brush that rests just beneath the nose.
  const curve = new T.CatmullRomCurve3([
    v(0.32, 0.267, -0.218),
    v(0.526, 0.195, -0.013),
    v(0.459, 0.17, 0.231),
    v(0.251, 0.157, 0.387),
    v(0.037, 0.114, 0.467),
    v(-0.195, 0.083, 0.505),
  ])
  const radius = (u: number) => 0.016 + 0.14 * (1 - u ** 6) ** 0.59 + 0.035 * sin(u * PI)
  const path = new T.TubeGeometry(curve, 54, 1, 32)
  const points = path.getAttribute('position')
  const shades: number[] = []
  const color = new T.Color(),
    axis = v(),
    tangent = v()
  for (let i = 0; i < points.count; i++) {
    const u = Math.floor(i / 33) / 54
    const center = curve.getPointAt(u)
    const offset = axis.fromBufferAttribute(points, i).sub(center).normalize()
    const p = center.clone().addScaledVector(offset, radius(u))
    points.setXYZ(i, p.x, p.y, p.z)
    color
      .set(u > 0.727 + (seed() - 0.5) * 0.079 ? ivory : russet)
      .multiplyScalar(0.69 + 0.23 * offset.y + 0.14 * seed())
    shades.push(color.r, color.g, color.b)
    tangent.copy(curve.getTangentAt(u))
    for (let j = 0; j < 4; j++) {
      const radial = offset.clone().applyAxisAngle(tangent, seed() * 0.22)
      const direction = tangent.clone().addScaledVector(radial, 0.71)
      if (u > 0.97) continue
      tuft(
        den,
        center
          .clone()
          .addScaledVector(radial, radius(u))
          .addScaledVector(tangent, seed() * 0.033),
        direction,
        color.clone().multiplyScalar(0.73 + 0.8 * seed()),
        seed() * 0.67 + 0.47,
      )
    }
  }
  path.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  path.computeVertexNormals()
  den.part(path, [0, 0, 0], [1, 1, 1], 0xffffff, mat.fur)
  hide(body, [-0.26, 0.203, 0.149], [0.162, 0.16, 0.179], ivory, 844)
  hide(head, [0, 0, 0], [0.238, 0.203, 0.201], 0xe77826, 2940, true)
  head.ball([0, -0.076, 0.161], [0.124, 0.087, 0.149], ivory, mat.fur)
  head.ball([0, -0.043, 0.175], [0.078, 0.061, 0.124], 0xe8943b, mat.fur)
  head.ball([0, -0.045, 0.286], [0.045, 0.033, 0.035], black, mat.paint)
  const ears: T.Group[] = [],
    eyes: T.Group[] = []
  for (const s of [-1, 1]) {
    const ear = new Craft(head.root, 'Ear', [s * 0.135, 0.114, -0.052])
    const tri = new T.ConeGeometry(0.112, 0.239, 10)
    ear.part(tri, [0, 0.084, 0], [1, 1, 0.66], 0x492219, mat.fur)
    ear.part(tri, [0, 0.052, 0.029], [0.95, 0.91, 0.52], russet, mat.fur)
    ear.part(
      panel([-0.065, 0, 0.064, 0, 0.15, 0.041, 0.065, 0, 0.064], [0, 1, 2]),
      [0, 0, 0.012],
      [1, 1, 1],
      0x643322,
      mat.fur,
    )
    ears.push(ear.build())
    const eye = new Craft(head.root, 'Eye', [s * 0.114, 0.007, 0.17])
    eye.ball([0, 0, 0], [0.027, 0.029, 0.017], black)
    eye.ball([-0.006, 0.009, 0.014], [0.007, 0.007, 0.004], 0xffedb9, mat.glow)
    eyes.push(eye.build())
    head.line(
      [
        [s * 0.064, -0.002, 0.192],
        [s * 0.108, -0.013, 0.182],
        [s * 0.158, 0.009, 0.15],
      ],
      0.01,
      black,
      mat.paint,
      8,
    )
    head.ball([s * 0.117, 0.062, 0.158], [0.037, 0.015, 0.013], 0xffcc76, mat.fur)
  }
  body.build()
  head.build()
  const root = action(den.build(), 'fox', 'Sleeping fox')
  let awake = 0,
    alert = 0
  return {
    wake(still: boolean) {
      awake = still && awake ? 0 : 4.9
    },
    reset() {
      awake = 0
      alert = 0
    },
    step(t: number, dt: number, still: boolean) {
      awake = Math.max(0, awake - dt)
      const want = awake > 0 ? Math.min(1, awake / 1.2) : 0
      alert += (want - alert) * (still ? 1 : 1 - Math.exp(-dt * 4))
      const breath = still ? 0 : sin(2.22 * t)
      body.root.scale.y = 1 + 0.023 * breath
      head.root.position.y = 0.276 + alert * 0.144 + 0.004 * breath
      head.root.rotation.set(
        0.096 - 0.37 * alert,
        0.028 + alert * (0.28 + 0.3 * sin(t * 1.76)),
        0.105 - 0.16 * alert,
      )
      ears.forEach((ear, i) => {
        const flick = still ? 0 : Math.max(0, cos(1.01 * t + i * 2)) ** 42
        ear.rotation.z = (i ? 1 : -1) * (-0.45 + 0.26 * alert - 0.32 * flick)
      })
      for (const eye of eyes)
        eye.scale.y = Math.max(0.01, alert * (still ? 1 : 1 - Math.max(0, sin(t * 3)) ** 64))
      root.updateMatrixWorld()
    },
  }
}
