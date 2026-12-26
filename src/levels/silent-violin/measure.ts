import * as T from 'three'

// Packed models keep their points as whole numbers with a scale in the node. The
// belly's shaders need plain metres in the violin's own frame.
export function measured(part: T.Object3D, frame: T.Object3D) {
  frame.updateWorldMatrix(true, false)
  part.updateWorldMatrix(true, true)
  const back = frame.matrixWorld.clone().invert(),
    here = new T.Matrix4(),
    p = new T.Vector3(),
    n = new T.Vector3()
  part.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const g = (o.geometry as T.BufferGeometry).clone()
    here.multiplyMatrices(back, o.matrixWorld)
    const turned = new T.Matrix3().getNormalMatrix(here)
    const from = g.getAttribute('position'),
      facing = g.getAttribute('normal')
    const at = new Float32Array(from.count * 3),
      up = new Float32Array(from.count * 3)
    for (let i = 0; i < from.count; i++) {
      p.fromBufferAttribute(from, i)
        .applyMatrix4(here)
        .toArray(at, i * 3)
      n.fromBufferAttribute(facing, i)
        .applyMatrix3(turned)
        .normalize()
        .toArray(up, i * 3)
    }
    g.setAttribute('position', new T.BufferAttribute(at, 3))
    g.setAttribute('normal', new T.BufferAttribute(up, 3))
    g.boundingBox = g.boundingSphere = null
    o.geometry = g
    o.matrixAutoUpdate = false
    o.matrix.identity()
  })
  part.traverse((o) => {
    o.position.set(0, 0, 0)
    o.quaternion.identity()
    o.scale.set(1, 1, 1)
    o.updateMatrix()
  })
  return part
}
