import * as T from 'three'
import { chapter } from '../../world/isles/stage'
import { music } from '../../world/isles/sound'
import type { Library } from '../../world/isles/finishes'
import { action } from '../../world/craft'
import { keep, loadModels } from '../../world/models'
import { ready } from '../../physics/world'
import { opening, views, orbit, tour } from './tour'
import { light, shell } from './air'
import { bending, bent, finish, sunSpace } from './surfaces'
import { homes, village, ways } from './unseen'
import { fogbank } from './fogbank'
import { falling } from './falling'
import { standing } from './standing'
import { wings } from './wings'
import { canal, pour, pouring } from './canal'
import { settled } from './snow'
import { returning } from './homes'
import { stroll } from './stroll'
import { clockwork } from './clockwork'
import { lamplighter } from './badger'
import { neighbours } from './neighbours'
import { habits } from './habits'
import { smoke } from './smoke'
import { feast, lasting } from './feast'
import { fires, lanterns } from './lanterns'
import { bits } from './bits'
import { places } from './places'
import asset from '../../assets/unseen-village/village.glb?url'

export const load = keep(async () => {
  const [library] = await Promise.all([loadModels(asset, finish), ready()])
  return makeIsland(library)
})

// What jumps out of a lamp when it catches.
const sparks = {
  count: 34,
  up: 1.5,
  out: 1.3,
  size: 0.035,
  life: 0.9,
  heavy: 5,
  drag: 2,
  colours: [0xffd27a, 0xff9a3c],
  shine: 1,
}
const wet = ['Raspberry', 'Cobalt', 'Marigold', 'Pistachio', 'Gatehouse', 'Coral', 'Mint', 'Sky', 'Tower']
const snowy = [...homes, 'Way3-4', 'Way3-5', 'Way4-7', 'Way8-9', 'Canal', 'Pier', 'WeatherHouse']
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { root } = v.world
    const { piece } = v.parts
    const audio = music([0, 3, 0])
    shell(root, bending, { bent, sunSpace })
    const rocks = piece('Rocks')
    const built = ['Traces', 'Canal', 'Ford', 'Thresholds', 'Pier'].map((name) => piece(name))
    // On a small screen, the four people are easier to reach from close by.
    // Touching their house anywhere else goes there, and the great lamp
    // leads to its lighthouse.
    built.push(action(piece('WeatherHouse'), 'house', 'Weather house'))
    const ground = standing(root, [...built, rocks])
    const tufts = piece('Thrift')
    yield
    const unseen = village(root, v.parts)
    unseen.shelter(ground.all)
    yield
    const fog = fogbank(piece('Hulls', new T.Group()))
    const loose = (names: string[]) => names.map((name) => piece(name, new T.Group()))
    const drift = settled(root, loose(snowy.map((n) => n + 'Snow')))
    yield
    const gullies = [...wet, ...ways.map((w) => w.name)].filter((id) => !/^Way(3|4|8)/.test(id))
    const gutters = pour(root, loose(gullies.map((id) => id + 'Stream')), pouring)
    const shower = falling(root)
    const canals = canal(root, v.parts)
    yield
    const homely = returning(v, unseen.all)
    const washing = piece('Laundry')
    lanterns(root, v.parts, places.lampAt)
    action(piece('GreatLamp'), 'tower', 'Great lamp')
    const { cat, gull } = neighbours(v, unseen.houses)
    unseen.hang([washing, cat, gull])
    const hedgehog = piece('Hedgehog')
    yield
    const lodgers = clockwork(v)
    const flying = bits(root)
    const badger = lamplighter(v, flying)
    wings(root, {
      fine: [...built, tufts, homely.fine, cat, gull, hedgehog, lodgers.house, ...badger.fine],
      plain: [ground.twin, homely.twin, badger.twin],
      dark: [ground.body, homely.body, badger.shade],
    })
    yield
    const burning = fires(root, places.lampAt)
    smoke(root)
    const party = feast(v, audio, flying)
    const small = habits(v, audio, flying, { cat, gull, hedgehog, washing })
    yield
    const game = stroll(v, audio, {
      light: homely.set,
      ferry: canals.ferry,
      badger,
      lodgers: lodgers.move,
      fires: burning,
      dawn: party.dawn,
      joy: () => party.now,
      kindled: (lamp) => flying.burst(burning.wick(lamp, new T.Vector3()), sparks),
    })
    return [
      {
        opening,
        views,
        light,
        orbit,
        tour,
        audio,
        probe: [0, 5, 6],
        ownHorizon: true,
        clearAir: true,
        duration: lasting,
        optics: { bloom: 0.75, defocus: 0.22, haze: 0.2, vignette: 0.32, veil: fog },
      },
      {
        reset: game.reset,
        tick: game.tick,
        settle: game.settle,
        notice: game.notice,
        after: game.ready,
        hit(key) {
          if (!small.hit(key)) game.hit(key)
        },
        draw(t, dt) {
          party.draw()
          small.draw(t, dt)
          game.draw(t, dt)
          flying.tick()
          drift()
          gutters()
          shower()
          canals.draw(t, v.world.still)
        },
        dispose() {
          unseen.dispose()
          fog.dispose()
        },
      },
    ]
  })
}
