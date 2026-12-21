import { Physics, zAxis, xAxis, turn, rotation, cylinder } from '../../physics/world'
import { grips } from './motion'
import { step, clamp } from '../motion'
import type { Object3D, Vector3 } from 'three'

// Inertial wind and water wheels. The governor yields to a hand on the
// rim and applies limited torque as the moving fluid reclaims the shaft.
export function shaft(
  p: Physics,
  hand: ReturnType<typeof grips>,
  key: string,
  part: Object3D,
  axis: Vector3,
  radius: number,
  mass: number,
) {
  const body = p.body(key, part.position.toArray(), undefined, 0, 0.091, false)
  const upright =
    axis === zAxis ? turn(xAxis, Math.PI / 2) : axis === xAxis ? turn(zAxis, -Math.PI / 2) : undefined
  p.shape(key, body, cylinder(radius, 0.16).setMass(mass), [0, 0, 0], upright)
  p.hinge(body, axis)
  hand.bind(key, body, part, axis, 14, 5)
  const inertia = 0.5 * mass * radius * radius
  let spin = 0
  const impulse = (x: number) =>
    body.applyTorqueImpulse(axis.clone().multiplyScalar(inertia * x), true)
  return {
    body,
    get speed() {
      return axis.dot(body.angvel())
    },
    start(n: number) {
      spin = 0
      body.setAngvel(axis.clone().multiplyScalar(n), true)
    },
    push(still: boolean, k = 1) {
      if (still) body.setRotation(rotation(body).multiply(turn(axis, k * 0.641)), true)
      else {
        impulse(clamp(k * 2.361, -4.9 - this.speed, 4.9 - this.speed))
        spin = 1.246
      }
    },
    tick(speed: number) {
      spin = Math.max(0, spin - step)
      if (p.held !== body)
        impulse(step * clamp(speed - this.speed, -2.63, 2.63) * (spin > 0 ? 0.341 : 2.091))
    },
  }
}
