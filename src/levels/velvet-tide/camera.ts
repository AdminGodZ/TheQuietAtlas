import { Vector3, Box3, Ray, Sphere } from 'three'
import layout from './layout.json' with { type: 'json' }

// Orbit camera clearance for the hull, fly tower and outlying buildings.
// The cabin uses a separate envelope so stepping inside removes its walls
// from both the camera query and the cutaway render on the same frame.
const point = (x: number, y: number, z: number) => new Vector3(x, y, z)
function zone(x: number, y: number, z: number, dx: number, dy: number, dz: number) {
  const centre = point(x, y, z),
    half = point(dx, dy, dz)
  return new Box3(centre.clone().sub(half), centre.add(half)).expandByScalar(0.168)
}
const shell = [
  zone(0, 0.613, 0, 9.985, 0.883, 2.967),
  zone(0, 1.742, 2.685, 5.856, 0.271, 1.067),
  zone(0, 4.523, -0.26, 5.986, 2.871, 3.142),
  zone(0, 6.987, 2.314, 5.906, 0.736, 0.447),
  zone(0, 8.164, -0.106, 5.322, 0.721, 2.497),
  zone(0, 9.014, -0.096, 3.823, 0.761, 1.446),
  zone(0, 6.229, -3.503, 5.715, 0.806, 0.271),
  zone(3.98, 0.335, 6.253, 4.731, 0.407, 1.307),
  zone(6.96, 1.987, 6.047, 1.112, 1.347, 0.922),
  zone(-7.621, 1.639, 3.752, 1.721, 1.573, 0.691),
  zone(6.487, 4.001, 1.468, 1.019, 2.712, 1.026),
  zone(-6.487, 4.001, 1.468, 1.019, 2.712, 1.026),
]
const ornaments = [
  new Sphere(point(0, 8.304, 2.939), 1.386),
  new Sphere(point(-6.491, 7.477, 1.481), 1.467),
  new Sphere(point(6.491, 7.477, 1.481), 1.467),
]
const cabin = zone(layout.salon.at[0]!, 2.895, layout.salon.at[2]!, 1.253, 1.494, 1.587)
export function cameraClearance() {
  const line = new Vector3(),
    contact = new Vector3(),
    ray = new Ray()
  return (eye: Vector3, pivot: Vector3, inside = false) => {
    const d = eye.distanceTo(pivot)
    if (d > 0.001 && d < 22) {
      line.subVectors(eye, pivot).normalize()
      ray.direction.copy(line).negate()
      ray.origin.copy(pivot).addScaledVector(line, 37)
      // Leave overlapping solids together, without pushing the camera all
      // the way back if a different prop is merely elsewhere on the ray.
      let distance = d
      for (let iteration = 0; iteration < 5; iteration++) {
        const before = distance
        for (const box of shell)
          if (box.containsPoint(eye) && ray.intersectBox(box, contact))
            distance = Math.max(distance, 37 - contact.distanceTo(ray.origin) + 0.021)
        if (!inside && cabin.containsPoint(eye) && ray.intersectBox(cabin, contact))
          distance = Math.max(distance, 37 - contact.distanceTo(ray.origin) + 0.021)
        for (const dome of ornaments)
          if (dome.containsPoint(eye) && ray.intersectSphere(dome, contact))
            distance = Math.max(distance, 37 - contact.distanceTo(ray.origin) + 0.021)
        if (distance <= before) break
        eye.copy(pivot).addScaledVector(line, distance)
      }
    }
    eye.y = Math.max(0.211, eye.y)
  }
}
