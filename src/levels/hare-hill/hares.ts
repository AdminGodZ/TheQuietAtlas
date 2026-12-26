import * as T from 'three'
import { lids } from '../../world/lids'
import { Detail } from '../../world/detail'
import type { Models } from '../../world/models'
import { fit, fur, type Coat } from './coat'
import { moonlight } from './ghost'
import { headAt, headSize, postures, skeleton, skull, type Bone, type Posture } from './rig'

const kinds = Object.keys(postures) as Posture[]
// A hare of the clay model is about as long as this on the hill.
export const grown = 1.16
// Below this height in pixels a hare wears its plainer coat.
const afar = 150

const tints = [0xe4e6e2, 0xcfc4ba, 0xf6ecd8, 0xbfc2c6, 0xf0dcc4]

// Lids and eyes gather as much light as the fur around them.
function lifted(m: T.MeshStandardMaterial, name: string, much: number) {
  m.customProgramCacheKey = () => 'hare-' + name
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `outgoingLight += diffuseColor.rgb * ${much.toFixed(2)};\n  #include <opaque_fragment>`,
    )
  }
  return m
}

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
  const lining = lifted(
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1 }),
    'lids',
    0.3,
  )
  // An eye is a drop of amber, and shows its dark colour even in the shade.
  eye.traverse((o) => {
    if (o instanceof T.Mesh) o.material = lifted((o.material as T.MeshStandardMaterial).clone(), 'eye', 0.3)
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
      const [depth, inside, outline] = layers as [T.Material, T.Material, T.Material]
      sew(coat.skin, depth).renderOrder = 3
      sew(coat.skin, inside).renderOrder = 4
      sew(coat.skin, outline).renderOrder = 5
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
    const size = grown * [1, 0.95, 1.02, 0.98, 0.93][number]!
    root.scale.setScalar(size)
    const alpha = { value: 1 }
    const ear = { value: number + 1 }
    const layers = (kind: Posture | 'Head') =>
      ghost
        ? [...moonlight(kind, number, alpha, ear)]
        : [true, false].map((base) => fur(ear, tints[number]!, base, kind === 'Head'))
    const bodies = Object.fromEntries(
      kinds.map((kind) => {
        const host = new T.Group()
        root.add(host)
        const bones = wear(host, coats[kind], postures[kind], layers(kind), ghost)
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
    head.scale.setScalar(headSize)
    root.add(head)
    const ears = wear(head, mask, skull, layers('Head'), ghost)
    const bone = ears.get('skull')!
    const blinks: ((awake: number) => void)[] = []
    // A ghost has neither eyes nor whiskers.
    for (const side of ghost ? [] : [-1, 1]) {
      const host = new T.Group()
      host.position.set(0.0435 * side, 0.0765, 0.094)
      host.rotation.set(-0.06, side * 1.12, 0, 'YXZ')
      host.scale.setScalar(0.0325 / 0.0382)
      bone.add(host)
      for (const child of eye.clone(true).children) host.add(child)
      blinks.push(
        lids(host, {
          side,
          lining,
          above: new T.Color(0xd2b888).multiply(new T.Color(tints[number])).getHex(),
          below: 0xd9bf8d,
          slant: 0.05,
          converge: 0.1,
          width: 0.036,
          gape: [0.027, 0.023],
          face: [0.016, -0.004, -0.001],
        }),
      )
    }
    if (!ghost) bone.add(nose.clone(true), whiskers.clone(true))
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
      size,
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
