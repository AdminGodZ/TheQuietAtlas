import * as T from 'three'
import { lids } from '../../world/lids'
import { groom } from '../../world/groom'
import { skinOf } from '../../world/pelt'
import { distant, follow, sparse } from '../../world/tailor'
import { action, cos, sin } from '../../world/craft'
import { moss } from './garden'
import type { Models } from './assets'

const { smoothstep, lerp } = T.MathUtils

// The belly stays planted while the ribs rise. The end of the neck is bound to
// the skull itself, so the ruff always meets the head wherever it turns.
function rig(flank: T.Object3D, head: T.Object3D) {
  const [pelvis, chest, neck] = [new T.Bone(), new T.Bone(), new T.Bone()]
  chest.position.set(0.06, 0.092, -0.147)
  neck.position.copy(head.position)
  neck.quaternion.copy(head.quaternion)
  flank.add(pelvis, chest, neck)
  flank.updateWorldMatrix(true, true)
  const bones = new T.Skeleton([pelvis, chest, neck])
  return {
    weigh(skin: T.BufferGeometry) {
      const at = skin.getAttribute('position')
      const count = at.count
      const ids = new Uint8Array(count * 4),
        weights = new Uint8Array(count * 4)
      for (let i = 0; i < count; i++) {
        const x = at.getX(i),
          y = at.getY(i),
          z = at.getZ(i)
        const free = smoothstep(y, 0.09, 0.25)
        const nape = smoothstep(z, -0.215, 0.015) * smoothstep(-x, 0.02, 0.17) * smoothstep(y, 0.1, 0.24)
        const raise = Math.round(nape * 255),
          breath = Math.round(free * (1 - nape) * 255)
        ids.set([0, 1, 2, 0], i * 4)
        weights.set([255 - raise - breath, breath, raise, 0], i * 4)
      }
      skin.setAttribute('skinIndex', new T.BufferAttribute(ids, 4))
      skin.setAttribute('skinWeight', new T.BufferAttribute(weights, 4, true))
    },
    bind(shape: T.BufferGeometry, material: T.Material) {
      const mesh = new T.SkinnedMesh(shape, material)
      flank.add(mesh)
      mesh.updateWorldMatrix(true, false)
      mesh.bind(bones, mesh.matrixWorld)
      return mesh
    },
    move(breath: number) {
      chest.scale.set(1 + breath * 0.008, 1 + breath * 0.032, 1 + breath * 0.016)
      neck.position.copy(head.position)
      neck.quaternion.copy(head.quaternion)
    },
    dispose() {
      bones.dispose()
    },
  }
}

export function fox(parts: Models, software = false) {
  const root = action(parts.piece('Fox'), 'fox', 'Sleeping fox')
  const find = (name: string) => root.getObjectByName(name)!
  const head = find('Mask'),
    tail = find('Brush'),
    flank = find('Flank')
  root.updateWorldMatrix(true, true)
  const skeleton = rig(flank, head)
  const hair = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 1,
  })
  let under: T.MeshStandardMaterial | undefined
  for (const [name, hairs, locks] of [
    ['Flank', 16000, 0.034],
    ['Brush', 8500, 0.042],
    ['Mask', 21000, 0.02],
    ['EarL', 3000, 0.014],
    ['EarR', 3000, 0.014],
  ] as const) {
    const part = find(name)
    let base: T.Mesh | undefined
    find(name + 'Surface').traverse((n) => {
      if (n instanceof T.Mesh) base = n
    })
    if (!base) throw new Error('Missing pelt on ' + name)
    // The skin only shows between the hairs, where little light arrives.
    under ??= Object.assign((base.material as T.MeshStandardMaterial).clone(), {
      color: new T.Color().setScalar(0.72),
    })
    base.material = under
    const skin = skinOf(base, part)
    const supple = part === flank
    if (supple) {
      skeleton.weigh(skin)
      base.visible = false
      const body = skeleton.bind(skin, under)
      body.castShadow = body.receiveShadow = true
    }
    const style = {
      fur: { hairs: software ? Math.ceil(hairs / 3) : hairs, seed: hairs + name.length, locks },
    }
    const [full, plain] = groom(skin, [style, ...sparse(style)], (coat, roots) => {
      if (supple) follow(coat, skin, roots)
    }).map((coat) => {
      const fur = supple ? skeleton.bind(coat, hair) : new T.Mesh(coat, hair)
      fur.raycast = () => {}
      fur.receiveShadow = true
      return fur
    })
    part.add(distant(skin, full!, plain!))
  }
  const lining = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 1,
  })
  const ears = [find('EarL'), find('EarR')],
    eyes = [-1, 1].map((side) =>
      lids(find(side < 0 ? 'EyeL' : 'EyeR'), {
        side,
        lining,
        above: 0xcf6620,
        below: 0xc06c30,
      }),
    )
  const nest = head.position.clone(),
    rest = new T.Euler().setFromQuaternion(head.quaternion, 'YXZ')
  const perk = ears.map((e) => new T.Euler().setFromQuaternion(e.quaternion, 'YXZ'))
  const wag = tail.quaternion.clone(),
    sway = new T.Quaternion(),
    vertical = new T.Vector3(0, 1, 0)
  moss(root, [0.031, -0.026, 0.07], 0.66, 0.58, software)
  let remaining = 0,
    lift = 0
  return {
    root,
    dispose: skeleton.dispose,
    reset() {
      remaining = lift = 0
    },
    wake(still: boolean) {
      remaining = still && remaining > 0 ? 0 : 5.393
    },
    step(t: number, dt: number, still: boolean) {
      remaining = Math.max(0, remaining - dt)
      const goal = Math.min(1, remaining / 1.053)
      lift += (goal - lift) * (still ? 1 : 1 - Math.exp(-dt * (goal > lift ? 3.978 : 4.119)))
      const breath = still ? 0 : sin(t * 2.568 + 0.221 * sin(t * 0.52))
      const look = still ? 0 : sin(0.963 * t)
      head.position.set(nest.x + 0.005 * lift, nest.y + 0.185 * lift + 0.003 * breath, nest.z + 0.012 * lift)
      head.rotation.set(
        lerp(rest.x, -0.5, lift),
        lerp(rest.y, 0.2, lift) + 0.24 * lift * look,
        lerp(rest.z, -0.11, lift) + 0.012 * breath + 0.09 * lift * (still ? 0 : cos(0.97 * t)),
        'YXZ',
      )
      skeleton.move(breath)
      const blink = still ? 1 : 1 - Math.max(0, cos(t * 2.389)) ** 72
      eyes.forEach((f) => f(lift * blink))
      ears.forEach((e, i) => {
        const flick = still ? 0 : Math.max(0, cos(t * 1.495 + 2.71 * i)) ** 37
        const side = i ? 1 : -1,
          { x, y, z } = perk[i]!
        // Laid back and out in sleep, upright and forward when listening.
        e.rotation.set(
          x - 0.2 * (1 - lift) + 0.2 * flick,
          y + side * 0.25 * (1 - lift),
          z - side * (0.12 * (1 - lift) + 0.14 * flick),
          'YXZ',
        )
      })
      tail.quaternion
        .copy(wag)
        .premultiply(sway.setFromAxisAngle(vertical, 0.012 * breath + (still ? 0 : 0.05 * sin(3 * t) * lift)))
    },
  }
}
