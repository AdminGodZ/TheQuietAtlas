import * as T from 'three'
import { action } from '../../world/craft'
import { zAxis, yAxis, turn } from '../../physics/world'
import { grips } from '../../world/isles/motion'
import { lamp, tint } from '../../world/isles/shapes'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import { poolSurface } from './reef'
import { harbour } from './rig'
import layout from './layout.json' with { type: 'json' }

export function harbourfront(v: Visit, sound: Song) {
  const { piece } = v.parts
  const { root } = v.world
  const cliff = piece('Cliff')
  for (const k of ['Arch', 'Bellhouse']) action(piece(k), 'arch', 'Sea arch')
  for (const k of ['Breakwater', 'Tidebath']) action(piece(k), 'tide', 'Tidal reef')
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
  const pool = action(
    new T.Mesh(
      new T.CylinderGeometry(layout.pool.radius, layout.pool.radius, 0.062, 51),
      new T.MeshStandardMaterial({
        color: 0x12898e,
        roughness: 0.102,
        metalness: 0.187,
        transparent: true,
        opacity: 0.49,
      }),
    ),
    'tide',
    'Tide pool',
  )
  poolSurface(pool.material)
  pool.position.fromArray(layout.pool.at)
  pool.name = 'Rock pool'
  root.add(pool)
  let lit = true
  function ring() {
    if (v.world.still)
      works.chime.setRotation(turn(zAxis, works.chime.rotation().z > 0.03 ? 0 : 0.29), true)
    else works.ring()
    sound.play('chime', 392)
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
      lit = true
    },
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
