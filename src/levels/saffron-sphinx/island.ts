import { prepare, type Library } from '../../world/isles/finishes'
import { chapter } from '../../world/isles/stage'
import { music } from '../../world/isles/sound'
import { sky } from '../../world/isles/sky'
import { volume, dome, keepOutside } from '../../world/clearance'
import { action } from '../../world/craft'
import { opening, views, light, tour, orbit } from './tour'
import { sunset } from './sunset'
import { pilgrimage } from './walk'
import asset from '../../assets/saffron-sphinx/sphinx.glb?url'

export const load = prepare(asset, makeIsland)
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { piece } = v.parts,
      { root } = v.world
    const audio = music([-7.413, 3.12, 8.692])
    yield
    sky(root, {
      seed: 613,
      shore: 14.19,
      disk: [-1.34, 0.318, -1, 0.047],
      sun: [2.973, 1.732, 0.66],
      sky: [0x372d7f, 0xad4667, 0xffc187],
      land: [0x87334d, 0xc65849],
      hills: 1.017,
      stars: 0.127,
      clouds: 0.34,
    })
    action(piece('Sphinx'), 'city', 'Guardian')
    action(piece('Mask'), 'mask', 'Sphinx')
    action(piece('Nemes'), 'roof', 'Nemes')
    action(piece('Crown'), 'roof', 'Solar crown')
    action(piece('Mantle'), 'pass', 'Royal mantle')
    yield
    const game = pilgrimage(v, audio)
    yield
    const shore = sunset(v, audio)
    yield
    const guard = keepOutside([
      dome(-0.13, 11.22, 0, 3.408),
      volume(0, 5.053, 0, 5.989, 8.037, 5.751),
      dome(0, 15.826, -0.121, 1.832),
    ])
    return [
      { opening, views, light, tour, orbit, audio, probe: [1.437, 8.634, 5.883] },
      {
        guard,
        after: game.ready,
        reset(text) {
          game.reset(text)
          shore.reset()
        },
        tick(dt) {
          game.tick(dt)
          shore.tick(dt)
        },
        settle() {
          game.settle()
          shore.settle()
        },
        dispose: shore.dispose,
        normal: shore.grip.normal,
        release: shore.grip.release,
        drag(h) {
          return !v.world.still && shore.grip.drag(h)
        },
        hit(k, p) {
          game.hit(k, p)
          shore.hit(k)
        },
        draw(t) {
          game.draw(t)
          shore.draw(t)
        },
        cue(pass) {
          if (pass(1.87) || pass(21.066)) v.gust()
          if (pass(7.36)) shore.hit('falcon')
          if (pass(25.977)) shore.hit('felucca')
          if (pass(31.637)) game.hit('fox')
        },
        finale() {
          shore.hit('falcon')
          v.gust(1.617)
          audio.play('horn')
        },
      },
    ]
  })
}
