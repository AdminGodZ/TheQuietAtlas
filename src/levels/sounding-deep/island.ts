import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { music } from '../../world/isles/sound'
import { sky } from '../../world/isles/sky'
import { opening, views, light, orbit, tour } from './tour'
import { harbourfront } from './port'
import { birds } from './rookery'
import { coast, safeLens } from './reef'
import { shower } from './shower'
import { survey } from './study'
import { tides } from './tide'
import { bellows } from './bellows'
import { zAxis } from '../../physics/world'
import { pipes } from './organ'
import { action } from '../../world/craft'
import { lamp } from '../../world/isles/shapes'
import asset from '../../assets/sounding-deep/shell.glb?url'

export const load = prepare(asset, makeIsland, (m) => {
  if (m.name === 'Nacre') m.envMapIntensity = 1.39
})
// What the organ plays once the sea has brought everybody home.
const tune = [4, 7, 9, 11, 9, 7, 8, 4, 7, 11, 14]
const beat = 0.4

export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { root } = v.world
    const audio = music([7.226, 2.227, 1.407])
    yield
    const polar = sky(root, {
      seed: 347,
      disk: [-0.826, 0.223, -1, 0.039],
      sun: [1.72, 2.137, 2.28],
      sky: [0x110c2c, 0x1b3251, 0x528ba9],
      land: [0x0c2636, 0x387988],
      hills: 1.377,
      stars: 0.063,
      clouds: 0.923,
      boreal: true,
    })
    const { piece } = v.parts
    for (const k of ['Nacre', 'Bands', 'Porthole']) action(piece(k), 'choir', 'Nautilus')
    yield
    const port = harbourfront(v, audio)
    yield
    const colony = birds(v, audio)
    const path = action(piece('Causeway'), 'reef', 'Cliff path')
    yield
    const room = survey(v, audio)
    yield
    const sea = tides(v, audio)
    yield
    const lungs = bellows(v, audio)
    yield
    const organ = pipes(v, audio)
    yield
    const weather = shower(root)
    yield
    const shore = coast(v, audio)
    let played = 0
    lamp(root, [-3.327, 8.769, 3.117], 0xffb96b, 8.936, 7.713)
    return [
      {
        opening,
        views,
        light,
        orbit,
        tour,
        audio,
        probe: [1.019, 5.438, 3.046],
        indoor: ['studio'],
        duration: 5.9,
        optics: { bloom: 1, defocus: 0.45, haze: 1 },
      },
      {
        guard: safeLens(),
        place(id) {
          room.place(id === 'studio')
          path.visible = shore.bank.visible = id !== 'studio'
        },
        after: sea.ready,
        reset(state) {
          played = 0
          sea.reset(state)
          lungs.reset()
          shore.reset()
          organ.reset()
          port.reset()
          colony.reset()
          room.reset()
        },
        settle() {
          organ.settle()
          colony.settle()
          room.settle()
          sea.settle()
          port.settle()
        },
        tick(dt) {
          while (played < tune.length && v.celebration > 0.7 + beat * played) {
            organ.play('ivory-' + tune[played++]!)
            lungs.puff()
          }
          sea.tick(dt)
          lungs.tick(dt)
          port.tick()
          organ.tick(dt)
          colony.tick(dt)
          room.tick(dt)
          shore.birds.tick(dt)
        },
        draw(t) {
          const glow = Math.min(1, v.celebration)
          shore.draw(t, glow)
          weather(v.world.lake.time, v.wind, glow, v.view === 'studio' || v.world.still)
          polar(1.073 + glow)
          organ.draw(t)
          port.draw(t)
          colony.draw(t)
          room.draw(t)
          sea.draw(t, glow)
          lungs.draw(t, sea.share)
        },
        cue(pass) {
          if (pass(2.763) || pass(21.727)) v.gust()
          if (pass(4.216)) shore.birds.rise()
          if (pass(8.185)) organ.hit('swell')
          for (const [i, key] of [3, 7, 9, 11, 10, 9, 7, 4].entries())
            if (pass(10.28 + i * 0.46)) organ.play('ivory-' + key)
          if (pass(16.664)) port.rock()
          if (pass(19.214)) colony.greet()
          if (pass(25.624)) room.hit('wind')
          if (pass(28.481)) port.ring()
          if (pass(31.734)) organ.swirl()
        },
        finale() {
          organ.swirl()
          port.ring()
          colony.greet()
          shore.birds.rise()
          v.gust(1.476)
        },
        hit(key, point) {
          if (sea.hit(key, point) || lungs.hit(key)) return
          shore.hit(key)
          organ.hit(key)
          port.hit(key)
          colony.hit(key)
          room.hit(key)
        },
        normal: (k) => (k === 'moon' || k === 'luna' ? zAxis : port.hand.normal(k)),
        drag(h, dx, dy) {
          return (
            sea.drag(h) ||
            room.drag(h, dx, dy) ||
            organ.drag(h, dx, dy) ||
            (!v.world.still && port.hand.drag(h))
          )
        },
        release() {
          sea.release()
          organ.release()
          port.hand.release()
        },
        dispose: port.dispose,
      },
    ]
  })
}
