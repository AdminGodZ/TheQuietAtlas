import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { music } from '../../world/isles/sound'
import { sky } from '../../world/isles/sky'
import { opening, views, light, orbit, tour } from './tour'
import { hatchery } from './cave'
import { gallery } from './gallery'
import { zAxis } from '../../physics/world'
import { artisan } from './studio'
import { haul } from './haul'
import { waterline } from './air'
import { worksGlass } from './glass'
import { action } from '../../world/craft'
import { foundry } from './foundry'
import { grove, clearance } from './banks'
import { guardian } from './guardian'
import asset from '../../assets/ember-archive/ember.glb?url'
export const load = prepare(asset, makeIsland, (m) => {
  if (m.name === 'Scales') m.envMapIntensity = 1.084
})
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { root } = v.world
    const audio = music({
      bars: [
        [38, 57, 65, 64, 62],
        [34, 57, 60, 62, 65],
        [36, 67, 64, 60, 62],
        [33, 57, 61, 64, 67],
        [38, 69, 67, 65, 62],
        [41, 65, 69, 72, 0],
        [43, 74, 70, 65, 67],
        [40, 64, 62, 60, 57],
        [34, 62, 65, 69, 70],
        [36, 72, 70, 67, 64],
        [33, 61, 57, 64, 69],
        [38, 65, 62, 57, 50],
      ],
      timbre: 'bell',
      seed: 4633,
      location: [-3.145, 3.241, 6.147],
      bed: [437, 816, 171],
    })
    yield
    sky(root, {
      seed: 681,
      disk: [-1.296, 0.271, -1, 0.046],
      sun: [2.477, 0.971, 0.471],
      sky: [0x1c1837, 0x573260, 0xf78d6e],
      land: [0x211c39, 0x7d5264],
      hills: 1.196,
      stars: 0.177,
      clouds: 0.836,
    })
    yield
    const works = foundry(v, audio)
    yield
    const dragon = guardian(v, audio)
    yield
    const trams = haul(v, audio, works)
    yield
    const low = hatchery(v, audio)
    yield
    const vault = gallery(v, audio)
    yield
    const atelier = artisan(v, audio)
    yield
    const steam = waterline(v)
    yield
    const heat = worksGlass(v, dragon)
    const stone = action(v.parts.piece('Mountain'), 'ledge', 'Cliff path')
    action(v.parts.piece('Revetment'), 'archive', 'Vault')
    yield
    const banks = grove(v, audio, stone)
    return [
      {
        opening,
        views,
        light,
        orbit,
        tour,
        audio,
        probe: [0.627, 5.233, 4.239],
        indoor: ['workshop'],
      },
      {
        guard: clearance(),
        place(id) {
          atelier.place(id)
          banks.bank.visible = id !== 'workshop'
        },
        cue(pass) {
          if (pass(1.431) || pass(23.471)) v.gust()
          if (pass(4.159)) works.spin()
          if (pass(6.027)) works.breeze()
          if (pass(11.677) || pass(18.936)) dragon.hit('dragon')
          if (pass(21.006)) low.hit('geode')
          if (pass(24.454)) low.hello()
          if (pass(27.841)) trams.hit('cart')
          if (pass(32.44)) works.ring()
        },
        finale() {
          works.ring()
          works.spin()
          v.gust(1.763)
          low.hello()
          dragon.throat.p.target = 0.41
        },

        after: vault.after,
        reset(text) {
          vault.reset(text)
          atelier.reset()
          works.reset()
          trams.reset()
          dragon.reset()
          steam.reset()
          low.reset()
        },
        settle() {
          dragon.settle()
          low.settle()
          vault.settle()
          atelier.settle()
        },
        tick(dt) {
          trams.lift.tick()
          works.tick(dt)
          dragon.tick(dt)
          steam.tick()
          low.tick(dt)
          vault.tick(dt)
          atelier.tick(dt)
        },
        draw(t) {
          works.draw(t)
          trams.draw()
          dragon.draw(t)
          heat(t)
          steam.draw(t)
          low.draw(t)
          vault.draw()
          atelier.draw(t)
          banks.draw(t)
        },
        hit(key) {
          if (vault.hit(key)) return
          banks.hit(key)
          atelier.hit(key)
          works.hit(key)
          trams.hit(key)
          dragon.hit(key)
          low.hit(key)
        },
        normal: (k) => (/^(image|spin|switch)-/.test(k) ? zAxis : works.hand.normal(k)),
        drag(h, dx, dy) {
          return (
            vault.drag(h) ||
            atelier.drag(h, dx, dy) ||
            low.drag(h, dx) ||
            (!v.world.still && works.hand.drag(h))
          )
        },
        release() {
          vault.release()
          works.hand.release()
        },
        dispose: works.dispose,
      },
    ]
  })
}
