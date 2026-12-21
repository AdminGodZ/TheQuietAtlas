import * as T from 'three'
import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { music } from '../../world/isles/sound'
import { sky } from '../../world/isles/sky'
import { keepOutside, dome, volume } from '../../world/clearance'
import { action } from '../../world/craft'
import { opening, views, light, orbit, tour } from './tour'
import { habitat } from './habitat'
import { dewdrops } from './drops'
import asset from '../../assets/rain-bell/rain.glb?url'

export const load = prepare(asset, makeIsland, (m) => {
  if (['Cuticle', 'Cattleya'].includes(m.name)) m.side = T.DoubleSide
  if (m.name === 'Cattleya') {
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float silk=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.861);
        outgoingLight+=diffuseColor.rgb*vec3(.953,.644,.642)*(.28+.374*silk);
        #include <opaque_fragment>
      `,
      )
    }
    m.customProgramCacheKey = () => 'petals'
  }
})
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { world } = v,
      { root } = world,
      { piece } = v.parts
    const audio = music({
      bars: [
        [41, 72, 76, 79, 0, 74],
        [48, 69, 72, 79, 81, 0],
        [38, 77, 74, 72, 69, 0],
        [43, 67, 74, 72, 0, 69],
        [41, 69, 72, 76, 0, 74],
        [40, 76, 72, 71, 67, 0],
        [45, 69, 72, 76, 79, 0],
        [43, 74, 76, 72, 71, 0],
        [41, 69, 76, 77, 0, 81],
        [45, 79, 76, 72, 0, 69],
        [38, 74, 72, 69, 65, 0],
        [43, 67, 71, 74, 79, 0],
      ],
      timbre: 'bell',
      location: [1.791, 1.261, 4.871],
      bed: [1249, 2731, 717],
      seed: 911,
    })
    yield
    sky(root, {
      seed: 611,
      shore: 15.37,
      rainbow: true,
      disk: [-0.794, 0.341, -1, 0.039],
      sun: [2.763, 2.259, 1.171],
      sky: [0x063456, 0x14878b, 0xf3ab55],
      land: [0x165057, 0x328877],
      hills: 1.692,
      stars: 0.083,
      clouds: 0.793,
    })
    action(piece('RainBell'), 'canopy', 'Orchid crown')
    yield
    const flight = dewdrops(v, audio)
    yield
    const scene = habitat(v, audio)
    yield
    const guard = keepOutside([
      dome(-1.987, 6.311, -1.76, 2.093),
      dome(-3.109, 8.461, -2.318, 1.447),
      volume(1.797, 2.321, 2.414, 4.29, 4.756, 2.211),
      volume(-1.619, 15.277, -0.721, 4.686, 4.553, 2.531),
      volume(-0.31, 1.11, -0.142, 9.037, 1.891, 5.219),
      dome(1.781, 5.771, 2.36, 1.274),
    ])
    let drag = false
    return [
      { opening, views, light, orbit, tour, audio, probe: [0, 6.647, 0.464] },
      {
        guard,
        after: flight.ready,
        hit(k) {
          scene.hit(k)
          flight.hit(k)
        },
        drag(h, dx, dy) {
          if (!h.key.startsWith('pad-') && h.key !== 'bud') return false
          if (!drag) {
            flight.hit(h.key, (Math.abs(dx) > Math.abs(dy) ? dx : dy) < 0 ? -1 : 1)
            drag = true
          }
          return true
        },
        release() {
          drag = false
        },
        reset(text) {
          drag = false
          flight.reset(text)
          scene.reset()
        },
        tick(dt) {
          flight.tick(dt)
          scene.tick(dt)
        },
        settle: flight.settle,
        draw(t) {
          scene.draw(t)
          flight.draw(t)
        },
        cue(pass) {
          if (pass(1.471) || pass(21.134)) v.gust()
          if (pass(7.371)) scene.hit('wings')
          if (pass(19.77)) scene.hit('frog')
          if (pass(23.52)) scene.hit('light')
          if (pass(27.113)) scene.hit('shower')
          if (pass(31.341)) scene.ring()
        },
        finale() {
          scene.ring()
          scene.hit('frog')
          scene.hit('wings')
          v.gust(1.761)
        },
      },
    ]
  })
}
