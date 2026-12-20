import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { geometry } from '../art/common/geometry.mjs'

export async function meshes(file) {
  const scene = await geometry(file)
  const cache = new Map()
  function group(name) {
    const node = scene.getObjectByName(name)
    if (!node) throw Error('Missing ' + name)
    return node
  }
  function surface(name) {
    const root = group(name)
    if (cache.has(root)) return cache.get(root)
    const triangles = [],
      inverse = root.matrixWorld.clone().invert()
    const vec = new T.Vector3()
    root.traverse((object) => {
      if (!object.isMesh) return
      const g = object.geometry,
        p = g.getAttribute('position'),
        idx = g.index
      const transform = inverse.clone().multiply(object.matrixWorld)
      for (let j = 0; j < (idx?.count ?? p.count); j++) {
        vec.fromBufferAttribute(p, idx ? idx.getX(j) : j).applyMatrix4(transform)
        triangles.push(vec.x, vec.y, vec.z)
      }
    })
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(triangles, 3))
    geom.boundsTree = new MeshBVH(geom)
    cache.set(root, geom)
    return geom
  }
  function intersect(a, b) {
    const ma = group(a).matrixWorld
    const transform = ma.clone().invert().multiply(group(b).matrixWorld)
    let hit
    surface(a).boundsTree.bvhcast(surface(b).boundsTree, transform, {
      intersectsTriangles: (t, u) => {
        const line = new T.Line3()
        if (!t.intersectsTriangle(u, line)) return false
        hit = line.start
          .applyMatrix4(ma)
          .toArray()
          .map((x) => +x.toFixed(4))
        return true
      },
    })
    return hit
  }
  return { scene, group, surface, intersect }
}
