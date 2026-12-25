import { action } from '../../world/craft'
import { zAxis, yAxis, turn } from '../../physics/world'
import { grips } from '../../world/isles/motion'
import { lamp, tint } from '../../world/isles/shapes'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import { harbour } from './rig'
import site from './layout.json' with { type: 'json' }

const { at: buoyAt } = site.buoy

export function harbourfront(v: Visit, sound: Song) {
  const { piece } = v.parts
  const { root } = v.world
  const cliff = piece('Cliff')
  for (const k of ['Arch', 'Bellhouse']) action(piece(k), 'arch', 'Sea arch')
  action(piece('Breakwater'), 'reef', 'Tidal reef')
  const pier = action(piece('Jetty'), 'lanterns', 'Walkway lanterns')
  const m = tint(pier, 'Light')
  const buoy = action(piece('Buoy'), 'buoy', 'Bell buoy')
  const bell = action(piece('Bell'), 'bell', 'Bell')
  const works = harbour(v.world.lake),
    hand = grips(works.p)
  hand.bind('bell', works.chime, bell, zAxis, 9.135, 1.666)
  hand.bind('buoy', works.hull, buoy, yAxis, 3.47)
  const beacon = lamp(buoy, [0, 1.327, 0], 0xff592c, 1.6, 3.379)
  const lamps = [
    lamp(root, [5.791, 2.419, 5.78], 0xff9229, 5.473, 5.17),
    lamp(root, [-11.746, 5.374, 1.91], 0xff962a, 6.141, 6.456),
  ]
  let lit = true
  function ring() {
    if (v.world.still)
      works.chime.setRotation(turn(zAxis, works.chime.rotation().z > 0.03 ? 0 : 0.29), true)
    else works.ring()
    sound.play('chime', 392)
  }
  // Lay the buoy on the sea wherever the tide has left it.
  function afloat() {
    const [x, y, z] = buoyAt as [number, number, number]
    works.hull.setTranslation({ x, y: y + v.world.lake.level, z }, true)
  }
  function rock() {
    const q = works.hull.translation()
    if (!v.world.still) works.rock()
    v.world.ripple(q.x, q.z)
    sound.play('chime', 587)
  }
  return {
    cliff,
    hand,
    works,
    ring,
    rock,
    reset() {
      hand.reset()
      afloat()
      lit = true
    },
    settle: afloat,
    tick() {
      works.tick()
    },
    draw(t: number) {
      hand.draw()
      beacon.intensity = 0.417 + 3.419 * Math.pow(Math.max(0, Math.sin(3.704 * t)), 4)
      lamps[0]!.intensity = lit ? 5.471 : 0
      m.forEach((g) => (g.emissiveIntensity = lit ? 1.371 : 0.097))
    },
    hit(k: string) {
      if (k === 'bell') ring()
      if (k === 'buoy') rock()
      if (k === 'lanterns') {
        lit = !lit
        sound.play('tap')
      }
    },
    dispose() {
      works.p.dispose()
    },
  }
}
