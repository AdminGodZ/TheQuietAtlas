import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { action, cos, sin } from '../../world/craft'
import { touch } from '../../world/isles/shapes'
import map from './layout.json' with { type: 'json' }

// Independent joints on each wing and along the train. The geometric transform
// introduced by compression must be included when finding the weights.
function hinge(model: T.Object3D, joints: number[][], along: (p: T.Vector3) => number) {
  const bones: T.Bone[] = []
  for (let j = 0; j < joints.length; j++) {
    const bone = new T.Bone()
    bone.position.fromArray(joints[j]!)
    if (j) bone.position.sub(new T.Vector3().fromArray(joints[j - 1]!))
    ;(bones.at(-1) ?? model).add(bone)
    bones.push(bone)
  }
  model.updateWorldMatrix(true, true)
  const rig = new T.Skeleton(bones)
  const meshes: T.Mesh[] = []
  model.traverse((a) => {
    if (a instanceof T.Mesh) meshes.push(a)
  })
  const p = new T.Vector3()
  const relative = new T.Matrix4().copy(model.matrixWorld).invert()
  for (const old of meshes) {
    const g = old.geometry.clone(),
      positions = g.getAttribute('position')
    const id = new Uint16Array(positions.count * 4),
      mix = new Float32Array(positions.count * 4)
    for (let i = 0; i < positions.count; i++) {
      p.fromBufferAttribute(positions, i).applyMatrix4(old.matrixWorld).applyMatrix4(relative)
      const t = T.MathUtils.clamp(along(p), 0, bones.length - 1)
      const j = Math.min(bones.length - 2, Math.floor(t))
      id[i * 4] = j
      id[i * 4 + 1] = j + 1
      mix[i * 4] = 1 - (t - j)
      mix[i * 4 + 1] = t - j
    }
    g.setAttribute('skinIndex', new T.BufferAttribute(id, 4))
    g.setAttribute('skinWeight', new T.BufferAttribute(mix, 4))
    const m = new T.SkinnedMesh(g, old.material)
    m.name = old.name
    m.position.copy(old.position)
    m.quaternion.copy(old.quaternion)
    m.scale.copy(old.scale)
    m.userData = { ...old.userData }
    m.receiveShadow = m.castShadow = true
    m.frustumCulled = false
    m.raycast = () => {}
    old.parent!.add(m)
    old.removeFromParent()
    m.bind(rig, old.matrixWorld)
  }
  return {
    bones,
    dispose() {
      rig.dispose()
    },
  }
}
export function firebird(v: Visit) {
  const { root } = v.world,
    { piece } = v.parts
  const bird = action(new T.Group(), 'call', 'Diamond phoenix')
  bird.name = 'Firebird'
  root.add(bird)
  bird.position.fromArray(map.heart)
  const heart: T.MeshStandardMaterial[] = []
  piece('Breast', bird).traverse((o) => {
    if (o instanceof T.Mesh && o.material.name === 'Starheart') heart.push(o.material)
  })
  function mount(parent: T.Object3D, name: string, center: T.Vector3, parentCenter?: T.Vector3) {
    const group = new T.Group()
    parent.add(group)
    group.position.copy(center)
    if (parentCenter) group.position.sub(parentCenter)
    piece(name, group).position.copy(center).negate()
    return group
  }
  const spine = new T.Vector3(0, 2.113, 0.227),
    neck = mount(bird, 'Neck', spine)
  const head = mount(neck, 'Mask', new T.Vector3().fromArray(map.neck), spine)
  const jaw = head.getObjectByName('Mandible')!
  const feet = mount(bird, 'Talon', new T.Vector3(0, -3.412, 0.261))
  const wings = [-1, 1].map((s) => {
    const joint = new T.Group()
    bird.add(joint)
    joint.scale.x = s
    const w = action(piece('Pinion', joint), 'quill', 'Crystal plumage')
    w.position.fromArray(map.pin)
    w.position.x *= -1
    const pinion = hinge(
      w,
      [
        [0, 0, 0],
        [-2.74, -0.326, -0.4],
        [-5.024, 3.981, -0.731],
        [-9.611, 7.279, -3.916],
      ],
      (p) => (Math.hypot(p.x, p.y * 0.836) - 0.816) / 3.861,
    )
    for (const [x, y, z, j, l] of [
      [-2, -1.1, 0, 0, 2.74],
      [-2.441, -1, -0.3, 1, 3.39],
      [-3.8, 1, -0.96, 2, 3.41],
      [-3.911, 3.614, -1.737, 3, 2.243],
      [-5.337, -4.26, 0.01, 1, 1.962],
      [-4.61, -3.271, -1.661, 3, 2.647],
    ] as const) {
      touch(pinion.bones[j]!, new T.SphereGeometry(l, 9, 6), 'quill', 'Crystal plumage', [x, y, z])
    }
    return { s, pinion }
  })
  const train = action(piece('Tail', bird), 'quill', 'Diamond train')
  const spineKnots = [
    [0, -2.871, -1.413],
    [1.514, -6.631, -0.576],
    [3.064, -10.391, 0.541],
    [1.371, -14.151, 1.471],
    [-4.813, -17.911, 1.116],
    [-5.183, -21.671, 1.151],
    [-4.318, -25.431, 2.477],
    [0.491, -29.191, 3.78],
    [2.473, -32.951, 4.01],
  ]
  const tail = hinge(train, spineKnots, (p) => (-p.y - 2.871) / 3.76)
  tail.bones.forEach((b, i) =>
    touch(
      b,
      new T.SphereGeometry(i === 8 ? 0.911 : 1.873, 9, 6),
      'quill',
      'Diamond train',
      [0, 0, 0],
    ),
  )
  let breath = 0,
    stroke = 0
  return {
    bird,
    call() {
      breath = 1
    },
    spread() {
      stroke = 1
    },
    reset() {
      breath = stroke = 0
    },
    tick(dt: number) {
      breath = Math.max(0, breath - 0.447 * dt)
      stroke = Math.max(0, stroke - 0.311 * dt)
    },
    draw(t: number, glow: number) {
      const finish = Math.min(1, v.celebration * 0.319)
      const urge = stroke + finish * 0.618 + glow * 0.327
      // The lower beak opens on the call. The heart answers a landing and
      // holds its light when the last fledgling returns to the royal nest.
      const song = v.world.still ? breath : sin(Math.PI * breath ** 2)
      jaw.rotation.z = 0.189 * song
      for (const m of heart) {
        m.emissiveIntensity = 0.74 + 0.09 * sin(t * 1.73) + song + 1.76 * glow + 1.33 * finish
      }
      bird.position.y = map.heart[1]! + 0.231 * sin(1.176 * t) + 1.676 * finish + 0.376 * stroke
      bird.rotation.z = 0.0113 * sin(0.984 * t)
      neck.rotation.set(
        0.036 * sin(t * 0.814),
        -0.052 * sin(t * 0.793),
        0.031 * sin(t * 0.814) - 0.171 * breath,
      )
      head.rotation.set(
        0.047 * cos(t * 0.934),
        map.headTurn + 0.231 * sin(t * 0.691) + 0.276 * breath,
        -0.044 * cos(t * 0.741) - 0.134 * breath - 0.186 * finish,
      )
      feet.rotation.x = 0.04 * sin(1.176 * t) + 0.117 * breath
      for (const { s, pinion } of wings) {
        for (const [j, b] of pinion.bones.entries()) {
          const u = 1.237 * t - j * 0.591 + 0.063 * s
          const f = (0.026 + 0.036 * urge) * sin(u) + 0.054 * urge * cos(u * 1.67)
          b.rotation.set(
            f,
            0.044 * cos(u * 0.713) + 0.048 * urge,
            0.013 * sin(u * 0.87) - 0.018 * finish + 0.027 * urge * sin(u * 1.91),
          )
        }
      }
      for (const [j, b] of tail.bones.entries()) {
        const a = t * 0.92 - j * 0.966
        b.rotation.set(
          0.011 * sin(a + 0.311),
          0.029 * cos(a) + 0.021 * finish,
          0.023 * cos(a) + 0.012 * urge * sin(a * 1.213),
        )
      }
    },
    dispose() {
      for (const a of wings) a.pinion.dispose()
      tail.dispose()
    },
  }
}
