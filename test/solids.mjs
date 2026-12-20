import assert from 'node:assert/strict'
import { Box3, Line3, Matrix4 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
export function clearance(root, groups, { include = () => true } = {}) {
  const moving = new Set(groups)
  const who = (node) => {
    for (let n = node; n; n = n.parent) if (moving.has(n.name)) return n
  }
  const contact = new Line3(),
    relative = new Matrix4()
  const cast = new Map()
  const get = (geometry) => {
    if (!cast.has(geometry)) cast.set(geometry, new MeshBVH(geometry, { indirect: true }))
    return cast.get(geometry)
  }
  const parts = []
  root.traverseVisible((m) => {
    if (
      !include(m) ||
      !m.isMesh ||
      m.isInstancedMesh ||
      m.material.isShaderMaterial ||
      !m.material.colorWrite
    )
      return
    const g = m.geometry
    if (!g.boundingBox) g.computeBoundingBox()
    parts.push({ m, g, body: who(m), bounds: new Box3(), version: g.attributes.position.version })
  })
  const mobile = parts.filter((p) => p.body)
  assert.deepEqual(new Set(mobile.map((p) => p.body.name)), moving)
  return () => {
    root.updateMatrixWorld(true)
    for (const p of parts) {
      if (p.version !== p.g.attributes.position.version) {
        p.version = p.g.attributes.position.version
        p.g.computeBoundingBox()
        cast.get(p.g)?.refit()
      }
      p.bounds.copy(p.g.boundingBox).applyMatrix4(p.m.matrixWorld)
    }
    for (const a of mobile)
      for (const b of parts) {
        if (a.body === b.body || !a.bounds.intersectsBox(b.bounds)) continue
        if (b.body && a.m.id > b.m.id) continue
        relative.copy(a.m.matrixWorld).invert().multiply(b.m.matrixWorld)
        const hit = get(a.g).bvhcast(get(b.g), relative, {
          intersectsTriangles: (t, u) => t.intersectsTriangle(u, contact),
        })
        if (hit) {
          const p = contact.start.applyMatrix4(a.m.matrixWorld)
          assert.fail(
            a.body.name +
              ' intersects ' +
              (b.body?.name || b.m.parent.name || b.m.parent.parent.name || b.m.name) +
              ' at ' +
              p.toArray().map((x) => x.toFixed(3)),
          )
        }
      }
  }
}
