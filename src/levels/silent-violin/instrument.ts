import * as T from 'three'
import { action } from '../../world/craft'
import type { Visit } from '../../world/isles/stage'
import { bellyShade, bellyWood, voices } from './belly'
import { flamed, riding } from './varnish'
import { coat } from './coats'
import { fiddler } from './crab'
import { moorings } from './moorings'
import { treasures } from './treasures'
import { inward } from './frame'
import { measured } from './measure'
import { light } from './tour'
import { pool } from './sea'
import { sandfall } from './sand'
import type { Plate } from './plate'
import site from './layout.json' with { type: 'json' }

export function instrument(v: Visit, violin: T.Group, plate: Plate) {
  const voice = voices(plate)
  const sun = new T.Vector3().fromArray(light.key).normalize()
  voice.sunward.value.copy(inward(sun))
  const wood = bellyWood(voice)
  const coats = new Map<T.Material, T.Material>()
  function dress(part: T.Object3D) {
    part.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const m = o.material as T.MeshStandardMaterial
      if (m.name === 'Spruce') {
        wood.side = m.side
        wood.shadowSide = m.shadowSide
        o.material = wood
      } else {
        if (!coats.has(m)) coats.set(m, m.name === 'Maple' ? flamed(m) : coat(m))
        o.material = coats.get(m)!
      }
    })
    return part
  }
  const part = (name: string, id: string, label: string) =>
    dress(action(v.parts.piece(name, violin), id, label))
  const belly = measured(part('Belly', 'sand', 'Belly'), violin)
  const shade = bellyShade()
  belly.traverse((o) => {
    if (o instanceof T.Mesh) o.customDepthMaterial = shade
  })
  part('Edge', 'belly', 'Belly')
  part('Ribs', 'belly', 'Ribs')
  part('Fittings', 'tail', 'End button')
  const mended = measured(part('Mended', 'belly', 'Old crack'), violin)
  mended.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    o.material = riding((o.material as T.Material).clone(), voice, 'riding')
  })
  part('Landing', 'left', 'Landing')
  part('Neck', 'neck', 'Neck')
  part('Fingerboard', 'neck', 'Fingerboard')
  part('Pegbox', 'scroll', 'Peg box')
  part('Scroll', 'scroll', 'Scroll')
  part('Strings', 'neck', 'Loose strings')
  for (let i = 0; i < 4; i++) part('Peg' + i, i < 2 ? 'peg-down' : 'peg-up', 'Peg')
  part('Tailgut', 'tail', 'Tail gut')
  part('Verge', 'belly', 'Moss and thrift')
  part('Beach', 'belly', 'Beach')
  part('PineNorth', 'belly', 'Pine')
  part('PineSouth', 'belly', 'Pine')
  const mooring = moorings(v, violin, dress)
  const crab = fiddler(v, violin, dress)
  const parts = treasures(v, violin, plate, crab, dress)
  pool(violin, site.pool)
  const colour = (c: number, k: number) => new T.Color(c).multiplyScalar(k)
  const sand = sandfall(violin, plate, voice, {
    sun: colour(light.key[4], light.key[3]),
    sky: colour(0xd2c5a6, light.sky[2] * Math.PI * 0.9),
    ground: colour(light.sky[1], light.sky[2] * Math.PI * 0.9),
    towards: sun,
  })
  return { voice, belly, sand, mooring, crab, parts }
}
export type Instrument = ReturnType<typeof instrument>
