import * as T from 'three'
import { action } from '../../world/craft'
import { touch } from '../../world/isles/shapes'
import type { Models } from '../../world/models'
import { glow } from './dusk'
import type { flames } from './flames'
import { places } from './plan'
import { lamps, near } from './rules.ts'
import { smoke } from './smoke'

// The golden bowls are larger than those of clay, because everybody must find them.
const big = 1.2
// How far above its place the butter of a bowl lies, and its flame begins.
const rim = [0.2, 0.8]
export const wick = (gold: number) => rim[gold]! + 0.13

// Draws one part of the model many times.
export function copies(parts: Models, name: string, count: number, root: T.Object3D) {
  const source = parts.piece(name, new T.Group())
  source.updateWorldMatrix(true, true)
  const pose = new T.Matrix4()
  const meshes: { mesh: T.InstancedMesh; local: T.Matrix4 }[] = []
  source.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const mesh = new T.InstancedMesh(o.geometry, o.material, count)
    mesh.name = name
    // Only the bowls themselves throw a shadow that anybody could see.
    mesh.castShadow = name === 'Clay' || o.material.name === 'Lotus'
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    root.add(mesh)
    meshes.push({ mesh, local: o.matrixWorld.clone() })
  })
  return {
    meshes: meshes.map((m) => m.mesh),
    set(i: number, at: T.Matrix4) {
      for (const { mesh, local } of meshes) {
        mesh.setMatrixAt(i, pose.multiplyMatrices(at, local))
        mesh.instanceMatrix.needsUpdate = true
      }
    },
  }
}

// Bowls that are on the head of somebody, at most this many of each kind.
export const hands = 12

export function bowls(root: T.Group, parts: Models, fire: ReturnType<typeof flames>) {
  const group = new T.Group()
  group.name = 'Lamps'
  root.add(group)
  const clay = copies(parts, 'Clay', lamps + hands, group),
    lotus = copies(parts, 'Lotus', lamps + hands, group),
    butter = copies(parts, 'Butter', lamps, group),
    scarf = copies(parts, 'Scarf', lamps, group),
    rime = copies(parts, 'Rime', lamps, group)
  const hidden = new T.Matrix4().makeScale(0, 0, 0)
  const pose = new T.Object3D()
  // Reach around each lamp generously, as far as the next string allows.
  const shape = new T.CapsuleGeometry(0.62, 1.05, 3, 8)
  places.forEach((p, i) => {
    const ties = Array.from({ length: lamps }, (_, j) => j).filter((j) => near[i]! & (1 << j)).length
    action(
      touch(group, shape, 'lamp-' + i, 'Lamp ' + (i + 1), [p.x, p.y - 0.05, p.z]),
      'lamp-' + i,
      `Lamp ${i + 1}, ${ties} strings`,
    )
  })
  // How full and how bright each lamp is right now, between 0 and 1. A flame
  // that has just caught is larger for a moment.
  const power = new Float32Array(lamps),
    fill = new Float32Array(lamps).fill(1),
    flare = new Float32Array(lamps)
  // What stands on each pillar: clay (0), gold (1), or nothing while it is changed (-1).
  const kind = new Int8Array(lamps)
  const shown = new Float32Array(lamps).fill(-9)
  const burst = smoke(group)
  const turn = new T.Quaternion(),
    snow = new T.Matrix4(),
    cap = new T.Matrix4().makeScale(0.82, 0.9, 0.82).setPosition(0, 0.425, 0),
    across = new T.Vector3(1, 0, 0),
    up = new T.Vector3(0, 1, 0)
  for (let k = 0; k < hands; k++) {
    clay.set(lamps + k, hidden)
    lotus.set(lamps + k, hidden)
  }
  return {
    power,
    fill,
    flare,
    kind,
    burst,
    // A bowl on its way through the air, or on the head of a novice.
    carry(k: number, gold: number, at?: T.Vector3, tilt = 0) {
      pose.rotation.set(0, k, tilt)
      if (at) pose.position.copy(at)
      pose.scale.setScalar(gold ? big : 1)
      pose.updateMatrix()
      ;(gold ? lotus : clay).set(lamps + k, at ? pose.matrix : hidden)
    },
    bowls(lit: number) {
      for (let i = 0; i < lamps; i++) {
        const gold = kind[i]!
        const over = T.MathUtils.smoothstep(1 - fill[i]!, 0.25, 1)
        const marked = lit & (1 << i)
        const key = over + 2 * gold + (marked ? 8 : 0)
        if (key === shown[i]) continue
        shown[i] = key
        const p = places[i]!
        // An empty bowl lies on its side, its dark mouth towards the visitor.
        pose.position.copy(p)
        pose.position.y +=
          (gold ? 0.24 * (big - 1) + 0.16 * over : 0.2 * over) + 0.4 * Math.sin(Math.PI * over)
        pose.position.z += (gold ? -0.3 : 0.05) * over
        pose.rotation.set(0, i * 1.9, 0)
        turn.setFromAxisAngle(across, over * (gold ? 0.95 : 1.33))
        pose.quaternion.premultiply(turn)
        turn.setFromAxisAngle(up, over * (((i * 0.618) % 1) * 0.7 - 0.5))
        pose.quaternion.premultiply(turn)
        pose.scale.setScalar(gold === 1 ? big : 1)
        pose.updateMatrix()
        clay.set(i, gold ? hidden : pose.matrix)
        lotus.set(i, gold === 1 ? pose.matrix : hidden)
        // Snow stays on the upper edge, whichever way the bowl was turned before.
        snow.copy(pose.matrix)
        if (gold === 1) snow.multiply(cap)
        rime.set(i, over > 0.9 && gold >= 0 ? snow.multiply(pose.matrix.makeRotationY(-i * 1.9)) : hidden)
        pose.position.copy(p)
        pose.rotation.set(0, 0.24 * (p.x > 0 ? -1 : 1), 0)
        pose.scale.setScalar(1)
        pose.updateMatrix()
        scarf.set(i, marked ? pose.matrix : hidden)
      }
    },
    draw(time: number, late: number) {
      for (let i = 0; i < lamps; i++) {
        const gold = kind[i] === 1 ? 1 : 0
        const p = places[i]!
        const beat = 1 + 0.09 * Math.sin(time * 9.1 + i * 2.7) + 0.05 * Math.sin(time * 17.3 + i)
        const size = (0.8 + 0.2 * power[i]!) * (gold ? 1.12 : 1) * (1 + 0.9 * flare[i]!)
        fire.lamp(i, power[i]!, wick(gold), size)
        const light = power[i]! * beat * (0.92 + 0.5 * late) * (1 + 1.6 * flare[i]!)
        glow.value[i]!.set(p.x, p.y + 0.42 + rim[gold]!, p.z + 0.05, light)
        const wide = gold ? 0.92 * big : 1.06
        pose.position.set(p.x, p.y + rim[gold]! - (1 - fill[i]!) * 0.2, p.z)
        pose.rotation.set(0, i, 0)
        pose.scale.set(wide, 1.9, wide).multiplyScalar(fill[i]! > 0.7 && kind[i]! >= 0 ? 1 : 0)
        pose.updateMatrix()
        butter.set(i, pose.matrix)
      }
    },
  }
}
