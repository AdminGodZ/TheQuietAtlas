import type * as T from 'three'
import { lids, type Lids } from './lids'
import { plumage } from './plumage'
import { tailor } from './tailor'
import type { Models } from './models'

// A coat is fitted once per sculpt, then shared by all its instances.
// Moving the host moves the skin, its coat and the original picking surface.
export function coats(parts: Models) {
  const { dress, lining } = tailor()
  let feathers: ReturnType<typeof plumage> | undefined
  const mount = (host: T.Object3D) => parts.piece(host.name + 'Coat', host)
  return {
    eye(
      eye: T.Object3D,
      side: number,
      radius: number,
      above: number,
      below: number,
      look: Partial<Lids> = {},
    ) {
      eye.scale.setScalar(radius / 0.0382)
      return lids(eye, {
        side,
        lining,
        above,
        below,
        slant: 0.021,
        converge: 0.137,
        width: 0.034,
        gape: [0.028, 0.024],
        face: [0.013, -0.003, 0.001],
        ...look,
      })
    },
    fur(host: T.Object3D, hairs: number, locks = 0.024) {
      dress(mount(host), { fur: { hairs, locks, seed: hairs } })
    },
    feathers(host: T.Object3D, seed: number, spots: number = 0) {
      dress(mount(host), {
        feathers: { seed, gap: 0.47, relief: 0.78, spots },
        material: (feathers ??= plumage()),
      })
    },
  }
}
