import * as T from 'three'
import { lids } from '../../world/lids'
import { Detail } from '../../world/detail'
import type { Models } from '../../world/models'
import { fit, fur, moonlight, unmarked, type Coat } from './coat'
import { headAt, postures, skeleton, skull, type Bone, type Posture } from './rig'

const kinds = Object.keys(postures) as Posture[]
// A hare of the clay model is about as long as this on the hill.
export const grown = 1.24
// Below this height in pixels a hare wears its plainer coat.
const afar = 150

// One to five pale flecks: first the shoulder, then the haunch.
const spots: Record<Posture, [number, number, number][]> = {
  Sit: [
    [0.13, 0.46, 0.05],
    [0.13, 0.38, -0.02],
    [0.2, 0.27, -0.12],
    [0.19, 0.26, -0.25],
    [0.2, 0.17, -0.16],
  ],
  Stand: [
    [0.13, 0.55, 0.18],
    [0.13, 0.47, 0.11],
    [0.14, 0.55, -0.24],
    [0.15, 0.51, -0.36],
    [0.15, 0.43, -0.27],
  ],
  Sleep: [
    [0.12, 0.27, 0.12],
    [0.13, 0.24, 0.03],
    [0.2, 0.25, -0.08],
    [0.2, 0.25, -0.22],
    [0.21, 0.16, -0.15],
  ],
}
const tints = [0xe4e6e2, 0xcfc4ba, 0xf6ecd8, 0xbfc2c6, 0xf0dcc4]

export function warren(parts: Models, software = false) {
  const hairs = (n: number) => (software ? Math.ceil(n / 4) : n)
  const coats = Object.fromEntries(
    kinds.map((k) => [k, fit(parts, k + 'Coat', postures[k], hairs(k === 'Sleep' ? 15000 : 18000), 0.026)]),
  ) as Record<Posture, Coat>
  const mask = fit(parts, 'HeadCoat', skull, hairs(20000), 0.014)
  const small = (name: string) => {
    const o = parts.piece(name)
    o.removeFromParent()
    return o
  }
  const [nose, whiskers, eye] = ['Nose', 'Whiskers', 'HareEye'].map(small) as [
    T.Object3D,
    T.Object3D,
    T.Object3D,
  ]
  const lining = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1 })
  // Lids gather as much light as the fur around them.
  lining.customProgramCacheKey = () => 'hare-lids'
  lining.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      'outgoingLight += diffuseColor.rgb * vec3(.3, .29, .31);\n  #include <opaque_fragment>',
    )
  }
  const glint = new T.MeshBasicMaterial({
    color: new T.Color(0.3, 0.36, 0.5),
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })

  // Hang a coat on its bones.
  function wear(host: T.Object3D, coat: Coat, bones: readonly Bone[], layers: T.Material[], ghost: boolean) {
    const made = skeleton(bones, host)
    host.updateWorldMatrix(true, true)
    const frame = new T.Skeleton([...made.values()])
    const sew = (shape: T.BufferGeometry, cloth: T.Material) => {
      const mesh = new T.SkinnedMesh(shape, cloth)
      host.add(mesh)
      mesh.updateWorldMatrix(true, false)
      mesh.bind(frame, mesh.matrixWorld)
      mesh.receiveShadow = !ghost
      mesh.raycast = () => {}
      // The bones carry the skin far from where it was modelled.
      mesh.frustumCulled = false
      return mesh
    }
    if (ghost) {
      const [depth, inside, hair] = layers as [T.Material, T.Material, T.Material]
      sew(coat.skin, depth).renderOrder = 3
      sew(coat.skin, inside).renderOrder = 4
      sew(coat.plain, hair).renderOrder = 5
      return made
    }
    const [under, hair] = layers as [T.Material, T.Material]
    sew(coat.skin, under).castShadow = true
    const full = sew(coat.full, hair),
      plain = sew(coat.plain, hair)
    host.add(
      new Detail(
        [full],
        [plain],
        () => 1.1,
        afar,
        () => null,
      ),
    )
    return made
  }

  function hare(number: number, ghost = false) {
    const root = new T.Group()
    root.scale.setScalar(grown * [1, 0.95, 1.02, 0.98, 0.93][number]!)
    const alpha = { value: 1 }
    const layers = (marks: T.Vector4[]) => {
      if (!ghost) return [fur(marks, tints[number]!, true), fur(marks, tints[number]!, false)]
      const { depth, inside, hair } = moonlight(marks, alpha)
      return [depth, inside, hair]
    }
    const bodies = Object.fromEntries(
      kinds.map((kind) => {
        const host = new T.Group()
        root.add(host)
        const marks = unmarked()
        spots[kind].slice(0, number + 1).forEach(([x, y, z], i) => marks[i]!.set(x, y, z, 0.04))
        const bones = wear(host, coats[kind], postures[kind], layers(marks), ghost)
        const neck = postures[kind].find((b) => b.name === 'neck')! as Bone
        const [at, turn] = headAt[kind]
        const seat = new T.Group()
        seat.position.set(at[0] - neck.joint[0], at[1] - neck.joint[1], at[2] - neck.joint[2])
        seat.rotation.set(turn[0], turn[1], turn[2])
        bones.get('neck')!.add(seat)
        return [kind, { host, bones, seat }]
      }),
    ) as unknown as Record<Posture, { host: T.Group; bones: Map<string, T.Bone>; seat: T.Group }>

    const head = new T.Group()
    root.add(head)
    const ears = wear(head, mask, skull, layers(unmarked()), ghost)
    const bone = ears.get('skull')!
    const blinks: ((awake: number) => void)[] = []
    for (const side of [-1, 1]) {
      const host = new T.Group()
      host.position.set(0.0665 * side, 0.066, 0.094)
      host.rotation.set(-0.08, side * 1.02, 0, 'YXZ')
      host.scale.setScalar(0.031 / 0.0382)
      bone.add(host)
      if (ghost) {
        const shine = new T.Mesh(new T.SphereGeometry(0.031, 14, 10), glint)
        shine.scale.set(1, 0.92, 1)
        shine.position.z = 0.006
        shine.renderOrder = 6
        shine.raycast = () => {}
        const spark = new T.Mesh(new T.SphereGeometry(0.0075, 10, 8), glint.clone())
        spark.material.color.setRGB(1.1, 1.2, 1.4)
        spark.position.set(0.006, 0.013, 0.035)
        spark.renderOrder = 7
        spark.raycast = () => {}
        host.add(shine, spark)
      } else {
        for (const child of eye.clone(true).children) host.add(child)
        blinks.push(
          lids(host, {
            side,
            lining,
            above: new T.Color(0xb98f63).multiply(new T.Color(tints[number])).getHex(),
            below: 0xd9bf95,
            slant: 0.05,
            converge: 0.1,
            width: 0.036,
            gape: [0.027, 0.023],
            face: [0.016, -0.004, -0.001],
          }),
        )
      }
    }
    if (!ghost) {
      bone.add(nose.clone(true), whiskers.clone(true))
    }
    let now: Posture = 'Sit'
    function pose(kind: Posture) {
      now = kind
      for (const k of kinds) bodies[k].host.visible = k === kind
      bodies[kind].seat.add(head)
    }
    pose('Sit')
    blinks.forEach((f) => f(1))
    return {
      root,
      head,
      ears,
      alpha,
      pose,
      get kind() {
        return now
      },
      bones: () => bodies[now].bones,
      seat: () => bodies[now].seat,
      blink: (open: number) => blinks.forEach((f) => f(open)),
    }
  }
  return { hare }
}
export type Hare = ReturnType<ReturnType<typeof warren>['hare']>
