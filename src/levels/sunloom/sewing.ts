import { Physics, vec, cylinder, xAxis, zAxis, turn, rotation } from '../../physics/world.ts'
import { step, clamp } from '../../world/motion.ts'
import layout from './layout.json' with { type: 'json' }

const { machine: m, bell, spool } = layout
export function pose(angle: number) {
  const y = m.wheel[1]! + Math.cos(angle) * m.eccentric
  const pinZ = Math.sin(angle) * m.eccentric
  const dz = pinZ - m.guide[2]!
  const rise = Math.sqrt(m.rod ** 2 - dz ** 2)
  return { y, pinZ, needle: y - rise, tilt: Math.atan2(dz, rise) }
}
export const inertia = 257.2
export function works() {
  const p = new Physics()
  const middle = vec().fromArray(m.at)
  const hub = middle.clone().add(vec().fromArray(m.wheel))
  const wheel = p.body('flywheel', hub.toArray(), undefined, 0, 0.022, false)
  p.shape(
    'wheel',
    wheel,
    cylinder(m.radius, 0.456).setMassProperties(99, vec(), vec(137, inertia, 137), turn(xAxis, 0)),
    [0, 0, 0],
    turn(zAxis, -Math.PI / 2),
  )
  p.hinge(wheel, xAxis)
  const fence = vec().fromArray(bell.at)
  const b = p.body('bell', fence.toArray(), undefined, 0, 0.753, false)
  p.shape('bell', b, cylinder(0.133, 0.297).setMass(1.672), [0, -0.326, 0])
  p.hinge(b, zAxis, [-bell.limit, bell.limit])
  const yarn = p.body('yarn', vec().fromArray(spool.at).toArray(), undefined, 0.241, 0.416, false)
  p.shape(
    'wool',
    yarn,
    cylinder(spool.radius, 0.437).setMass(0.993).setFriction(0.673),
    [0, 0, 0],
    turn(zAxis, Math.PI / 2),
  )
  const rail = p.slide(yarn, xAxis, spool.span)
  const axle = p.body(
    'reel',
    middle.clone().add(vec().fromArray(m.spool)).toArray(),
    undefined,
    0,
    0.226,
    false,
  )
  p.shape('spool', axle, cylinder(1.285, 2.792).setMass(137), [0, 1.396, 0])
  p.hinge(axle, vec(0, 1, 0))
  let angle = 0,
    assist = 0,
    paused = false
  const spin = (d = 1) => {
    const speed = wheel.angvel().x
    wheel.applyTorqueImpulse(
      vec(clamp(d * 1.476, -3.756 - speed, 3.756 - speed) * inertia, 0, 0),
      true,
    )
    assist = 1.842
  }
  let yarnAt = spool.span * 0.36
  function reset() {
    angle = assist = 0
    paused = false
    wheel.setAngvel(vec(m.speed, 0, 0), true)
    axle.setAngvel(vec(0, -0.249, 0), true)
    yarnAt = spool.span * 0.36
    yarn.setTranslation(vec().fromArray(spool.at).addScaledVector(xAxis, yarnAt), true)
    rail.configureMotorPosition(yarnAt, 31, 6.68)
  }
  function manual() {
    angle += Math.PI / 3
    wheel.setRotation(turn(xAxis, angle), true)
    wheel.setAngvel(vec(), true)
  }
  return {
    p,
    wheel,
    axle,
    b,
    yarn,
    reset,
    spin,
    manual,
    get angle() {
      return angle
    },
    get paused() {
      return paused
    },
    pedal() {
      paused = !paused
      assist = 0
    },
    pushBell() {
      b.applyTorqueImpulse(vec(0, 0, 0.537), true)
    },
    tug(instant: boolean) {
      yarnAt = yarnAt < spool.span / 2 ? spool.span : 0
      rail.configureMotorPosition(yarnAt, 32, 6.74)
      if (instant) yarn.setTranslation(vec().fromArray(spool.at).addScaledVector(xAxis, yarnAt), true)
    },
    tick() {
      const before = rotation(wheel)
      const omega = wheel.angvel().x
      // The flywheel coasts under a hand pull. The treadle restores shaft
      // speed with bounded torque, with more resistance near bottom dead centre.
      const target = paused ? 0 : m.speed
      if (p.held !== wheel) {
        const drive = clamp(2.31 * (target - omega), -2.427, 2.427) * (assist > 0 ? 0.238 : 1)
        const friction = omega * 0.211 * Math.max(0, -Math.cos(angle)) ** 6
        wheel.applyTorqueImpulse(vec(inertia * step * (drive - friction), 0, 0), true)
      }
      assist = Math.max(0, assist - step)
      if (p.held !== axle)
        axle.applyTorqueImpulse(vec(0, (-omega * 0.121 - axle.angvel().y) * step * 123, 0), true)
      p.advance()
      const diff = rotation(wheel).multiply(before.invert())
      angle += 2 * Math.atan2(diff.x * Math.sign(diff.w), Math.abs(diff.w))
    },
  }
}
