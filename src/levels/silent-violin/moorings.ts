import * as T from 'three'
import { action } from '../../world/craft'
import type { Visit } from '../../world/isles/stage'
import { notes } from './rules'
import site from './layout.json' with { type: 'json' }

type Dress = (o: T.Object3D) => T.Object3D
const climb = 0.118 // metres the screw rises with every turn, one for each note
const wheelAt = -0.45

// The tailpiece, afloat behind the violin, and what is tied up to it.
export function moorings(v: Visit, violin: T.Group, dress: Dress) {
  const quay = new T.Group()
  quay.name = 'Mooring'
  quay.position.set(site.quay.at[0]!, 0, site.quay.at[1]!)
  quay.rotation.y = site.quay.turn
  violin.add(quay)
  const part = (name: string, id: string, label: string, host = quay) =>
    dress(action(v.parts.piece(name, host), id, label))
  part('Quay', 'tail', 'Tailpiece')
  part('TunerPost', 'tuner', 'Fine tuner').position.set(wheelAt, 0.003, 0)
  const screw = part('TunerScrew', 'tuner', 'Fine tuner')
  const boat = part('Boat', 'tail', 'Shell boat')
  boat.position.set(0.32, 0, 1.75)
  boat.rotation.y = 0.16
  const whelk = part('Whelk', 'hermit', 'Whelk')
  whelk.position.set(1.62, 0.505, -0.02)
  whelk.rotation.y = 2.7
  whelk.scale.setScalar(0.95)
  const hermit = part('Hermit', 'hermit', 'Hermit crab')
  const mouth = new T.Group()
  mouth.position.y = 0.411
  whelk.add(mouth)
  mouth.add(hermit)
  // The fiddler crab's own bed, afloat in the round eye of the east hole.
  const nest = part('Nest', 'right', 'Cork raft', violin)
  let shy = 0,
    before = 0
  return {
    quay,
    screw,
    // Knock, and it is gone. After a while it looks out again.
    knock() {
      shy = 1
    },
    draw(time: number, note: number) {
      shy = Math.max(0, shy - Math.min(0.1, Math.max(0, time - before)) / 3.2)
      before = time
      const hidden = T.MathUtils.smoothstep(shy, 0, 0.45)
      hermit.position.set(0.02 * hidden, 0.03 * hidden, -0.3 * hidden)
      hermit.scale.setScalar(1 - 0.42 * hidden)
      hermit.rotation.set(0.03 * Math.sin(time * 1.1), 0.1 * Math.sin(time * 0.37) * (1 - hidden), 0)
      quay.position.y = 0.012 * Math.sin(time * 0.61)
      nest.position.set(1.24 + 0.03 * Math.sin(time * 0.23), site.pool + 0.01 * Math.sin(time * 0.9), 0.86)
      nest.rotation.set(
        0.02 * Math.sin(time * 0.7),
        0.5 + 0.3 * Math.sin(time * 0.11),
        0.02 * Math.sin(time * 0.53),
      )
      boat.position.y = 0.014 * Math.sin(time * 0.83 + 1)
      boat.rotation.z = 0.025 * Math.sin(time * 0.71)
      screw.position.set(wheelAt, 0.44 + note * climb, 0)
      screw.rotation.y = -note * Math.PI * 2 * (1 - 1 / notes)
    },
  }
}
export type Moorings = ReturnType<typeof moorings>
