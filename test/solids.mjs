import assert from 'node:assert/strict'
import { Box3, BufferGeometry, Float32BufferAttribute, Line3, Matrix4, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
export function clearance(
  root,
  groups,
  { include = () => true, deform = false, dynamic = false } = {},
) {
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
  // A visitor can appear at an initially empty perch during the test.
  // Keep its mesh in the index, but test only visible poses each frame.
  const visit = dynamic ? 'traverse' : 'traverseVisible'
  const present = (m) => {
    for (let node = m; node; node = node.parent) if (!node.visible) return false
    return true
  }
  root[visit]((m) => {
    if (
      !include(m) ||
      !m.isMesh ||
      m.isInstancedMesh ||
      (m.material.isShaderMaterial && !m.userData.studioWater) ||
      !m.material.colorWrite
    )
      return
    // A skinned buffer contains the bind pose, not the moving surface.
    // Keep a private collision mesh when probing the deformed character.
    let g = m.geometry
    if (deform && m.isSkinnedMesh) {
      g = new BufferGeometry()
      g.setIndex(m.geometry.index)
      g.setAttribute(
        'position',
        new Float32BufferAttribute(new Float32Array(m.geometry.attributes.position.count * 3), 3),
      )
    }
    if (!g.boundingBox) g.computeBoundingBox()
    parts.push({ m, g, body: who(m), bounds: new Box3(), version: g.attributes.position.version })
  })
  const mobile = parts.filter((p) => p.body)
  assert.deepEqual(new Set(mobile.map((p) => p.body.name)), moving)
  const vertex = new Vector3()
  return () => {
    root.updateMatrixWorld(true)
    for (const p of parts) {
      if (dynamic && !present(p.m)) {
        p.bounds.makeEmpty()
        continue
      }
      if (deform && p.m.isSkinnedMesh) {
        const pos = p.g.attributes.position
        for (let i = 0; i < pos.count; i++) {
          p.m.getVertexPosition(i, vertex)
          pos.setXYZ(i, vertex.x, vertex.y, vertex.z)
        }
        pos.needsUpdate = true
      }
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
