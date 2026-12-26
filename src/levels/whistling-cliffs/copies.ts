import * as T from 'three'
import type { Models } from '../../world/models'

// Many of the same thing, drawn in one go. The matrices can change later.
export function copies(parts: Models, root: T.Object3D, name: string, most: number) {
  const model = parts.piece(name, root)
  model.position.set(0, 0, 0)
  model.updateMatrixWorld(true)
  const meshes: { mesh: T.InstancedMesh; own: T.Matrix4 }[] = []
  model.traverse((n) => {
    if (!(n instanceof T.Mesh)) return
    const mesh = new T.InstancedMesh(n.geometry, n.material, most)
    mesh.name = name
    mesh.count = 0
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    meshes.push({ mesh, own: n.matrixWorld.clone() })
  })
  model.removeFromParent()
  for (const { mesh } of meshes) root.add(mesh)
  const at = new T.Matrix4()
  return {
    meshes: meshes.map((m) => m.mesh),
    show(places: T.Matrix4[]) {
      for (const { mesh, own } of meshes) {
        mesh.count = places.length
        places.forEach((p, i) => mesh.setMatrixAt(i, at.multiplyMatrices(p, own)))
        mesh.instanceMatrix.needsUpdate = true
        mesh.computeBoundingSphere()
      }
    },
  }
}
