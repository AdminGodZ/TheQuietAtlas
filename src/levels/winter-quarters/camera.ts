import { Vector3, Quaternion, Euler } from 'three'
import dimensions from './layout.json' with { type: 'json' }

// Calculate the exit distance along the current line of sight in normalized
// shell coordinates. Leave the front of the room open during a cutaway.
const { head } = dimensions
const centre = new Vector3().fromArray(head.at)
const radii = new Vector3().fromArray(head.radii).addScalar(0.217)
const toHull = new Quaternion()
  .setFromEuler(new Euler(head.pitch, head.heading, head.lean, 'YXZ'))
  .invert()

export function cameraClearance(ground: (x: number, z: number) => number) {
  const origin = new Vector3(),
    direction = new Vector3(),
    line = new Vector3()
  return (eye: Vector3, target: Vector3, open: boolean) => {
    if (eye.distanceToSquared(target) > 21 ** 2) return
    line.subVectors(eye, target).normalize()
    origin.copy(eye).sub(centre).applyQuaternion(toHull).divide(radii)
    if (origin.lengthSq() < 1 && (!open || origin.z < -0.034)) {
      direction.copy(line).applyQuaternion(toHull).divide(radii)
      const b = origin.dot(direction),
        a = direction.lengthSq()
      if (a > 0) {
        const distance = (Math.sqrt(b * b + a * (1 - origin.lengthSq())) - b) / a
        eye.addScaledVector(line, distance)
      }
    }
    eye.y = Math.max(eye.y, ground(eye.x, eye.z) + 0.174)
  }
}
