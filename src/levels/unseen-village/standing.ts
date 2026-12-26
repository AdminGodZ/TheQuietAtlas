import * as T from 'three'
import { choice, weld } from './weld'

// Everything that stands here for all to see, once more as one plain body: it
// throws the shadows, and the sea mirrors it.
export function standing(root: T.Group, parts: T.Object3D[]) {
  const all = weld(parts, (name) => !['Hull', 'Canal', 'Stream', 'Snow', 'Ice'].includes(name))
  const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: T.DoubleSide })
  const body = new T.Mesh(all.geometry, paint)
  body.name = 'Shadows of the island'
  body.castShadow = true
  const some = choice(all)
  some.geometry.setAttribute('color', all.geometry.getAttribute('far'))
  // The last part is the rock, which the sea shows as it is.
  some.choose((r) => r.lot < parts.length - 1)
  const twin = new T.Mesh(some.geometry, paint)
  twin.name = 'Island in the water'
  twin.receiveShadow = true
  for (const o of [body, twin]) {
    o.raycast = () => {}
    root.add(o)
  }
  for (const part of parts) part.traverse((o) => (o.castShadow = false))
  return { all, body, twin }
}
