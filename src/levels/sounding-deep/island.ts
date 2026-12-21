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
import { rehearsal } from './wire'
import { zAxis } from '../../physics/world'
import { pipes } from './organ'
import { action } from '../../world/craft'
import { lamp } from '../../world/isles/shapes'
import asset from '../../assets/sounding-deep/shell.glb?url'

export const load = prepare(asset, makeIsland, (m) => {
  if (m.name === 'Nacre') m.envMapIntensity = 1.39
})
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { root } = v.world
    const audio = music({
      bars: [
        [38, 57, 62, 65, 69],
        [36, 67, 65, 64, 0],
        [34, 62, 69, 72, 74],
        [33, 76, 72, 69, 0],
        [38, 65, 62, 57, 60],
        [41, 64, 65, 67, 69],
        [43, 70, 74, 69, 65],
        [40, 64, 62, 60, 0],
        [34, 57, 60, 62, 65],
        [36, 67, 65, 67, 69],
        [33, 64, 61, 57, 61],
        [38, 62, 69, 74, 0],
      ],
      timbre: 'organ',
      location: [7.226, 2.227, 1.407],
      bed: [594, 1261, 193],
      seed: 2317,
    })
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
    const path = action(piece('Causeway'), 'tide', 'Cliff path')
    yield
    const room = survey(v, audio)
    yield
    const lyre = rehearsal(v, audio)
    yield
    const organ = pipes(v, audio)
    yield
    const weather = shower(root)
    yield
    const shore = coast(v, audio)
    lamp(root, [-3.327, 8.769, 3.117], 0xffb96b, 8.936, 7.713)
    return [
      { opening, views, light, orbit, tour, audio, probe: [1.019, 5.438, 3.046], indoor: ['studio'] },
      {
        guard: safeLens(),
        place(id) {
          room.place(id === 'studio')
          path.visible = shore.bank.visible = id !== 'studio'
        },
        after: lyre.after,
        reset(state) {
          lyre.reset(state)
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
          lyre.settle()
        },
        tick(dt) {
          port.tick()
          organ.tick(dt)
          colony.tick(dt)
          room.tick(dt)
          lyre.tick(dt)
          shore.birds.tick(dt)
        },
        draw(t) {
          const glow = Math.min(1, v.celebration)
          shore.draw(t, glow)
          weather(
            v.world.lake.time,
            v.wind,
            glow,
            v.view === 'studio' || v.view === 'instruments' || v.world.still,
          )
          polar(1.073 + glow)
          organ.draw(t)
          port.draw(t)
          colony.draw(t)
          room.draw(t)
          lyre.draw(t)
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
        hit(key) {
          if (lyre.hit(key)) return
          shore.hit(key)
          organ.hit(key)
          port.hit(key)
          colony.hit(key)
          room.hit(key)
        },
        normal: (k) => (/^(stop|left|right)-/.test(k) ? zAxis : port.hand.normal(k)),
        drag(h, dx, dy) {
          return (
            lyre.drag(h) ||
            room.drag(h, dx, dy) ||
            organ.drag(h, dx, dy) ||
            (!v.world.still && port.hand.drag(h))
          )
        },
        release() {
          lyre.release()
          organ.release()
          port.hand.release()
        },
        dispose: port.dispose,
      },
    ]
  })
}
