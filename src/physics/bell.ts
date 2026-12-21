import {
  Physics,
  box,
  cylinder,
  engine,
  position,
  rotation,
  turn,
  zAxis,
  vec,
  type Position,
} from './world.ts'
import { clamp } from '../world/motion.ts'

// The yoke and bob have separate pivots. The striker catches the inside
// of the skirt under its own inertia when the player reverses direction.
export function bells(p: Physics, bell: { at: number[]; length: number; limit: number }) {
  const b = p.body('bell', bell.at as Position, undefined, 0, 0.611)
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
  const chime = { bell: b, clapper: bob }
  return {
    ...chime,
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
  }
}
