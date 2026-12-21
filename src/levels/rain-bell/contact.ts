import {
  Box3,
  InstancedMesh,
  Matrix4,
  Mesh,
  Vector3,
  Triangle,
  type Object3D,
  type BufferGeometry,
} from 'three'
import { pearl, position, type Arc } from './flight.ts'

// Between the bounce disks a missed pearl can still strike a buttress,
// branch, or the underside of a leaf. Broad-phase boxes share the model's
// index so that the collision and the visible sculpture cannot drift apart.
type Cluster = { bounds: Box3; lo: number; hi: number }
const clusters = new WeakMap<BufferGeometry, Cluster[]>()
const point = new Vector3()
function spans(g: BufferGeometry) {
  if (!clusters.has(g)) {
    const attr = g.getAttribute('position'),
      idx = g.index,
      count = idx?.count ?? attr.count
    const spans: Cluster[] = []
    for (let lo = 0; lo < count; lo += 96 * 3) {
      const bounds = new Box3(),
        hi = Math.min(lo + 96 * 3, count)
      for (let i = lo; i < hi; i++) {
        point.fromBufferAttribute(attr, idx ? idx.getX(i) : i)
        bounds.expandByPoint(point)
      }
      spans.push({ lo, hi, bounds })
    }
    clusters.set(g, spans)
  }
  return clusters.get(g)!
}
const inverse = new Matrix4(),
  tri = new Triangle(),
  p = new Vector3(),
  q = new Vector3()
export function splash(root: Object3D, a: Arc, origin: string) {
  const groups = root.children.filter((o) => o.name !== origin)
  const end = a.span
  let at = end
  for (const o of groups) {
    o.updateWorldMatrix(true, true)
    o.traverseVisible((m) => {
      if (
        !(m instanceof Mesh) ||
        m instanceof InstancedMesh ||
        !m.material.colorWrite ||
        m.material.isShaderMaterial ||
        m.name === 'MoonPearl' ||
        m.name === 'Contrail'
      )
        return
      const g: BufferGeometry = m.geometry
      if (!g.boundingBox) g.computeBoundingBox()
      const f = inverse.copy(m.matrixWorld).invert()
      const r = pearl * f.getMaxScaleOnAxis() + 0.002
      const step = 0.008,
        attr = g.getAttribute('position'),
        idx = g.index
      const path = new Box3()
      for (let t = 0; t < at + step; t += step)
        path.expandByPoint(p.fromArray(position(a, Math.min(t, at))).applyMatrix4(f))
      path.expandByScalar(r + 0.003)
      if (!path.intersectsBox(g.boundingBox!)) return
      const nearby = spans(g).filter((s) => s.bounds.intersectsBox(path))
      if (!nearby.length) return
      // Refine each contact bracket to under a tenth of a millimetre.
      const hit = (t: number) => {
        p.fromArray(position(a, t)).applyMatrix4(f)
        for (const { bounds, lo, hi } of nearby) {
          if (bounds.distanceToPoint(p) > r) continue
          for (let j = lo; j < hi; j += 3) {
            tri.a.fromBufferAttribute(attr, idx ? idx.getX(j) : j)
            tri.b.fromBufferAttribute(attr, idx ? idx.getX(j + 1) : j + 1)
            tri.c.fromBufferAttribute(attr, idx ? idx.getX(j + 2) : j + 2)
            if (tri.closestPointToPoint(p, q).distanceToSquared(p) < r * r) return true
          }
        }
        return false
      }
      for (let t = step; t < at + step; t += step)
        if (hit(Math.min(t, at))) {
          let from = t - step,
            to = Math.min(t, at)
          for (let k = 0; k < 12; k++) {
            const mid = (from + to) * 0.5
            if (hit(mid)) to = mid
            else from = mid
          }
          at = from
          break
        }
    })
  }
  return at
}
