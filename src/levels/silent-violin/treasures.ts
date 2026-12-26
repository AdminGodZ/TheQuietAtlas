import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import type { Plate } from './plate'
import type { Fiddler } from './crab'

type Dress = (o: T.Object3D) => T.Object3D
const up = new T.Vector3(0, 1, 0)

// Bridge, soundpost and rosin. They lie where they were lost until the crab
// takes them along. After that it wears and carries whatever it has found.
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
  const held = (host: T.Object3D, at: [number, number, number], turn: [number, number, number]) => {
    const g = new T.Group()
    g.position.set(...at)
    g.rotation.set(...turn)
    host.add(g)
    return g
  }
  const pair = (name: string, size: number, lies: T.Group, carried: T.Group, flat = 0) =>
    [lies, carried].map((host, i) => {
      const o = dress(v.parts.piece(name, host))
      o.scale.setScalar(size)
      if (!i) o.rotation.x = flat
      return host
    }) as [T.Group, T.Group]
  const lost = [
    pair(
      'Bridge',
      0.78,
      resting(0.55, 7.35, 0.1, 0.5),
      held(crab.body, [0, 0.118, -0.12], [-0.13, 0, 0]),
      -Math.PI / 2,
    ),
    pair(
      'Soundpost',
      0.8,
      resting(-1.95, -9.5, 0.08, 0.62),
      held(crab.body, [0.06, 0.222, 0.1], [0, 0.1, 0.03]),
    ),
    pair('Rosin', 0.7, resting(-2.98, 1.35, 0.03, 0.4), held(crab.wrist, [0.74, -0.028, 0], [0, 0.6, 0])),
  ]
  const cloth = dress(v.parts.piece('Velvet', resting(-2.98, 1.35, 0.004, 0.4)))
  cloth.scale.setScalar(0.82)
  return {
    show(got: number) {
      lost.forEach(([lies, carried], i) => {
        carried.visible = !!(got & (1 << i))
        lies.visible = !carried.visible
      })
    },
  }
}
export type Treasures = ReturnType<typeof treasures>
