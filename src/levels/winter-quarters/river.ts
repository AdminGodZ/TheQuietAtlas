import type R from '@dimforge/rapier3d'
import { Vector3 } from 'three'
import { clamp, g } from '../../world/motion.ts'
import { Physics, box, engine, vec, yAxis, turn, position, rotation } from '../../physics/world.ts'
import type { WaveField } from '../../physics/waves.ts'

const { sin, cos } = Math
export const river = (z: number) => 3.54 - 0.29 * z + 0.338 * sin(0.94 * z + 0.46)
export const lead = (z: number) => {
  const gap =
    0.923 + 0.117 * sin(z * 2.017) + 0.075 * cos(z * 4.073) + 0.119 * Math.exp(-((z - 3.32) ** 2))
  return gap * clamp((7.589 - Math.abs(z)) / 0.95, 0.013, 1)
}
export const shoreX = (z: number, side: number) => river(z) + side * lead(z)
// Centre the prism and each lifting column at the polygon's area centroid.
const outline = [
  [-0.583, -0.181],
  [-0.411, -0.389],
  [-0.114, -0.446],
  [0.371, -0.342],
  [0.543, -0.154],
  [0.486, 0.267],
  [0.165, 0.421],
  [-0.382, 0.392],
] as const
export const pieces = [
  { z: 3.264, size: 1, yaw: 0.074 },
  { z: 5.37, size: 0.573, yaw: 1.17 },
  { z: 0.463, size: 0.581, yaw: -0.621 },
  { z: -2.129, size: 0.517, yaw: 0.345 },
  { z: -4.776, size: 0.846, yaw: 1.66 },
  { z: -5.824, size: 0.417, yaw: -0.244 },
]
const twiceArea = (a: readonly number[], b: readonly number[]) => a[0]! * b[1]! - a[1]! * b[0]!
const wedges = outline.map((a, i) => {
  const b = outline[(i + 1) % outline.length]!
  return { a, b, area: twiceArea(a, b) / 2 }
})
const area = wedges.reduce((n, w) => n + w.area, 0)
const cx = wedges.reduce((n, { a, b, area }) => n + ((a[0] + b[0]) * area) / 3, 0) / area
const cz = wedges.reduce((n, { a, b, area }) => n + ((a[1] + b[1]) * area) / 3, 0) / area
export const rim = outline.map(([x, z]) => [x - cx, z - cz] as const)
export const iceThickness = 0.256
const rho = 917
export const freeboard = iceThickness * (1 - rho / 1000)
export const waterplaneArea = area
export function cutting(i: number) {
  const { size } = pieces[i]!
  return new Float32Array(
    rim.flatMap(([x, z]) =>
      [-1, 1].flatMap((sign) => [x * size, sign * iceThickness * size * 0.5, z * size]),
    ),
  )
}

// Integrate the hydrostatic pressure over 24 columns obtained by three-point
// quadrature of each triangle in the waterplane. Sum the moment of each lift
// about the floe centre. Relative velocity dissipates both roll and heave.
const columns = wedges.flatMap(({ a, b, area }) =>
  [
    [4, 1],
    [1, 4],
    [1, 1],
  ].map(([u, v]) => ({
    point: vec(
      (a[0] * u! + b[0] * v!) / 6 - cx,
      -iceThickness * 0.5,
      (a[1] * u! + b[1] * v!) / 6 - cz,
    ),
    area: area / 3,
  })),
)

function buoyancy(body: R.RigidBody, i: number, water: WaveField) {
  const { size } = pieces[i]!
  const rot = rotation(body),
    at = position(body),
    arm = vec(),
    point = vec(),
    force = vec(),
    acc = vec(),
    torque = vec()
  const velocity = vec(),
    linear = vec().copy(body.linvel()),
    omega = vec().copy(body.angvel())
  const up = vec(0, 1, 0).applyQuaternion(rot)
  const time = water.time
  const current =
    0.027 + 0.126 * cos(0.831 * at.z - time * 0.486) + 0.049 * sin(time * 1.23 + at.z * 0.487)
  const sideways =
    current * (-0.29 + 0.31772 * cos(0.94 * at.z + 0.46)) + 0.043 * sin(time * 0.764 + at.z)
  for (const c of columns) {
    arm.copy(c.point).multiplyScalar(size).applyQuaternion(rot)
    if (up.y < 0) arm.addScaledVector(up, iceThickness * size)
    point.addVectors(at, arm)
    const h = clamp(
      (water.height(point.x, point.z) - point.y) / Math.max(1e-6, Math.abs(up.y)),
      0,
      iceThickness * size,
    )
    if (h <= 0) continue
    const weight = 1000 * c.area * size * size * h
    arm.addScaledVector(up, up.y < 0 ? -h * 0.5 : h * 0.5)
    velocity.crossVectors(omega, arm).add(linear)
    const relative = water.verticalSpeed(point.x, point.z) - velocity.y
    force
      .set(
        1.84 * (sideways - velocity.x),
        Math.max(0, g + relative * 5.79),
        1.84 * (current - velocity.z),
      )
      .multiplyScalar(weight)
    acc.add(force)
    torque.add(arm.cross(force))
  }
  // Apply gravity and displacement during the same internal solver slices.
  body.resetForces(false)
  body.resetTorques(false)
  body.addForce(acc, true)
  body.addTorque(torque, true)
}

export function iceField(p: Physics, water: WaveField) {
  for (const sign of [-1, 1]) {
    const count = 86
    for (let j = 0; j < count; j++) {
      const z0 = -7.562 + (15.124 * j) / count,
        z1 = z0 + 15.124 / count
      const x0 = shoreX(z0, sign),
        x1 = shoreX(z1, sign)
      const a = Math.atan2(x1 - x0, z1 - z0)
      p.solid(
        'frozen shelf',
        box(0.203, 1.12, Math.hypot(x1 - x0, z1 - z0) + 0.067, 0.023).setFriction(0.196),
        [(x0 + x1) * 0.5 + sign * 0.028, -0.261, (z0 + z1) * 0.5],
        turn(yAxis, a),
      )
    }
  }
  const bodies = pieces.map(({ z, yaw, size }, i) => {
    const initial = vec(river(z), (freeboard - iceThickness * 0.5) * size, z)
    const b = p.body('floe-' + i, initial.toArray(), turn(yAxis, yaw), 0.118, 1.614)
    const hull = engine.ColliderDesc.roundConvexHull(cutting(i), 0.017)!
    hull
      .setMass(rho * area * iceThickness * size ** 3)
      .setFriction(0.23)
      .setRestitution(0.219)
    p.shape('ice-' + i, b, hull)
    return b
  })
  return {
    bodies,
    advance() {
      bodies.forEach((b, i) => buoyancy(b, i, water))
    },
    tap(i: number, contact?: Vector3) {
      const b = bodies[i]!,
        at = position(b)
      const r = contact ? contact.clone().sub(at) : vec(0.137, 0.046, 0.021)
      r.clampLength(0, 0.154 * pieces[i]!.size)
      if (b.linvel().y > -0.39 && at.y > -0.17 * pieces[i]!.size) {
        b.applyImpulseAtPoint(vec(0.081, -0.294, 0.135).multiplyScalar(b.mass()), at.add(r), true)
      }
    },
  }
}
