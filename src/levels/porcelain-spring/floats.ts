import type R from '@dimforge/rapier3d'
import { Quaternion } from 'three'
import {
  Physics,
  engine,
  vec,
  position,
  rotation,
  zAxis,
  yAxis,
  turn,
  cylinder,
  box,
  type Position,
} from '../../physics/world.ts'
import { clamp, g, step } from '../../world/motion.ts'
import { WaveField } from '../../physics/waves.ts'
import site from './layout.json' with { type: 'json' }

const { cos, sin, PI } = Math
const { bucket, rocker, baths } = site
const waterDensity = 997
export const scale = 0.516
export const bathLevel = (i: number) => baths[i]!.center[1]!
const radius = 0.16
const yuzuDensity = 623
const yuzuMass = (yuzuDensity * 4 * PI * radius ** 3) / 3
const barrelMass = waterDensity * PI * bucket.r ** 2 * (bucket.h / 2 - bucket.at[1]! + bathLevel(3))

function banks(p: Physics, index: number) {
  const { center, rx, rz } = baths[index]!
  const middle = vec().fromArray(center)
  const point = (t: number) => vec((rx - 0.249) * cos(t), 0, (rz - 0.239) * sin(t)).add(middle)
  for (let i = 0; i < 48; i++) {
    const a = point((2 * PI * i) / 48),
      b = point((2 * PI * (i + 1)) / 48)
    const diff = b.clone().sub(a)
    const sill = index === 3 && a.z < 1.924
    p.solid(
      'rim',
      box(diff.length() + 0.052, sill ? 0.799 : 1.143, 0.107, 0.021),
      a
        .lerp(b, 0.5)
        .addScaledVector(yAxis, sill ? -0.296 : 0)
        .toArray(),
      turn(yAxis, Math.atan2(diff.z, -diff.x)),
    )
  }
  p.solid('floor', box(2 * rx, 0.178, 2 * rz), [middle.x, middle.y - 0.664, middle.z])
}
function cradles(p: Physics) {
  banks(p, 0)
  banks(p, 3)
  for (const { at, yaw, size } of site.family) {
    for (const [offset, r] of [
      [-0.422, 0.709],
      [0.041, 0.699],
      [0.447, 0.611],
    ] as const) {
      const d = size * offset
      p.solid('bather', cylinder(r * size, 0.832), [
        at[0]! + d * sin(yaw),
        at[1]!,
        at[2]! + d * cos(yaw),
      ])
    }
  }
  // Raised sill behind the bamboo spout and clearance at its feet.
  p.solid('bamboo', box(2.79, 0.746, 0.854), [7.251, 1.323, 1.392])
  p.solid('lantern', cylinder(0.319, 0.993), [8.544, 1.715, 2.767])
  p.solid('bank', cylinder(0.535, 0.85), [5.435, 1.624, 1.993])
  p.solid('bank', cylinder(0.443, 1.08), [-4.227, 1.481, 4.779])
}

function fruitForce(b: R.RigidBody, water: WaveField, index: number, phase: number) {
  const center = position(b),
    v = b.linvel()
  const h = clamp(
    radius + bathLevel(index) + scale * water.height(center.x, center.z) - center.y,
    0,
    2 * radius,
  )
  // Volume of the submerged spherical cap, with drag relative to the
  // orbital motion of the surface. ρ V g applied at the centre of buoyancy.
  const displaced = waterDensity * PI * h * h * (radius - h / 3)
  const up = scale * water.verticalSpeed(center.x, center.z)
  const drift = water.time * 0.784 + phase
  const d = vec(0.062 * cos(drift) - v.x, 0, 0.048 * sin(0.873 * drift) - v.z)
  d.multiplyScalar(displaced * 2.741)
  d.y = displaced * Math.max(0, g + 9.11 * (up - v.y))
  b.resetForces(false)
  b.addForce(d, true)
}
const keel = Array.from({ length: 24 }, (_, j) => {
  const a = (2 * PI * j) / 8 + Math.floor(j / 8) * 0.372
  const r = bucket.r * Math.sqrt((Math.floor(j / 8) + 0.5) / 3)
  return vec(cos(a) * r, -bucket.h * 0.5, sin(a) * r)
})
// Integrate the submerged part of each patch independently. A torque
// around the bucket centre comes from their unequal lift on a passing wave.
function floatForce(b: R.RigidBody, water: WaveField) {
  const center = position(b),
    q = rotation(b),
    v = vec().copy(b.linvel()),
    omega = vec().copy(b.angvel())
  const up = vec().copy(yAxis).applyQuaternion(q)
  const force = vec(),
    torque = vec(),
    offset = vec(),
    p = vec(),
    vel = vec(),
    lift = vec()
  for (const local of keel) {
    offset.copy(local).applyQuaternion(q)
    if (up.y < 0) offset.addScaledVector(up, bucket.h)
    p.addVectors(center, offset)
    const h = clamp(
      (bathLevel(3) + scale * water.height(p.x, p.z) - p.y) / Math.max(Math.abs(up.y), 0.00001),
      0,
      bucket.h,
    )
    if (h <= 0) continue
    const displaced = (waterDensity * PI * bucket.r ** 2 * h) / keel.length
    offset.addScaledVector(up, 0.5 * h * Math.sign(up.y))
    vel.crossVectors(omega, offset).add(v)
    const slip = scale * water.verticalSpeed(p.x, p.z) - vel.y
    lift.set(
      (0.085 * cos(0.883 * water.time) - vel.x) * 2.547,
      Math.max(0, g + 9.646 * slip),
      (0.059 * sin(0.781 * water.time) - vel.z) * 2.547,
    )
    lift.multiplyScalar(displaced)
    force.add(lift)
    torque.add(offset.cross(lift))
  }
  b.resetForces(false)
  b.resetTorques(false)
  b.addForce(force, true)
  b.addTorque(torque, true)
}

function fountain(p: Physics) {
  const pivot = rocker.at as Position
  const b = p.body('bamboo', pivot, undefined, 0, 0.849, false)
  const length = rocker.length
  p.shape(
    'cane',
    b,
    cylinder(rocker.radius, length).setMass(12.82),
    [length / 2 - rocker.tail, 0, 0],
    turn(zAxis, -PI / 2),
  )
  p.shape('stone', b, cylinder(0.121, 0.208).setMass(8.41), [-0.461, 0, 0], turn(zAxis, -PI / 2))
  p.hinge(b, zAxis, [rocker.low, rocker.pitch])
  const pitch = () => 2 * Math.atan2(b.rotation().z, b.rotation().w)
  const rate = waterDensity * PI * 0.016 ** 2 * rocker.speed
  let litres = 0,
    emptying = false
  const zero = () => {
    litres = 0
    emptying = false
    b.setRotation(turn(zAxis, rocker.pitch), true)
    b.setTranslation(vec(...pivot), true)
    b.setLinvel(vec(), true)
    b.setAngvel(vec(), true)
  }
  zero()
  return {
    b,
    zero,
    pitch,
    get filled() {
      return litres
    },
    get emptying() {
      return emptying
    },
    advance() {
      const a = pitch()
      // The tipping moment increases as water gathers on the long arm.
      // Once tipped, the open channel discharges under gravity and the
      // weighted tail brings it back to the upper stop.
      if (a < rocker.low + 0.029 && b.angvel().z <= 0) emptying = true
      if (emptying) {
        litres = Math.max(0, litres - step * 16.11 * Math.sqrt(Math.max(0.052, litres)))
        if (litres === 0 && a > 0.109) emptying = false
      } else if (a > -0.17) litres = Math.min(11, litres + rate * step)
      const moment = litres * 0.577 * g * cos(a)
      b.applyTorqueImpulse(vec(0, 0, -moment * step), true)
    },
  }
}

export function spa(fields: WaveField[]) {
  const physics = new Physics()
  cradles(physics)
  const trough = fountain(physics)
  const pail = physics.body('bucket', bucket.at as Position, undefined, 0.171, 2.551, false)
  physics.shape(
    'bucket',
    pail,
    cylinder(bucket.r + 0.029, bucket.h)
      .setMass(barrelMass)
      .setRestitution(0.183),
  )
  const fruit = site.yuzu.map((a, i) => {
    const index = a[0]! > 5 ? 3 : 0
    const at: Position = [a[0]!, bathLevel(index) - 0.025, a[1]!]
    const b = physics.body('fruit-' + i, at, turn(yAxis, i * 0.919), 0.267, 3.473, false)
    physics.shape(
      'fruit',
      b,
      engine.ColliderDesc.ball(0.201).setMass(yuzuMass).setFriction(0.419).setRestitution(0.317),
    )
    return { at, b, index }
  })
  let lastPitch = rocker.pitch
  function reset(b: R.RigidBody, at: Position, orientation = new Quaternion()) {
    b.setRotation(orientation, true)
    b.setTranslation(vec(...at), true)
    b.setLinvel(vec(), true)
    b.setAngvel(vec(), true)
    b.resetForces(false)
    b.resetTorques(false)
  }
  return {
    physics,
    trough,
    pail,
    fruit,
    reset() {
      physics.release()
      trough.zero()
      lastPitch = rocker.pitch
      reset(pail, bucket.at as Position)
      fruit.forEach(({ b, at }, i) => reset(b, at, turn(yAxis, i * 0.919)))
    },
    push(body: R.RigidBody) {
      const pos = position(body)
      if (body === trough.b) {
        const w = body.angvel().z
        if (w > -0.66) body.applyTorqueImpulse(vec(0, 0, -9.367), true)
      } else {
        if (body.linvel().y > -0.113)
          body.applyImpulse(vec(0.196, -0.225, 0.174).multiplyScalar(body.mass()), true)
        fields[pos.x > 5 ? 3 : 0]!.strike(pos.x, pos.z, 1.484)
      }
    },
    advance(sound: () => void) {
      floatForce(pail, fields[3]!)
      for (const [i, { b, index }] of fruit.entries()) fruitForce(b, fields[index]!, index, i * 1.344)
      trough.advance()
      physics.advance()
      const a = trough.pitch()
      if (lastPitch < rocker.pitch - 0.005 && a >= rocker.pitch - 0.005) sound()
      if (lastPitch > rocker.low + 0.006 && a <= rocker.low + 0.006)
        fields[3]!.strike(7.971, 1.391, 1.798)
      lastPitch = a
    },
  }
}
