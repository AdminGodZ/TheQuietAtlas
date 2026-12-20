import { Box3, Sphere, Vector3, Ray } from 'three'

export function volume(x: number, y: number, z: number, w: number, h: number, d: number) {
  const center = new Vector3(x, y, z),
    half = new Vector3(w, h, d).multiplyScalar(0.5)
  return new Box3(center.clone().sub(half), center.add(half)).expandByScalar(0.127)
}
export function dome(x: number, y: number, z: number, r: number) {
  return new Sphere(new Vector3(x, y, z), r + 0.141)
}
export function keepOutside(solids: Array<Box3 | Sphere>, floor = 0.176) {
  const ray = new Ray(),
    direction = new Vector3(),
    point = new Vector3()
  return (eye: Vector3, target: Vector3) => {
    eye.y = Math.max(eye.y, floor)
    if (eye.distanceTo(target) < 0.001) return
    direction.subVectors(eye, target).normalize()
    ray.origin.copy(target).addScaledVector(direction, 50)
    ray.direction.copy(direction).negate()
    // Volumes can overlap. Exit the connected group without pulling the
    // camera behind an unrelated building on the same line of sight.
    for (let depth = 0; depth < solids.length; depth++) {
      let moved = false
      for (const solid of solids) {
        if (!solid.containsPoint(eye)) continue
        const p =
          solid instanceof Box3 ? ray.intersectBox(solid, point) : ray.intersectSphere(solid, point)
        if (!p) continue
        eye.copy(p).addScaledVector(direction, 0.014)
        moved = true
      }
      if (!moved) break
    }
  }
}
