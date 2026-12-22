import type { BufferAttribute, BufferGeometry } from 'three'
import { BufferAttribute as Attribute } from 'three'

// The same smooth normals as computeVertexNormals(), to the last bit, several
// times faster. Cloth needs them many times a second and scenery while it builds.
export function smooth(g: BufferGeometry) {
  const position = g.getAttribute('position') as BufferAttribute,
    index = g.index
  if (!index || !(position.array instanceof Float32Array) || position.itemSize !== 3) {
    g.computeVertexNormals()
    return
  }
  let normal = g.getAttribute('normal') as BufferAttribute | undefined
  if (normal && (normal.count !== position.count || !(normal.array instanceof Float32Array)))
    normal = undefined
  if (normal) normal.array.fill(0)
  else g.setAttribute('normal', (normal = new Attribute(new Float32Array(position.count * 3), 3)))
  const p = position.array,
    n = normal.array,
    corners = index.array
  for (let i = 0, end = index.count; i < end; i += 3) {
    const a = corners[i]! * 3,
      b = corners[i + 1]! * 3,
      c = corners[i + 2]! * 3
    const bx = p[b]!,
      by = p[b + 1]!,
      bz = p[b + 2]!
    const ux = p[c]! - bx,
      uy = p[c + 1]! - by,
      uz = p[c + 2]! - bz,
      vx = p[a]! - bx,
      vy = p[a + 1]! - by,
      vz = p[a + 2]! - bz
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx
    n[a]! += x
    n[a + 1]! += y
    n[a + 2]! += z
    n[b]! += x
    n[b + 1]! += y
    n[b + 2]! += z
    n[c]! += x
    n[c + 1]! += y
    n[c + 2]! += z
  }
  for (let i = 0; i < n.length; i += 3) {
    const x = n[i]!,
      y = n[i + 1]!,
      z = n[i + 2]!
    const unit = 1 / (Math.sqrt(x * x + y * y + z * z) || 1)
    n[i] = x * unit
    n[i + 1] = y * unit
    n[i + 2] = z * unit
  }
  normal.needsUpdate = true
}
