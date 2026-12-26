import * as T from 'three'
import { chapter } from '../../world/isles/stage'
import { music } from '../../world/isles/sound'
import type { Library } from '../../world/isles/finishes'
import { keep, loadModels } from '../../world/models'
import { ready } from '../../physics/world'
import { opening, views, orbit, tour } from './tour'
import { light, shell } from './air'
import { bending, bent, finish, sunSpace } from './surfaces'
import { homes, village, ways } from './unseen'
import { fogbank } from './fogbank'
import { falling } from './falling'
import { canal, pour } from './canal'
import { settled } from './snow'
import { returning } from './homes'
import { stroll } from './stroll'
import { clockwork } from './clockwork'
import { lamplighter } from './badger'
import { neighbours } from './neighbours'
import { flames } from './flames'
import { lanterns } from './lanterns'
import { places } from './places'
import asset from '../../assets/unseen-village/village.glb?url'

export const load = keep(async () => {
  const [library] = await Promise.all([loadModels(asset, finish), ready()])
  return makeIsland(library)
})

const wet = ['Raspberry', 'Cobalt', 'Marigold', 'Pistachio', 'Gatehouse', 'Coral', 'Mint', 'Sky', 'Tower']
const snowy = [...homes, 'Way3-4', 'Way3-5', 'Way4-7', 'Way8-9', 'Canal', 'Pier', 'WeatherHouse']
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { root } = v.world
    const { piece } = v.parts
    const audio = music([0, 3, 0])
    shell(root, bending, { bent, sunSpace })
    const solid = ['Rocks', 'Canal', 'Ford', 'Thresholds', 'Pier', 'WeatherHouse'].map((name) => piece(name))
    piece('Thrift')
    yield
    const unseen = village(root, v.parts)
    unseen.shelter(solid)
    yield
    const fog = fogbank(piece('Hulls', new T.Group()), piece('Passages', new T.Group()))
    const drift = settled(
      root,
      snowy.map((n) => n + 'Snow'),
      piece,
    )
    yield
    for (const id of [...wet, ...ways.map((w) => w.name)]) {
      if (/^Way(3|4|8)/.test(id)) continue
      pour(piece(id + 'Stream'))
    }
    const shower = falling(root)
    const canals = canal(root, v.parts)
    yield
    const homely = returning(v, unseen.houses, unseen.paths, unseen.refresh)
    lanterns(root, v.parts, places.lampAt)
    piece('GreatLamp')
    neighbours(v, unseen.houses)
    piece('Hedgehog')
    yield
    const lodgers = clockwork(v)
    const badger = lamplighter(v)
    const fires = flames(root, places.lampAt.length + 2)
    yield
    const game = stroll(v, audio, { light: homely.set, raft: canals.raft, badger, lodgers, fires })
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
        optics: { bloom: 0.75, defocus: 0.22, haze: 0.2, vignette: 0.32, veil: fog },
      },
      {
        reset: game.reset,
        tick: game.tick,
        settle: game.settle,
        after: game.ready,
        hit: game.hit,
        draw(t) {
          game.draw(t)
          drift()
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
