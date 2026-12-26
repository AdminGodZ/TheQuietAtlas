import * as T from 'three'
import { coats } from '../../world/coats'
import { action } from '../../world/craft'
import { picture } from '../../world/detail'
import type { Models } from '../../world/models'
import { warmed } from './dusk'
import site from './layout.json' with { type: 'json' }

const sides = ['L', 'R'] as const

// Lenses and claws: from far away they are smaller than a dot and only cost time.
const dot = 36
const tiny = (o: T.Object3D) => {
  if (o instanceof T.Mesh && o.material.name === 'Lacquer' && /Arm/.test(o.parent?.name ?? '')) return true
  for (let n: T.Object3D | null = o; n; n = n.parent) if (n.name.includes('Iris')) return true
  return false
}
// How large something is on the screen, in pixels for each unit of its own size.
const spot = new T.Vector3(),
  eye = new T.Vector3()
function size(o: T.Object3D) {
  const camera = picture.eye
  if (!camera) return Infinity
  const away = spot
    .setFromMatrixPosition(o.matrixWorld)
    .distanceTo(eye.setFromMatrixPosition(camera.matrixWorld))
  return (o.scale.x * camera.projectionMatrix.elements[5]! * picture.height) / (2 * away)
}

// Draws one dressed marmot many times. Every copy has its own bones, and all
// copies of a mesh go to the graphics card together.
function crowd(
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

interface Post {
  at: number[]
  yaw: number
  size: number
  // Head: nod, turn, tilt. Arms: lift, spread and twist, left then right.
  head?: number[]
  left?: number[]
  right?: number[]
  lean?: number[]
}
const posts = site.novices as Record<string, Post>

export function folk(root: T.Group, parts: Models) {
  const coat = coats(parts)
  const dress = (who: T.Object3D, name: string, hairs: number, small: boolean) => {
    const part = (tail: string) => who.getObjectByName(name + tail)!
    coat.fur(part('Head'), hairs, small ? 0.03 : 0.026)
    coat.fur(part('Tail'), Math.round(hairs * 0.12), 0.034)
    for (const s of sides) {
      coat.fur(part('Arm' + s), Math.round(hairs * 0.14), 0.026)
      coat.fur(part('HeadEar' + s), Math.round(hairs * 0.08), 0.016)
    }
    return sides.map((s, j) =>
      coat.eye(
        part('HeadIris' + s),
        j ? 1 : -1,
        0.084,
        small ? 0x5a3c2a : 0x8d8278,
        small ? 0x8a5a36 : 0xc9beb0,
      ),
    )
  }
  const place = (o: T.Object3D, { at, yaw, size, lean }: Post) => {
    o.position.fromArray(at)
    o.rotation.set(lean?.[0] ?? 0, yaw, lean?.[1] ?? 0, 'YXZ')
    o.scale.setScalar(size)
  }
  const turn = (o: T.Object3D, by?: number[]) => by && o.rotation.set(by[0]!, by[1]!, by[2]!, 'YXZ')

  // The abbot, at the gong, with a mallet as old as the gong.
  const abbot = action(parts.piece('Abbot'), 'abbot', 'Abbot')
  place(abbot, site.abbot)
  turn(abbot.getObjectByName('AbbotHead')!, site.abbot.head)
  turn(abbot.getObjectByName('AbbotArmL')!, site.abbot.left)
  turn(abbot.getObjectByName('AbbotArmR')!, site.abbot.right)
  const oldEyes = dress(abbot, 'Abbot', 26000, false)
  const mallet = parts.piece('Mallet', abbot)
  mallet.position.set(0.33, 0.62, 0.5)
  mallet.rotation.set(0.03, 0.4, 0.05)

  // The sleeper is a marmot of its own, because its eyes are closed. From far
  // away nobody sees that, so there one of the crowd takes its place.
  const { asleep } = posts
  const sleeper = action(parts.piece('Novice'), 'novice', 'Novice')
  place(sleeper, asleep!)
  turn(sleeper.getObjectByName('NoviceHead')!, asleep!.head)
  turn(sleeper.getObjectByName('NoviceArmL')!, asleep!.left)
  turn(sleeper.getObjectByName('NoviceArmR')!, asleep!.right)
  dress(sleeper, 'Novice', 11000, true).forEach((lid) => lid(0))

  const wing = new T.Group()
  const proto = parts.piece('Novice', wing)
  const eyes = dress(proto, 'Novice', 11000, true)
  eyes.forEach((lid) => lid(1))
  const names = Object.keys(posts)
  const group = new T.Group()
  group.name = 'Novices'
  root.add(group)
  // The coats are cut in the background, so the copies are made on first sight.
  let many: ReturnType<typeof crowd> | undefined
  const hold: Record<string, [string, number[], number[], number?]> = {
    filling: ['Jug', [0.0, 0.66, 0.66], [0.62, 0, 0]],
    sweeping: ['Broom', [0.3, 0.02, 0.62], [-0.17, 0, 0.67], 0.7],
    porter: ['Bundle', [0, 0.2, -0.32], [0, 0, 0], 0.95],
    tending: ['Candle', [0.02, 0.62, 0.62], [0, 0, 0], 2.2],
    tea: ['Jug', [0.0, 0.62, 0.62], [0.1, 0, 0]],
  }
  function gather() {
    many = crowd(proto, names.length, group, (i, close) => {
      if (names[i] !== 'asleep') return false
      return (sleeper.visible = close)
    })
    names.forEach((name, i) => {
      const post = posts[name]!
      place(many!.rigs[i]![0]!, post)
      turn(many!.joint(i, 'Head'), post.head)
      turn(many!.joint(i, 'ArmL'), post.left)
      turn(many!.joint(i, 'ArmR'), post.right)
      const thing = hold[name]
      if (!thing) return
      const held = parts.piece(thing[0], many!.rigs[i]![0]!)
      held.position.fromArray(thing[1])
      held.rotation.set(thing[2][0]!, thing[2][1]!, thing[2][2]!)
      held.scale.setScalar(thing[3] ?? 1)
    })
    many.flush()
  }

  const yak = action(parts.piece('Yak'), 'yak', 'Yak')
  place(yak, site.yak)
  turn(yak.getObjectByName('YakHead')!, site.yak.head)
  coat.fur(yak, 30000, 0.05)
  coat.fur(yak.getObjectByName('YakHead')!, 13000, 0.034)
  coat.fur(yak.getObjectByName('YakTail')!, 2600, 0.06)
  const calm = sides.map((s, j) =>
    coat.eye(yak.getObjectByName('YakIris' + s)!, j ? 1 : -1, 0.046, 0x3a261c, 0x2c1c16),
  )
  const leopard = action(parts.piece('Leopard'), 'leopard', 'Snow leopard')
  place(leopard, site.leopard)
  coat.fur(leopard, 24000, 0.024)
  coat.fur(leopard.getObjectByName('LeopardHead')!, 14000, 0.018)
  coat.fur(leopard.getObjectByName('LeopardTail')!, 6000, 0.024)
  const sharp = sides.map((s, j) =>
    coat.eye(leopard.getObjectByName('LeopardIris' + s)!, j ? 1 : -1, 0.036, 0x9d928c, 0xefeae4),
  )
  for (const one of [abbot, sleeper, wing, yak, leopard])
    one.traverse((o) => {
      if (o instanceof T.Mesh) warmed(o.material)
    })
  const large = [abbot, sleeper, yak, leopard].map((who) => {
    const small: T.Object3D[] = []
    who.traverse((o) => o instanceof T.Mesh && tiny(o) && small.push(o))
    return { who, small }
  })
  return {
    abbot,
    mallet,
    draw(_t: number) {
      for (const { who, small } of large) {
        const seen = size(who) > dot
        small.forEach((o) => (o.visible = seen))
      }
      if (!many) gather()
      many!.flush()
      oldEyes.forEach((lid) => lid(0.52))
      calm.forEach((lid) => lid(0.8))
      sharp.forEach((lid) => lid(0.72))
    },
  }
}
