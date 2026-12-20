import * as T from 'three'
import { cos, sin, tau, v } from './craft'

// One continuous swept section. Transport the profile along the curve
// without flipping and wind three shallow flutes by metres of rope, so
// the lay stays the same under tension. Outer radius is below 13.8 mm.
export function warp(parent: T.Group) {
  const spans = 32,
    steps = 6,
    segments = spans * steps,
    sides = 15
  const geometry = new T.BufferGeometry(),
    indices: number[] = []
  const attribute = () =>
    new T.BufferAttribute(new Float32Array((segments + 1) * sides * 3), 3).setUsage(
      T.DynamicDrawUsage,
    )
  const vertices = attribute(),
    normals = attribute()
  for (let i = 0; i < segments; i++)
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides)
      indices.push(a, b, a + sides, b, b + sides, a + sides)
    }
  geometry.setAttribute('position', vertices)
  geometry.setAttribute('normal', normals)
  geometry.setIndex(indices)
  const braid = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ color: 0xb1814f, roughness: 0.862 }),
  )
  braid.name = 'Mooring line'
  braid.frustumCulled = false
  braid.castShadow = braid.receiveShadow = true
  braid.raycast = () => {}
  parent.add(braid)
  const along = v(),
    u = v(),
    w = v(),
    p = v(),
    radial = v(),
    slope = v(),
    normal = v()
  return (nodes: T.Vector3[]) => {
    let length = 0
    u.set(0, 0, 1)
    for (let i = 0; i <= segments; i++) {
      const k = Math.min(spans - 1, Math.floor(i / steps))
      const a = nodes[k]!,
        b = nodes[k + 1]!,
        t = i / steps - k
      if (i)
        length += nodes[Math.ceil(i / steps)]!.distanceTo(nodes[Math.ceil(i / steps) - 1]!) / steps
      p.lerpVectors(a, b, t)
      along.subVectors(b, a).normalize()
      if (i % steps === 0 && k > 0 && i < segments) along.subVectors(b, nodes[k - 1]!).normalize()
      if (Math.abs(along.dot(u)) > 0.995) u.set(0, 1, 0)
      w.crossVectors(along, u).normalize()
      u.crossVectors(w, along).normalize()
      for (let j = 0; j < sides; j++) {
        const theta = (j * tau) / sides,
          f = 3 * theta - tau * length * 13
        const r = 0.0122 + 0.00148 * cos(f)
        radial.copy(u).multiplyScalar(cos(theta)).addScaledVector(w, sin(theta))
        slope.copy(w).multiplyScalar(cos(theta)).addScaledVector(u, -sin(theta))
        normal
          .copy(radial)
          .addScaledVector(slope, (0.00444 * sin(f)) / r)
          .addScaledVector(along, -0.121 * sin(f))
          .normalize()
        const id = i * sides + j
        vertices.setXYZ(id, p.x + radial.x * r, p.y + radial.y * r, p.z + radial.z * r)
        normals.setXYZ(id, normal.x, normal.y, normal.z)
      }
    }
    vertices.needsUpdate = normals.needsUpdate = true
  }
}
