import * as T from 'three'
import { action } from '../../world/craft'
import type { Visit } from '../../world/isles/stage'
import type { Plate } from './plate'
import type { Fiddler } from './crab'
import { bed, drape } from './cloth'
import { thingNames, things } from './rules'

type Dress = (o: T.Object3D) => T.Object3D
type Triple = [number, number, number]
const up = new T.Vector3(0, 1, 0)
// The rosin lies on the brink of the lagoon, right above the nest of the crab.
export const amber = [1.63, -0.56] as const

// Bridge, soundpost and rosin. They lie where they were lost until the crab
// takes them along. After that it wears and carries whatever it has found, and
// in the end each of them goes back to its own place.
export function treasures(v: Visit, violin: T.Group, plate: Plate, crab: Fiddler, dress: Dress) {
  const resting = (x: number, z: number, lift: number, yaw: number) => {
    const g = new T.Group()
    const e = 0.4
    const slope = new T.Vector3(
      plate.floor(x - e, z) - plate.floor(x + e, z),
      2 * e,
      plate.floor(x, z - e) - plate.floor(x, z + e),
    ).normalize()
    g.quaternion.setFromUnitVectors(up, slope).multiply(new T.Quaternion().setFromAxisAngle(up, yaw))
    g.position.set(x, plate.floor(x, z), z).addScaledVector(slope, lift)
    violin.add(g)
    return g
  }
  const held = (host: T.Object3D, at: Triple, turn: Triple) => {
    const g = new T.Group()
    g.position.set(...at)
    g.rotation.set(...turn)
    host.add(g)
    return g
  }
  function trio(
    i: number,
    name: string,
    size: number,
    lies: T.Group,
    carried: T.Group,
    flat = 0,
    large = size,
  ) {
    const free = new T.Group()
    violin.add(free)
    for (const host of [lies, carried, free]) {
      const o = dress(v.parts.piece(name, host))
      if (host !== free) o.scale.setScalar(host === lies ? large : size)
      if (host === lies) o.rotation.x = flat
    }
    action(lies, 'sand-' + things[i], thingNames[i]!)
    for (const host of [carried, free]) action(host, 'crab', 'Fiddler crab')
    free.visible = false
    return { lies, carried, free, size, large }
  }
  // It leans on its bunched up cloth, with its face to the player and the sun.
  const leaning = new T.Vector3(-0.77, 0, 0.64)
  const low = bed(plate, amber[0] + 0.2 * leaning.x, amber[1] + 0.2 * leaning.z, 0.2)
  const lost = [
    trio(
      0,
      'Bridge',
      0.78,
      resting(1.12, 6.45, 0.1, 1.26),
      held(crab.body, [0, 0.118, -0.12], [-0.13, 0, 0]),
      -Math.PI / 2,
    ),
    trio(
      1,
      'Soundpost',
      0.8,
      resting(-1.8, -9.4, 0.08, 1.26),
      held(crab.body, [0.06, 0.222, 0.1], [0, 0.1, 0.03]),
    ),
    trio(
      2,
      'Rosin',
      0.7,
      resting(...amber, 0.13 + low, 0.4),
      held(crab.wrist, [0.74, -0.028, 0], [0, 0.6, 0]),
      0,
      0.86,
    ),
  ]
  lost[2]!.lies.quaternion.premultiply(
    new T.Quaternion().setFromAxisAngle(new T.Vector3().crossVectors(up, leaning).normalize(), 0.5),
  )
  const cloth = dress(v.parts.piece('Velvet', violin))
  cloth.position.set(amber[0], 0, amber[1])
  cloth.rotation.y = 0.75
  cloth.scale.multiplyScalar(0.8)
  action(cloth, 'sand', 'Velvet cloth')
  const bunch = { x: amber[0] + 0.13, z: amber[1] - 0.11, high: 0.19 + low }
  drape(cloth, violin, plate, amber, bunch)
  const back = new T.Matrix4(),
    pose = new T.Matrix4()
  return {
    show(got: number) {
      lost.forEach(({ lies, carried, free }, i) => {
        carried.visible = !!(got & (1 << i))
        lies.visible = !carried.visible
        free.visible = false
      })
    },
    // Where one of them is while the crab still has it, in the violin's frame.
    grip(i: number, at: T.Vector3, turn: T.Quaternion, size: T.Vector3) {
      const { carried, size: k } = lost[i]!
      violin.updateWorldMatrix(true, false)
      carried.updateWorldMatrix(true, false)
      pose
        .multiplyMatrices(back.copy(violin.matrixWorld).invert(), carried.matrixWorld)
        .decompose(at, turn, size)
      size.multiplyScalar(k)
    },
    // Lets one go. From then on it moves by itself.
    loose(i: number) {
      const { lies, carried, free } = lost[i]!
      lies.visible = carried.visible = false
      free.visible = true
      return free
    },
    rest(i: number) {
      const { lies, large } = lost[i]!
      return { position: lies.position, quaternion: lies.quaternion, large }
    },
  }
}
