import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { coats } from '../../world/coats'

// Those who live here do not need to see a roof to sleep on it.
export function neighbours(v: Visit, houses: T.Object3D[]) {
  const ray = new T.Raycaster()
  const down = new T.Vector3(0, -1, 0)
  function rest(name: string, home: string, x: number, z: number, yaw: number, size: number, from = 9) {
    const house = houses.find((h) => h.name === home)!
    const animal = v.parts.piece(name, v.world.root)
    house.updateWorldMatrix(true, true)
    ray.set(house.localToWorld(animal.position.set(x, from, z)), down)
    const top = ray.intersectObject(house, true)[0]
    if (top) animal.position.copy(top.point)
    animal.rotation.y = house.rotation.y + yaw
    animal.scale.setScalar(size)
    return animal
  }
  const cat = rest('Cat', 'Raspberry', 0.0, 1.5, 0.1, 0.82, 2.6)
  coats(v.parts).fur(cat, 11000, 0.016)
  return { cat, gull: rest('Gull', 'Cobalt', 0.0, -0.55, 0.9, 1) }
}
