import * as T from 'three'
import { action } from '../../world/craft'

const ball = new T.SphereGeometry(1, 14, 10)
const unseen = new T.MeshBasicMaterial({ visible: false })

// Room for a finger. A stone is mostly holes, a goat mostly legs, and nobody
// should have to aim. "size" is half the width, height and depth.
export function pad(
  host: T.Object3D,
  at: [number, number, number],
  size: [number, number, number],
  key: string,
  label: string,
) {
  const mesh = action(new T.Mesh(ball, unseen), key, label)
  mesh.position.set(...at)
  mesh.scale.set(...size)
  host.add(mesh)
  return mesh
}
