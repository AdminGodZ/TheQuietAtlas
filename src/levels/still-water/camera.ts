import { Box3, Ray, Sphere, Vector3 } from 'three'
import sizes from './dimensions.json' with { type: 'json' }

// A camera has no physical mass. Keep its near plane outside the important
// solids even if a user pans the orbit centre into a wall or under the tiles.
// The cutaway deliberately removes the exterior shell from the same query.
const point = (x: number, y: number, z: number) => new Vector3(x, y, z)
const shell = [
  new Box3(point(-3.73, 0.23, -2.14), point(3.73, 3.11, 2.14)),
  new Box3(point(-1.21, 0.41, -2.38), point(1.21, 3.91, 2.85)),
]
for (let j = 0; j < 9; j++) {
  const z = 0.306 * j
  const y = 4.61 - 1.006 * z + 0.178 * z * z
  for (const side of [-1, 1]) {
    const outer = z + 0.315
    const top = y + 0.253
    shell.push(
      new Box3(point(-4.39, 2.729, side > 0 ? z : -outer), point(4.39, top, side > 0 ? outer : -z)),
    )
  }
}
const fittings = [
  new Sphere(point(...(sizes.wheel.at as [number, number, number])), 1.37),
  new Sphere(point(-5.786, 1.528, -0.274), 1.116),
  new Sphere(point(-5.662, 3.056, 0.018), 0.724),
  new Sphere(point(-5.439, 4.416, 0.186), 0.563),
  new Sphere(point(2.021, 3.942, 1.398), 0.876),
]
const floor = new Box3(point(-5.511, -0.376, -1.67), point(5.511, 0.559, 3.743))
export function cameraClearance() {
  const direction = new Vector3(),
    pointOfContact = new Vector3(),
    ray = new Ray()
  const floating = new Sphere()
  return (eye: Vector3, target: Vector3, interior = false, boat?: Vector3) => {
    const range = eye.distanceTo(target)
    if (range > 17 || range < 0.001) return
    direction.subVectors(eye, target).normalize()
    ray.direction.copy(direction).negate()
    ray.origin.copy(target).addScaledVector(direction, 36)
    let free = range
    const avoid = (hit: Vector3 | null) => {
      if (hit) free = Math.max(free, 36 - ray.origin.distanceTo(hit) + 0.204)
    }
    if (!interior) {
      for (const box of shell) avoid(ray.intersectBox(box, pointOfContact))
      for (const sphere of fittings) avoid(ray.intersectSphere(sphere, pointOfContact))
    }
    avoid(ray.intersectBox(floor, pointOfContact))
    if (boat) {
      floating.center.copy(boat)
      floating.center.y += 0.19
      floating.radius = 1.021
      avoid(ray.intersectSphere(floating, pointOfContact))
    }
    if (free > range) eye.copy(target).addScaledVector(direction, free)
  }
}
