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
import { evenLight, watched } from './shade'
import { strings } from './strings'
import type { Plate } from './plate'
import site from './layout.json' with { type: 'json' }

export function* instrument(v: Visit, violin: T.Group, plate: Plate, sun: T.Vector3) {
  const voice = voices(plate)
  voice.sunward.value.copy(inward(sun))
  const wood = evenLight(bellyWood(voice))
  const coats = new Map<T.Material, T.Material>()
  const named = new Map<string, T.Material>()
  function dress(part: T.Object3D) {
    part.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const m = o.material as T.MeshStandardMaterial
      watched(o)
      if (m.name === 'Spruce') {
        wood.side = m.side
        wood.shadowSide = m.shadowSide
        o.material = wood
      } else {
        if (!coats.has(m)) coats.set(m, evenLight(m.name === 'Maple' ? flamed(m) : coat(m)))
        o.material = coats.get(m)!
        named.set(m.name, o.material as T.Material)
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
  // Some lines run out to the rim, so the rim and its moss count as the belly.
  part('Edge', 'sand', 'Belly')
  part('Ribs', 'belly', 'Ribs')
  part('Fittings', 'tail', 'End button')
  const mended = measured(part('Mended', 'crack', 'Mended crack'), violin)
  mended.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    o.material = evenLight(riding((o.material as T.Material).clone(), voice, 'riding'))
  })
  part('Landing', 'landing', 'Landing')
  part('Neck', 'neck', 'Neck')
  part('Fingerboard', 'neck', 'Fingerboard')
  part('Pegbox', 'scroll', 'Peg box')
  part('Scroll', 'scroll', 'Scroll')
  part('Strings', 'coils', 'Strings')
  // Two pegs on the west side turn the note down, the two on the east side up.
  const pegs = [0, 1, 2, 3].map((i) => {
    const peg = part('Peg' + i, i < 2 ? 'low-peg' : 'high-peg', 'Peg')
    const hub = new T.Group()
    const middle = new T.Box3().setFromObject(peg).getCenter(new T.Vector3())
    violin.worldToLocal(middle)
    hub.position.set(0, 1.16, middle.z)
    violin.add(hub)
    hub.add(peg)
    peg.position.sub(hub.position)
    return hub
  })
  yield
  const gut = part('Tailgut', 'tail', 'Tail gut')
  part('Verge', 'sand', 'Moss and thrift')
  part('Beach', 'belly', 'Beach')
  part('PineNorth', 'pine-north', 'Tall pine')
  part('PineSouth', 'pine-south', 'Low pine')
  const mooring = moorings(v, violin, dress)
  const crab = fiddler(v, violin, dress)
  const parts = treasures(v, violin, plate, crab, dress)
  yield
  const loose = strings(violin, named.get('Winding')!, named.get('Gilt')!)
  loose.group.traverse(watched)
  const lagoon = pool(violin, site.pool)
  const colour = (c: number, k: number) => new T.Color(c).multiplyScalar(k)
  const shine = {
    sun: colour(light.key[4], light.key[3]),
    sky: colour(0xd2c5a6, light.sky[2] * Math.PI * 0.9),
    ground: colour(light.sky[1], light.sky[2] * Math.PI * 0.9),
    towards: sun,
  }
  const sand = yield* sandfall(violin, plate, voice, shine)
  return { voice, belly, sand, shine, mooring, crab, parts, pegs, gut, strings: loose, lagoon }
}
export type Instrument = ReturnType<typeof instrument> extends Generator<unknown, infer R> ? R : never
