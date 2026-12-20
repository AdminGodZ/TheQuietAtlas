import { Quaternion, Vector3 } from 'three'
import type R from '@dimforge/rapier3d'
import {
  Physics,
  box,
  cylinder,
  engine,
  position,
  rotation,
  turn,
  xAxis,
  zAxis,
  vec,
  type Position,
} from '../../physics/world.ts'
import { clamp, g, step } from '../../world/motion.ts'
import { WaveField } from '../../physics/waves.ts'
import config from './layout.json' with { type: 'json' }

const { float, buoys, bell, drum } = config
const { PI, sin, cos } = Math
const rho = 1000
export const displacement = (float.height * float.density) / rho
export const trim = float.height / 2 - displacement
const waterplane = PI * float.radius ** 2
export const lanternMass = waterplane * float.density * float.height
export const anchorDepth = 0.821
export const painter = Math.hypot(anchorDepth - float.height / 2 + trim, float.reach)
export const wheelMass = 411
export const wheelInertia = (wheelMass * drum.radius ** 2) / 2
export const toAngle = (q: Quaternion) => 2 * Math.atan2(q.z, q.w)

// Three equal-area annuli. Quadrature about each float's centre includes the
// moment of the displaced water and the velocity of the passing wave.
const stations = Array.from({ length: 24 }, (_, i) => {
  const ring = Math.floor(i / 8)
  const r = float.radius * Math.sqrt((ring + 0.5) / 3)
  const a = (i * PI) / 4 + ring * 0.394
  return vec(r * sin(a), -float.height * 0.5, r * cos(a))
})
function hydro(body: R.RigidBody, water: WaveField) {
  const at = position(body),
    q = rotation(body)
  const velocity = vec().copy(body.linvel()),
    omega = vec().copy(body.angvel())
  const up = vec(0, 1, 0).applyQuaternion(q)
  const point = vec(),
    arm = vec(),
    v = vec(),
    load = vec(),
    force = vec(),
    moment = vec()
  const wind =
    0.073 +
    0.117 * sin(0.712 * water.time + 0.237 * at.z) +
    0.061 * cos(1.106 * water.time + 0.764 * at.x)
  const cross = 0.113 * cos(0.634 * water.time + at.x * 0.427)
  for (const station of stations) {
    arm.copy(station).applyQuaternion(q)
    if (up.y < 0) arm.addScaledVector(up, float.height)
    point.addVectors(at, arm)
    const column = clamp(
      (water.height(point.x, point.z) - point.y) / Math.max(0.00001, Math.abs(up.y)),
      0,
      float.height,
    )
    if (column <= 0) continue
    const mass = (rho * waterplane * column) / stations.length
    arm.addScaledVector(up, (up.y < 0 ? -0.5 : 0.5) * column)
    v.crossVectors(omega, arm).add(velocity)
    const slip = water.verticalSpeed(point.x, point.z) - v.y
    load
      .set((wind - v.x) * 1.74, Math.max(0, g + slip * 8.2), (cross - v.z) * 1.74)
      .multiplyScalar(mass)
    force.add(load)
    moment.add(arm.cross(load))
  }
  body.resetForces(false)
  body.resetTorques(false)
  body.addForce(force, true)
  body.addTorque(moment, true)
}

const at = (a: number[]) => a as Position
function lanterns(p: Physics) {
  return buoys.map(([x, z], i) => {
    const id = 'float-' + i
    const b = p.body(id, [x!, trim, z!], undefined, 0.263, 1.624, false)
    p.shape(
      id,
      b,
      cylinder(float.radius, float.height)
        .setMass(lanternMass)
        .setRestitution(0.26)
        .setFriction(0.297),
    )
    p.shape(id, b, cylinder(0.306, 0.242).setDensity(0), [0, 0.189, 0])
    p.shape(id, b, cylinder(0.125, 0.219).setDensity(0), [0, 0.419, 0])
    p.line(b, vec(x!, -anchorDepth, z!), vec(0, -float.height / 2, 0), painter)
    return b
  })
}

function bells(p: Physics) {
  const b = p.body('bell', at(bell.at), undefined, 0, 0.611)
  p.shape('crown', b, cylinder(0.273, 0.227).setMass(20), [0, -0.322, 0])
  for (const s of [-1, 1]) {
    p.shape(
      'skirt',
      b,
      box(0.108, 0.391, 0.248, 0.021).setMass(13).setRestitution(0.437),
      [0.35 * s, -0.686, 0],
      turn(zAxis, s * 0.196),
    )
  }
  p.hinge(b, zAxis, [-bell.limit, bell.limit])
  const bob = p.body(
    'clapper',
    position(b)
      .add(vec(0, -0.187, 0))
      .toArray(),
    undefined,
    0.065,
    0.531,
  )
  p.shape('clapper', bob, engine.ColliderDesc.ball(0.088).setMass(2.731).setRestitution(0.475), [
    0,
    0.187 - bell.length,
    0,
  ])
  p.hinge(bob, zAxis, [-0.385, 0.385], vec(), b)
  return { bell: b, clapper: bob }
}

export function works(water = new WaveField()) {
  const physics = new Physics()
  water.reset()
  const floats = lanterns(physics)
  const chime = bells(physics)
  const paddle = physics.body('wheel', at(drum.at), undefined, 0, 0.157)
  physics.shape(
    'wheel',
    paddle,
    cylinder(drum.radius, drum.depth).setMass(wheelMass),
    [0, 0, 0],
    turn(xAxis, PI / 2),
  )
  physics.hinge(paddle, zAxis)
  const contacts = new Float64Array(16)
  let wake = 0,
    lastDrop = 0
  type Spray = (x: number, z: number, vx: number, vy: number) => void
  let onSpray: Spray | undefined
  function drag() {
    const w = paddle.angvel().z
    if (Math.abs(w) < 0.00013) return
    let resistance = 0
    const q = toAngle(rotation(paddle))
    for (let i = 0; i < contacts.length; i++) {
      const a = q + (2 * PI * i) / contacts.length
      const u = cos(a),
        v = sin(a)
      if (v > -0.62) {
        contacts[i] = 0
        continue
      }
      const x = drum.at[0]! + u * drum.radius,
        z = drum.at[2]!
      const depth = water.height(x, z) - drum.at[1]! - v * drum.radius
      const wet = clamp(depth / -v, 0, 0.423)
      if (wet > 0) {
        // Integrate 1/2 rho Cd b (r omega)^2 r dr over the submerged blade.
        const areaMoment = (drum.radius ** 4 - (drum.radius - wet) ** 4) * 0.25
        resistance += 0.5 * rho * 1.15 * (drum.depth - 0.307) * areaMoment
        if (contacts[i]! <= 0 && Math.abs(w) > 0.171 && physics.time > lastDrop + 0.067) {
          water.strike(x, z, Math.min(1.15, 0.393 + Math.abs(w) * 0.347))
          lastDrop = physics.time
          onSpray?.(x, z, -v * drum.radius * w, Math.abs(u * drum.radius * w))
        }
      }
      contacts[i] = wet
    }
    const dw = Math.min(Math.abs(w), (step * resistance * w * w) / wheelInertia)
    paddle.applyTorqueImpulse(vec(0, 0, -Math.sign(w) * dw * wheelInertia), false)
  }
  return {
    physics,
    floats,
    paddle,
    water,
    ...chime,
    onSpray(f: Spray) {
      onSpray = f
    },
    ring(power = 1) {
      const shaft = chime.bell
      const w = shaft.angvel().z
      const sign = w < 0 ? -1 : 1
      const dv = clamp(power * 1.74, 0, 2.24 - Math.min(2.24, Math.abs(w)))
      // A tug pulls the clapper out of phase with its heavy yoke.
      shaft.applyTorqueImpulse(vec(0, 0, dv * sign * 3.616), true)
      const target = clamp(-sign * power * 2.042, -2.516, 2.516)
      const change = target - chime.clapper.angvel().z
      const speed = change * (bell.length - 0.187)
      const direction = vec(1, 0, 0).applyQuaternion(rotation(chime.clapper))
      chime.clapper.applyImpulse(direction.multiplyScalar(speed * chime.clapper.mass()), true)
    },
    spin(dir = 1) {
      const w = paddle.angvel().z
      paddle.applyTorqueImpulse(
        vec(0, 0, wheelInertia * (clamp(w + dir * 1.293, -2.144, 2.144) - w)),
        true,
      )
    },
    nudge(i: number, contact?: Vector3) {
      const b = floats[i]!,
        p = position(b)
      const delta = contact ? contact.clone().sub(p).setY(0) : vec(0.071, 0, 0.039)
      delta.clampLength(0, 0.169)
      if (b.linvel().y > -0.147)
        b.applyImpulseAtPoint(vec(0.121, -0.207, 0.139).multiplyScalar(b.mass()), p.add(delta), true)
      water.strike(p.x, p.z, 0.56)
    },
    advance() {
      for (const b of floats) hydro(b, water)
      drag()
      physics.advance()
      water.time = physics.time
      const held = physics.held
      if (held && floats.includes(held) && physics.time > wake) {
        const v = held.linvel(),
          s = Math.hypot(v.x, v.z)
        if (s > 0.18) {
          const p = position(held)
          water.strike(p.x, p.z, Math.min(0.511, s * 0.411))
          wake = physics.time + 0.247
        }
      }
    },
    dispose() {
      physics.dispose()
    },
  }
}
export type Works = ReturnType<typeof works>
