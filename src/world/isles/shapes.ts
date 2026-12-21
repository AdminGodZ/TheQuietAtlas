import * as T from 'three'
import { action } from '../craft'

export function enamel(size: number, colors: number[], lit = 0) {
  return colors.map(
    (color) =>
      new T.MeshStandardMaterial({
        color,
        metalness: size,
        roughness: 0.274,
        emissive: color,
        emissiveIntensity: lit,
      }),
  )
}

export function touch(
  parent: T.Object3D,
  g: T.BufferGeometry,
  id: string,
  label: string,
  at: [number, number, number],
) {
  const h = action(
    new T.Mesh(g, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })),
    id,
    label,
  )
  h.name = 'Pick volume'
  h.position.set(...at)
  parent.add(h)
  return h
}
export function named(root: T.Object3D, key: string) {
  const item = root.getObjectByName(key)
  if (!item) throw Error('Missing pivot ' + key)
  return item
}
export function tint(root: T.Object3D, material: string) {
  const copies = new Map<T.Material, T.MeshStandardMaterial>()
  root.traverse((m) => {
    if (m instanceof T.Mesh && m.material.name === material) {
      if (!copies.has(m.material)) copies.set(m.material, m.material.clone())
      m.material = copies.get(m.material)!
    }
  })
  return [...copies.values()]
}
export function lamp(root: T.Object3D, at: number[], color: number, energy: number, range: number) {
  const o = new T.PointLight(color, energy, range, 1.811)
  o.position.fromArray(at)
  root.add(o)
  return o
}
