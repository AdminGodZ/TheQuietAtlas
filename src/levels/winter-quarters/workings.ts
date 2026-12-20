import { Physics, box, position, rotation, turn, vec, xAxis, yAxis } from '../../physics/world.ts'
import { clamp, g } from '../../world/motion.ts'
import { iceField } from './river.ts'
import { WaveField } from '../../physics/waves.ts'
import layout from './layout.json' with { type: 'json' }

function cargo(p: Physics) {
  const { at, sledge, chest, heading, trunk, travel, trunkLimit } = layout.camp
  // Both axes run along the snow tracks. Orient the shapes instead of
  // rotating the rigid-body frames, so the hinge and rail share an axis.
  const yaw = turn(yAxis, heading),
    axis = xAxis.clone().applyQuaternion(yaw)
  const offset = (x: number, y: number, z: number) => vec(x, y, z).applyQuaternion(yaw).toArray()
  const origin = vec().fromArray(sledge).applyQuaternion(yaw).add(vec().fromArray(at))
  const start = origin.clone().addScaledVector(axis, -travel)
  const runner = p.body('sledge', start.toArray())
  const rail = p.slide(runner, axis, 2 * travel)
  runner.setTranslation(origin, true)
  p.shape('bed', runner, box(2.094, 0.11, 1.032, 0.015).setMass(21), offset(0, 0.341, 0), yaw)
  const load = vec().fromArray(chest)
  p.shape(
    'provisions',
    runner,
    box(1.09, 0.612, 0.762, 0.018).setMass(14),
    offset(load.x, load.y + 0.312, load.z),
    yaw,
  )
  for (const sign of [-1, 1]) {
    p.shape(
      'iron shoe',
      runner,
      box(2.074, 0.096, 0.091, 0.012).setMass(2.23),
      offset(-0.093, 0.052, 0.397 * sign),
      yaw,
    )
  }
  const pivot = load.add(vec().fromArray(trunk)).applyQuaternion(yaw).add(origin)
  const lid = p.body('trunk', pivot.toArray())
  p.shape('oak lid', lid, box(1.103, 0.157, 0.726, 0.016).setMass(3.98), offset(0, 0.073, 0.387), yaw)
  const hinge = p.hinge(lid, axis, [-trunkLimit, 0], vec(), runner)
  let target = 0,
    angle = 0
  return {
    axis,
    runner,
    lid,
    get target() {
      return target
    },
    get angle() {
      return angle
    },
    get distance() {
      return position(runner).sub(origin).dot(axis)
    },
    get tilt() {
      const q = rotation(lid)
      return -2 * Math.atan2(axis.x * q.x + axis.z * q.z, q.w)
    },
    slide(x: number) {
      target = clamp(x, -travel, travel)
    },
    open(a: number) {
      angle = clamp(a, 0, trunkLimit)
    },
    drive() {
      rail.configureMotorPosition(target + travel, 98, 19.68)
      // Include the gravitational moment of the lid about its actual bore.
      const height = 0.073,
        arm = 0.387
      const inertiaPerMass = (0.726 ** 2 + 0.157 ** 2) / 12 + height ** 2 + arm ** 2
      const balance = (g * (arm * Math.cos(angle) - height * Math.sin(angle))) / inertiaPerMass
      hinge.configureMotorPosition(-angle - balance / 151, 151, 23.35)
    },
  }
}
export function winterWorld(water = new WaveField()) {
  const physics = new Physics()
  water.reset()
  const ice = iceField(physics, water),
    freight = cargo(physics)
  let wake = 0
  return {
    physics,
    ice,
    water,
    freight,
    advance() {
      ice.advance()
      freight.drive()
      physics.advance()
      water.time = physics.time
      const held = physics.held
      if (held && water.time >= wake && ice.bodies.includes(held)) {
        const at = held.translation(),
          u = held.linvel()
        const speed = Math.hypot(u.x, u.z)
        if (speed > 0.21) {
          wake = water.time + 0.213
          water.strike(at.x, at.z, Math.min(0.427, speed * 0.294))
        }
      }
    },
    dispose() {
      physics.dispose()
    },
  }
}
export type Workings = ReturnType<typeof winterWorld>
