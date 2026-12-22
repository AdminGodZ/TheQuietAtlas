import * as T from 'three'

// Craft batches hundreds of neighboring parts into a single indexed mesh.
// Keep the rendering batch intact and bound short spans of its index buffer
// for pointer queries. Three.js still tests the actual triangles and sides.
// The spans are measured when a ray first reaches a mesh. The atlas never casts one.
export function indexPicking(root: T.Object3D) {
  const a = new T.Vector3(),
    inverse = new T.Matrix4(),
    local = new T.Ray()
  const span = 3 * 96
  const spans = new WeakMap<T.BufferGeometry, T.Box3[]>()
  root.traverse((node) => {
    if (
      !(node instanceof T.Mesh) ||
      node.raycast !== T.Mesh.prototype.raycast ||
      Array.isArray(node.material)
    )
      return
    const source = node.geometry as T.BufferGeometry
    const idx = source.index
    if (
      !idx ||
      source.drawRange.start !== 0 ||
      source.drawRange.count !== Infinity ||
      source.morphAttributes.position
    )
      return
    if (idx.count < span * 2) return

    let boxes: T.Box3[] | undefined
    function measure() {
      const cached = spans.get(source)
      if (cached) return cached
      const positions = source.getAttribute('position')
      const list: T.Box3[] = []
      for (let first = 0; first < idx!.count; first += span) {
        const bounds = new T.Box3()
        const end = Math.min(first + span, idx!.count)
        for (let k = first; k < end; k++) {
          bounds.expandByPoint(a.fromBufferAttribute(positions, idx!.getX(k)))
        }
        list.push(bounds)
      }
      spans.set(source, list)
      return list
    }

    // The query mesh never enters the scene. Its draw range is private but
    // it shares vertex data and the current world transform with the original.
    const part = new T.BufferGeometry()
    part.setIndex(idx)
    part.attributes = source.attributes
    const query = new T.Mesh(part, node.material)
    query.matrixWorld = node.matrixWorld
    node.raycast = (ray, hits) => {
      local.copy(ray.ray).applyMatrix4(inverse.copy(node.matrixWorld).invert())
      if (!source.boundingBox) source.computeBoundingBox()
      if (!local.intersectsBox(source.boundingBox!)) return
      boxes ??= measure()
      if (!part.boundingSphere) {
        if (!source.boundingSphere) source.computeBoundingSphere()
        part.boundingSphere = source.boundingSphere
      }
      const start = hits.length
      for (let i = 0; i < boxes.length; i++) {
        if (!local.intersectsBox(boxes[i]!)) continue
        part.setDrawRange(i * span, span)
        query.raycast(ray, hits)
      }
      for (let i = start; i < hits.length; i++) hits[i]!.object = node
    }
  })
}
