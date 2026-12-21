import * as T from 'three'
import { action, sin, cos } from '../../world/craft'
import type { Visit } from '../../world/isles/stage'
import { touch } from '../../world/isles/shapes'
import layout from './layout.json' with { type: 'json' }

// Build the rest skeleton from the same knots as the octopus sculpt. Use
// world space for the projections because packed parts carry their own
// quantization matrices. Attach skin weights before the first render.
function rig(root: T.Group, sculpt: T.Object3D, path: number[][], id: number) {
  const knots = path.map((p) => new T.Vector3(...p))
  const axes = knots.slice(1).map((p, i) => p.clone().sub(knots[i]!))
  const lengths = axes.map((axis) => axis.lengthSq())
  const bones: T.Bone[] = []
  for (const [i, node] of knots.entries()) {
    const bone = new T.Bone()
    bone.position.copy(node)
    if (i > 0) bone.position.sub(knots[i - 1]!)
    ;(bones.at(-1) ?? root).add(bone)
    if (i > 1)
      touch(
        bone,
        new T.SphereGeometry(1.027 * (1 - i / knots.length) + 0.153, 8, 6),
        'royal',
        'Octopus arm',
        [0, 0, 0],
      )
    bones.push(bone)
  }
  root.updateMatrixWorld(true)
  const rig = new T.Skeleton(bones)
  const meshes: T.Mesh[] = []
  sculpt.traverse((o) => {
    if (o instanceof T.Mesh) meshes.push(o)
  })
  const p = new T.Vector3(),
    offset = new T.Vector3()
  for (const old of meshes) {
    const geometry = old.geometry.clone() as T.BufferGeometry
    const attr = geometry.getAttribute('position')
    const joints = new Uint16Array(attr.count * 4),
      weights = new Float32Array(attr.count * 4)
    for (let j = 0; j < attr.count; j++) {
      p.fromBufferAttribute(attr, j).applyMatrix4(old.matrixWorld)
      let dist = Infinity,
        best = 0,
        weight = 0
      for (let k = 0; k < axes.length; k++) {
        offset.subVectors(p, knots[k]!)
        const axis = axes[k]!
        const t = T.MathUtils.clamp(offset.dot(axis) / lengths[k]!, 0, 1)
        const d = offset.addScaledVector(axis, -t).lengthSq()
        if (d < dist) {
          best = k
          dist = d
          weight = t
        }
      }
      joints[4 * j] = best
      joints[4 * j + 1] = best + 1
      weights[4 * j] = 1 - weight
      weights[4 * j + 1] = weight
    }
    geometry.setAttribute('skinIndex', new T.BufferAttribute(joints, 4))
    geometry.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
    const m = new T.SkinnedMesh(geometry, old.material)
    m.name = old.name
    m.userData = { ...old.userData }
    m.position.copy(old.position)
    m.quaternion.copy(old.quaternion)
    m.scale.copy(old.scale)
    m.castShadow = m.receiveShadow = true
    m.frustumCulled = false
    m.raycast = () => {}
    old.parent!.add(m)
    old.removeFromParent()
    m.bind(rig, old.matrixWorld)
  }
  return {
    dispose() {
      rig.dispose()
    },
    draw(t: number, beat: number, still: boolean) {
      for (let j = 2; j < bones.length; j++) {
        const u = j / (bones.length - 1)
        const s = 0.716 * t - 1.19 * j + 1.791 * id
        const scale = still ? beat * 0.137 : 0.031 + beat * 0.091
        bones[j]!.rotation.set(
          0.816 * scale * u * sin(s),
          scale * u * cos(s * 1.182),
          0.997 * scale * u * sin(s + 0.671),
        )
      }
    },
  }
}
export function octopus(v: Visit) {
  const { world } = v,
    { piece } = v.parts
  const root = new T.Group()
  root.name = 'Regent'
  world.root.add(root)
  action(piece('Mantle', root), 'royal', 'Octopus king')
  const crown = action(piece('Coronet', root), 'grotto', 'Gilded crown')
  const eyes = [-1, 1].map((d) => {
    const eye = action(piece('Eye', root), 'royal', 'Octopus king')
    eye.position.set(1.974 * d, 0.703, 3.581).add(new T.Vector3(...layout.octo))
    return { d, eye }
  })
  const arms = layout.arms.map((p, i) => rig(root, piece('Arm' + i, root), p, i))
  const lit = Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3
    const jewel = new T.Mesh(
      new T.OctahedronGeometry(0.286),
      new T.MeshStandardMaterial({ color: 0x1b4057, emissive: 0x39ebff }),
    )
    jewel.position.set(3.121 * sin(a), 1.923, 3.121 * cos(a))
    jewel.scale.y = 1.367
    crown.add(jewel)
    return jewel
  })
  let pulse = 0
  return {
    reset() {
      pulse = 0
    },
    call() {
      pulse = 1
    },
    dispose() {
      arms.forEach((a) => a.dispose())
    },
    tick(dt: number) {
      pulse = Math.max(0, pulse - dt * 0.327)
    },
    draw(t: number, matched: boolean[]) {
      const lift = world.still ? pulse : sin(Math.PI * pulse)
      for (const { eye, d } of eyes) {
        eye.rotation.set(
          0.099 * cos(t * 0.937) - 0.146 * lift,
          d * 0.174 + 0.244 * sin(0.826 * t),
          0.07 * d,
        )
        eye.scale.y = Math.max(0.061, 1 - Math.max(0, cos(1.271 * t + 0.811)) ** 177)
      }
      const end = Math.min(1, v.celebration * 0.416)
      lit.forEach((j, i) => (j.material.emissiveIntensity = matched[i] ? 4.23 : 0.071))
      arms.forEach((a) => a.draw(t, Math.max(lift, end), world.still))
      crown.position.y = layout.octo[1]! + 3.551 + end * 1.611
      crown.rotation.y = end * Math.PI * 2
    },
  }
}
