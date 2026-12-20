import { Quaternion } from 'three'
import {
  Physics,
  engine,
  box,
  cylinder,
  vec,
  position,
  rotation,
  turn,
  zAxis,
  yAxis,
  xAxis,
  type Position,
} from '../../physics/world.ts'
import { floatHull, hydrostatics, paddleTorque } from '../../physics/water.ts'
import { Tether } from '../../physics/tether.ts'
import { HullOpening, WaveField } from '../../physics/waves.ts'
import { step, g, clamp } from '../../world/motion.ts'
import site from './layout.json' with { type: 'json' }
const { axle, ferry, trestle } = site
const { mass, probes } = hydrostatics(ferry.sections)
const yaw = turn(yAxis, ferry.yaw)
const at = (v: number[]) => v as Position
const points: number[] = []
for (const [z, beam, keel, rim] of ferry.sections as [number, number, number, number][]) {
  for (let i = -6; i <= 6; i++) {
    const u = i / 6
    points.push(u * beam, keel + (rim - keel) * Math.abs(u) ** 2.18, z)
  }
  points.push(beam, rim + 0.074, z, -beam, rim + 0.074, z)
}
export const inertia = 192
const rad = (b: ReturnType<typeof rotation>) => 2 * Math.atan2(b.z, b.w)
export function riverWorld(lake = new WaveField()) {
  const physics = new Physics()
  const hull = physics.body('skiff', at(ferry.at), yaw, 0.274, 1.12, false)
  const boundary = engine.ColliderDesc.roundConvexHull(new Float32Array(points), 0.041)!
  boundary.setMassProperties(
    mass,
    vec(0, -0.08, 0),
    vec(0.837 * mass, 0.936 * mass, 0.124 * mass),
    new Quaternion(),
  )
  physics.shape('ferry', hull, boundary.setFriction(0.388).setRestitution(0.19))
  for (const d of [-1, 1]) {
    physics.shape('bow', hull, cylinder(0.074, 0.437).setDensity(0), [0, 0.311, d * 1.759])
  }
  physics.solid('jetty', box(trestle.dx, 0.676, trestle.dz, 0.041), [
    trestle.at[0]!,
    0.159,
    trestle.at[2]!,
  ])
  physics.solid('bank', box(7.577, 1.94, 1.367, 0.189), [-4.357, 0.567, 4.51])
  const opening = new HullOpening(ferry.sections)
  lake.hull = opening
  const lines = site.lines.map(({ pin, hook, length }) => {
    const base = vec().fromArray(pin),
      tie = vec().fromArray(hook)
    physics.solid('cleat', cylinder(0.113, 0.885), [base.x, 0.269, base.z - 0.104])
    physics.shape('fairlead', hull, engine.ColliderDesc.ball(0.059).setDensity(0), at(hook))
    return new Tether(physics, hull, base, tie, length, (p, toWorld, toLocal, center) => {
      p.sub(center).applyQuaternion(toLocal)
      const b = 0.541 * (1 - 0.934 * (Math.abs(p.z) / 1.784) ** 2.125)
      const top = 0.358 + 0.159 * (p.z / 1.784) ** 2
      p.x = Math.max(p.x, b + 0.047 - 1.467 * Math.max(0, p.y - top))
      p.applyQuaternion(toWorld).add(center)
    })
  })
  const bells = (
    [
      ['bell', site.bell],
      ['chime', site.windbell],
    ] as const
  ).map(([name, s]) => {
    const b = physics.body(name, at(s.at), undefined, 0, name === 'bell' ? 0.763 : 0.416, false)
    const heavy = name === 'bell'
    physics.shape(
      name,
      b,
      cylinder(heavy ? 0.167 : 0.138, heavy ? 0.233 : 0.302).setMass(heavy ? 2.582 : 0.564),
      [0, heavy ? -0.246 : -0.327, 0],
    )
    physics.shape('cord', b, box(0.021, 0.736, 0.021).setMass(0.064), [0, -0.417, 0])
    physics.hinge(b, zAxis, [-s.limit, s.limit])
    const impulse = (amount: number, still: boolean) => {
      if (still) b.setRotation(turn(zAxis, Math.abs(b.rotation().z) > 0.05 ? 0 : 0.287), true)
      else
        b.applyTorqueImpulse(
          vec(0, 0, clamp(amount, -4, 4) * b.mass() * (heavy ? 0.079 : 0.126)),
          true,
        )
    }
    return { name, b, s, impulse }
  })
  const wheel = physics.body('waterwheel', at(axle.at), new Quaternion(), 0, 0.146, false)
  const shape = cylinder(axle.radius, 0.841).setMassProperties(
    166,
    vec(),
    vec(112, 112, inertia),
    new Quaternion(),
  )
  physics.shape('wheel', wheel, shape, [0, 0, 0], turn(xAxis, Math.PI / 2))
  physics.hinge(wheel, zAxis)
  const bearing = vec().fromArray(axle.at)
  // The paddle integral uses an X axle. Rotate its sample frame about Y
  // so the same blade law applies to the wheel facing the rear shore.
  const rotated = {
    height: (x: number, z: number) => lake.height(-z, x),
    verticalSpeed: (x: number, z: number) => lake.verticalSpeed(-z, x),
  }
  const pin: Position = [bearing.z, bearing.y, -bearing.x]
  const head = 0.791,
    openingArea = 0.0157,
    arm = 0.711
  const speed = Math.sqrt(2 * g * head)
  const flow = speed * openingArea
  const splashInterval = 0.243
  let splash = 0
  const reset = () => {
    physics.release()
    lake.reset()
    lake.hull = opening
    for (const b of [wheel, hull]) {
      b.setTranslation(b === wheel ? bearing : vec().fromArray(ferry.at), true)
      b.setRotation(b === wheel ? new Quaternion() : yaw, true)
      b.setLinvel(vec(), true)
      b.setAngvel(vec(), true)
      b.resetForces(false)
      b.resetTorques(false)
    }
    for (const { b, s } of bells) {
      b.setTranslation(vec().fromArray(s.at), true)
      b.setRotation(new Quaternion(), true)
      b.setLinvel(vec(), true)
      b.setAngvel(vec(), true)
    }
    wheel.setAngvel(vec(0, 0, -0.541), true)
    splash = 0
    opening.pose(position(hull), rotation(hull))
  }
  reset()
  return {
    physics,
    hull,
    wheel,
    bells,
    lines,
    lake,
    opening,
    reset,
    nudge(power = 1) {
      const v = hull.linvel()
      if (Math.abs(v.x) < 0.35 && Math.abs(v.z) < 0.35)
        hull.applyImpulseAtPoint(
          vec(0.181, -0.132, 0.244).multiplyScalar(power * mass),
          position(hull).add(vec(0.43, 0.063, 0)),
          true,
        )
      const p = hull.translation()
      lake.strike(p.x, p.z + 0.436, 0.911)
    },
    spin(direction = -1) {
      const omega = wheel.angvel().z
      wheel.applyTorqueImpulse(
        vec(0, 0, clamp(direction * 0.782, -2.41 - omega, 2.41 - omega) * inertia),
        true,
      )
    },
    advance() {
      lake.time += step
      floatHull(hull, probes, lake)
      lines.forEach((line) => line.pull())
      const omega = wheel.angvel().z
      const slip = speed + omega * arm
      const waterTorque = -1000 * flow * arm * Math.max(0, slip)
      const drag = paddleTorque(rotated, pin, axle, rad(rotation(wheel)), omega, 0)
      const torque = waterTorque + drag - 10.21 * omega
      wheel.applyTorqueImpulse(
        vec(0, 0, clamp(torque * step, -inertia * 0.141, inertia * 0.141)),
        true,
      )
      physics.advance()
      opening.pose(position(hull), rotation(hull))
      splash += step
      if (splash > splashInterval && Math.abs(omega) > 0.233) {
        splash = 0
        lake.strike(bearing.x - 0.711, bearing.z, 0.51)
      }
    },
    dispose() {
      if (lake.hull === opening) lake.hull = undefined
      physics.dispose()
    },
  }
}
