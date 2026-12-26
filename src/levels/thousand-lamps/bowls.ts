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
const rim = [0.1, 0.24 * (big - 1) + 0.52 * big]
export const wick = (gold: number) => rim[gold]! + 0.06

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
    mesh.castShadow = mesh.receiveShadow = true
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

export function bowls(root: T.Group, parts: Models, fire: ReturnType<typeof flames>) {
  const group = new T.Group()
  group.name = 'Lamps'
  root.add(group)
  const clay = copies(parts, 'Clay', lamps, group),
    lotus = copies(parts, 'Lotus', lamps, group),
    butter = copies(parts, 'Butter', lamps, group),
    scarf = copies(parts, 'Scarf', lamps, group)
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
  const matrix = (i: number, scale: number, turn = i * 1.9, y = 0) => {
    pose.position.copy(places[i]!)
    pose.position.y += y
    pose.rotation.set(0, turn, 0)
    pose.scale.setScalar(scale)
    pose.updateMatrix()
    return pose.matrix
  }
  // How full and how bright each lamp is right now, between 0 and 1.
  const power = new Float32Array(lamps),
    fill = new Float32Array(lamps).fill(1)
  // A lamp that has burned out is turned over, so that everybody sees it is empty.
  const shown = new Float32Array(lamps).fill(-1)
  const burst = smoke(group)
  const turn = new T.Quaternion(),
    back = new T.Vector3()
  return {
    power,
    fill,
    burst,
    bowls(golden: number, lit: number) {
      for (let i = 0; i < lamps; i++) {
        const gold = golden & (1 << i) ? 1 : 0
        const over = T.MathUtils.smoothstep(1 - fill[i]!, 0.25, 1)
        const key = over + 2 * gold + (lit & (1 << i) ? 4 : 0)
        if (key === shown[i]) continue
        shown[i] = key
        const lean = (places[i]!.x > 0 ? -1 : 1) * 0.12
        pose.position.copy(places[i]!)
        // It rolls over its rim and comes to rest on it.
        pose.position.y +=
          (gold ? T.MathUtils.lerp(0.24 * (big - 1), 0.62 * big - 0.27, over) : -0.03 * over) +
          0.55 * Math.sin(Math.PI * over)
        pose.rotation.set(0, i * 1.9, 0)
        back.set(1, 0, 0)
        turn.setFromAxisAngle(back, over * Math.PI)
        pose.quaternion.premultiply(turn)
        turn.setFromAxisAngle(back.set(0, 0, 1), lean * over)
        pose.quaternion.premultiply(turn)
        pose.scale.setScalar(gold ? big : 1)
        pose.updateMatrix()
        clay.set(i, gold ? hidden : pose.matrix)
        lotus.set(i, gold ? pose.matrix : hidden)
        scarf.set(i, lit & (1 << i) ? matrix(i, 1, 0.24 * (places[i]!.x > 0 ? -1 : 1)) : hidden)
      }
    },
    draw(golden: number, time: number, late: number) {
      for (let i = 0; i < lamps; i++) {
        const gold = golden & (1 << i) ? 1 : 0
        const p = places[i]!
        const beat = 1 + 0.09 * Math.sin(time * 9.1 + i * 2.7) + 0.05 * Math.sin(time * 17.3 + i)
        fire.lamp(i, power[i]!, wick(gold), (0.8 + 0.2 * power[i]!) * (gold ? 1.12 : 1))
        glow.value[i]!.set(p.x, p.y + 0.42 + rim[gold]!, p.z + 0.05, power[i]! * beat * (0.92 + 0.5 * late))
        const wide = gold ? 0.92 * big : 1.06
        pose.position.set(p.x, p.y + rim[gold]! - (1 - fill[i]!) * 0.13, p.z)
        pose.rotation.set(0, i, 0)
        pose.scale.set(wide, 1, wide).multiplyScalar(fill[i]! > 0.7 ? 1 : 0)
        pose.updateMatrix()
        butter.set(i, pose.matrix)
      }
    },
  }
}
