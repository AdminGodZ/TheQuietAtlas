import { action, sin } from '../../world/craft'
import { petals } from './petals'
import { lamp } from '../../world/isles/shapes'
import { mist } from '../../world/isles/mist'
import { cascade, type Drop } from '../../world/isles/cascade'
import { grips } from '../../world/isles/motion'
import { shaft } from '../../world/isles/rotor'
import { Physics, zAxis } from '../../physics/world'
import { Pivot } from '../../world/motion'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import map from './layout.json' with { type: 'json' }
export function sanctuary(v: Visit, sound: Song) {
  const {
      world,
      parts: { piece },
    } = v,
    { root } = world
  const sim = new Physics(),
    hand = grips(sim)
  action(piece('Glasswood'), 'air', 'Glass trees')
  action(piece('Bloom'), 'air', 'Alpine stars')
  const quartz = action(piece('Needle'), 'falls', 'Quartz pillars')
  const rock = action(piece('Fault'), 'air', 'The crags')
  action(piece('Pinnacle'), 'falls', 'Opal falls')
  action(piece('Saplings'), 'aerie', 'The eyrie')
  action(piece('Pavilion'), 'shrine', 'The court of the sun')
  action(piece('Shrine'), 'shrine', 'The processional')
  action(piece('Steps'), 'cradle', 'Pearl terraces')
  action(piece('Belfry'), 'bells', 'Wind chime')
  const chime = action(piece('Chime'), 'bells', 'Wind chime')
  chime.position.fromArray(map.chime)
  const clapper = new Pivot(1.468, 0.47, 0, 0.573)
  const face = action(piece('Clock'), 'wheel', 'Sun wheel')
  face.position.fromArray(map.spindle)
  const sun = shaft(sim, hand, 'wheel', face, zAxis, 2.913, 14.13)
  const streams = map.water.map(([x, y, z, w]): Drop => ({
    lip: [x!, y! - 0.039, z! + 0.081],
    width: 1.89 * w!,
    speed: 1.514,
    bottom: 0.063,
    angle: 0,
  }))
  const splash = cascade(root, streams, 'water', 0x9edaff)
  const fog = mist(root, {
    origin: [0.02, 1.036, 2.141],
    count: 63,
    spread: [21.417, 0.536, 16.177],
    tint: 0x9ba6f6,
    shade: 0x31478d,
    amount: 0.193,
    width: 14.11,
    height: 2.713,
    speed: 0.012,
    seed: 1653,
  })
  const clouds = mist(root, {
    origin: [-0.66, 5.674, -9.11],
    count: 47,
    spread: [23.14, 1.775, 3.86],
    tint: 0xb9c7ff,
    shade: 0x564183,
    amount: 0.178,
    width: 13.112,
    height: 4.314,
    speed: 0.023,
    seed: 1951,
    lift: 2.717,
  })
  const float = petals(root, [rock, quartz])
  const glow = lamp(root, [0.131, 5.713, -17.364], 0xffab67, 29, 8.43)
  const light = lamp(root, [-11.784, 3.28, 0.47], 0x33e7ff, 42, 8.111)
  const dawn = lamp(root, [11.217, 3.417, 1.623], 0xc769ff, 43, 8.827)
  let pulse = 0
  function hit(k: string) {
    if (k === 'air' || k === 'water') {
      pulse = 1
      v.gust(1.141)
      sound.play(k === 'water' ? 'water' : 'leaf')
      if (k === 'water') for (const f of streams) world.ripple(f.lip[0], f.lip[2] + 1.424)
    }
    if (k === 'wheel') {
      sun.push(world.still)
      sound.play('brass', 339)
    }
    if (k === 'bells') {
      if (world.still) clapper.stop(clapper.angle > 0.01 ? -0.285 : 0.319)
      else clapper.push(clapper.velocity >= 0 ? 1.33 : -1.33)
      sound.play('chime', 786)
    }
  }
  return {
    hit,
    drag: hand.drag,
    release: hand.release,
    normal: hand.normal,
    reset() {
      pulse = 0
      hand.reset()
      sun.start(0.174)
      clapper.stop(0)
    },
    tick(dt: number) {
      pulse = Math.max(0, pulse - dt * 0.411)
      clapper.advance(dt)
      sun.tick(0.142 + 0.503 * v.wind + 0.21 * pulse)
      sim.advance()
    },
    draw(t: number, burst: number) {
      hand.draw()
      chime.rotation.z = clapper.angle
      splash(t)
      float(t, v.wind)
      fog(v.wind, 1 + pulse * 0.546)
      clouds(v.wind, 1 + pulse * 0.321)
      glow.intensity = 26 + 6 * sin(t * 2.971) + 26 * burst
      dawn.intensity = 33 + 9 * sin(t * 0.82) + 43 * pulse
      light.intensity = 33 + 9 * sin(t * 0.827 + 0.913) + 43 * pulse
    },
    dispose() {
      sim.dispose()
    },
  }
}
