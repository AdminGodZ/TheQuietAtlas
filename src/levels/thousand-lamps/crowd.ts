import * as T from 'three'
import { picture } from '../../world/detail'

// Lenses and claws: from far away they are smaller than a dot and only cost time.
export const dot = 36
export const tiny = (o: T.Object3D) => {
  if (o instanceof T.Mesh && o.material.name === 'Lacquer' && /Arm/.test(o.parent?.name ?? '')) return true
  for (let n: T.Object3D | null = o; n; n = n.parent) if (n.name.includes('Iris')) return true
  return false
}
// How large something is on the screen, in pixels for each unit of its own size.
const spot = new T.Vector3(),
  eye = new T.Vector3()
export function size(o: T.Object3D) {
  const camera = picture.eye
  if (!camera) return Infinity
  const away = spot
    .setFromMatrixPosition(o.matrixWorld)
    .distanceTo(eye.setFromMatrixPosition(camera.matrixWorld))
  return (o.scale.x * camera.projectionMatrix.elements[5]! * picture.height) / (2 * away)
}

// Draws one dressed marmot many times. Every copy has its own bones, and all
// copies of a mesh go to the graphics card together.
export function crowd(
  proto: T.Object3D,
  count: number,
  root: T.Object3D,
  own: (i: number, close: boolean) => boolean,
) {
  proto.updateWorldMatrix(true, true)
  const nodes: T.Object3D[] = []
  // A coat comes in two versions, and each marmot wears the one that fits its distance.
  type Wear = 'always' | 'near' | 'far' | 'seen'
  const meshes: { mesh: T.InstancedMesh; bone: number; local: T.Matrix4; wear: Wear }[] = []
  // Only named pieces move. Everything below them is stiff.
  const jointed = /^Novice(Head|Tail|Arm[LR])?$/
  proto.traverse((o) => {
    if (jointed.test(o.name) && !nodes.some((n) => n.name === o.name)) nodes.push(o)
  })
  const holder = (o: T.Object3D): number => {
    for (let n: T.Object3D | null = o; n; n = n.parent) if (nodes.includes(n)) return nodes.indexOf(n)
    return 0
  }
  proto.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const bone = holder(o)
    const mesh = new T.InstancedMesh(o.geometry, o.material, count)
    mesh.castShadow = o.castShadow
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    mesh.raycast = () => {}
    root.add(mesh)
    const local = nodes[bone]!.matrixWorld.clone().invert().multiply(o.matrixWorld)
    const lod = o.parent instanceof T.LOD ? o.parent : undefined
    meshes.push({
      mesh,
      bone,
      local,
      wear: tiny(o) ? 'seen' : !lod ? 'always' : lod.children[0] === o ? 'near' : 'far',
    })
  })
  const rigs = Array.from({ length: count }, () => {
    const made = nodes.map((n) => {
      const joint = new T.Object3D()
      joint.name = n.name
      joint.position.copy(n.position)
      joint.quaternion.copy(n.quaternion)
      return joint
    })
    made.slice(1).forEach((joint) => made[0]!.add(joint))
    root.add(made[0]!)
    return made
  })
  const pose = new T.Matrix4()
  const close = rigs.map(() => false),
    seen = rigs.map(() => false),
    apart = rigs.map(() => false)
  return {
    rigs,
    joint: (i: number, name: string) => rigs[i]!.find((n) => n.name === 'Novice' + name)!,
    flush() {
      rigs.forEach((rig, i) => {
        rig[0]!.updateMatrixWorld(true)
        // Heads are half as wide as a marmot is tall.
        const large = size(rig[0]!)
        close[i] = large > (close[i] ? 92 : 100)
        seen[i] = large > dot
        apart[i] = own(i, close[i]!)
      })
      for (const { mesh, bone, local, wear } of meshes) {
        let n = 0
        rigs.forEach((rig, i) => {
          if (apart[i] || (wear === 'seen' && !seen[i])) return
          if ((wear === 'near' && !close[i]) || (wear === 'far' && close[i])) return
          pose.copy(rig[0]!.matrix)
          if (bone) pose.multiply(rig[bone]!.matrix)
          mesh.setMatrixAt(n++, pose.multiply(local))
        })
        mesh.count = n
        mesh.visible = n > 0
        mesh.instanceMatrix.needsUpdate = true
      }
    },
  }
}
