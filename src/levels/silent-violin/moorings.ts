import * as T from 'three'
import { action } from '../../world/craft'
import type { Visit } from '../../world/isles/stage'
import { smooth } from './ease'
import { notes } from './rules'
import site from './layout.json' with { type: 'json' }

type Dress = (o: T.Object3D) => T.Object3D
const climb = 0.118 // metres the screw rises with every turn, one for each note
const wheelAt = -0.45
const { sin, cos, PI } = Math
const round = 7 // seconds the boat needs for its circle

// The tailpiece, afloat behind the violin, and what is tied up to it.
export function moorings(v: Visit, violin: T.Group, dress: Dress) {
  const quay = new T.Group()
  quay.name = 'Mooring'
  violin.add(quay)
  const part = (name: string, id: string, label: string, host = quay) =>
    dress(action(v.parts.piece(name, host), id, label))
  part('Quay', 'tail', 'Tailpiece')
  part('TunerPost', 'tuner', 'Fine tuner').position.set(wheelAt, 0.003, 0)
  const screw = part('TunerScrew', 'tuner', 'Fine tuner')
  const whelk = part('Whelk', 'hermit', 'Whelk')
  whelk.position.set(1.62, 0.505, -0.02)
  whelk.rotation.y = 2.7
  whelk.scale.setScalar(0.95)
  const hermit = part('Hermit', 'hermit', 'Hermit crab')
  const mouth = new T.Group()
  mouth.position.y = 0.411
  whelk.add(mouth)
  mouth.add(hermit)
  // The boat is only moored there. It stays on the water whatever happens.
  const berth = new T.Group()
  berth.position.set(site.quay.at[0]!, 0, site.quay.at[1]!)
  berth.rotation.y = site.quay.turn
  violin.add(berth)
  const boat = part('Boat', 'boat', 'Feather boat', berth)
  // A feather is too thin to be touched.
  const about = new T.Mesh(new T.SphereGeometry(0.5, 12, 8), new T.MeshBasicMaterial({ visible: false }))
  about.position.y = 0.45
  boat.add(action(about, 'boat', 'Feather boat'))
  // The fiddler crab's own bed, afloat in the round eye of the east hole.
  const nest = part('Nest', 'nest', 'Cork raft', violin)
  let shy = 0,
    sailing = -1,
    rocked = 0
  return {
    quay,
    screw,
    whelk,
    // Knock, and it is gone. After a while it looks out again.
    knock() {
      shy = 1
    },
    sail() {
      if (sailing < 0) sailing = 0
      return sailing === 0
    },
    rock() {
      rocked = 1
    },
    reset() {
      shy = rocked = 0
      sailing = -1
    },
    tick(dt: number) {
      shy = Math.max(0, shy - dt / 3.2)
      rocked *= Math.exp(-1.1 * dt)
      if (sailing >= 0 && (sailing += dt) > round) sailing = -1
    },
    // "home" is how far the tailpiece has come back to where it belongs.
    draw(time: number, note: number, home = 0) {
      const hidden = smooth(shy, 0, 0.45)
      hermit.position.set(0.02 * hidden, 0.03 * hidden, -0.3 * hidden)
      hermit.scale.setScalar(1 - 0.42 * hidden)
      hermit.rotation.set(0.03 * sin(time * 1.1), 0.1 * sin(time * 0.37) * (1 - hidden), 0)
      const [x, z] = site.quay.at as [number, number]
      const turn = site.quay.turn
      // It is lifted over the edge of the body and turns as it comes down.
      const over = sin(PI * home)
      quay.position.set(
        x * (1 - home) + 1.1 * over,
        2.46 * smooth(home, 0, 0.8) + 1.5 * over + 0.012 * sin(time * 0.61) * (1 - home),
        z + (7.75 - z) * home,
      )
      quay.rotation.set(0, turn + (1.5 * PI - turn) * home, -0.1 * home + 0.12 * over, 'YXZ')
      const swing = rocked * sin(time * 5.3)
      nest.position.set(
        1.24 + 0.03 * sin(time * 0.23),
        site.pool + 0.01 * sin(time * 0.9) - 0.03 * rocked * Math.abs(sin(time * 5.3)),
        0.86,
      )
      nest.rotation.set(
        0.02 * sin(time * 0.7) + 0.13 * swing,
        0.5 + 0.3 * sin(time * 0.11) + 0.5 * rocked,
        0.02 * sin(time * 0.53) + 0.08 * rocked * sin(time * 4.1),
      )
      // Once round, with the bow always ahead, and back to its mooring.
      const way = sailing < 0 ? 0 : smooth(sailing, 0, round) * 2 * PI,
        wide = 0.8,
        aside = 0.42 // the ribs of the violin are close
      boat.position.set(
        0.32 + wide * sin(way) - aside * (1 - cos(way)),
        0.014 * sin(time * 0.83 + 1),
        1.75 + 1.15 * wide * (1 - cos(way)),
      )
      const speed = sailing < 0 ? 0 : sin((PI * sailing) / round)
      boat.rotation.set(0.12 * speed, 0.16 - way, 0.025 * sin(time * 0.71) + 0.05 * speed * sin(time * 2.3))
      screw.position.set(wheelAt, 0.44 + note * climb, 0)
      screw.rotation.y = -note * PI * 2 * (1 - 1 / notes)
    },
  }
}
export type Moorings = ReturnType<typeof moorings>
