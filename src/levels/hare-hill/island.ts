import * as T from 'three'
import { action } from '../../world/craft'
import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { music } from '../../world/isles/sound'
import type { Nights } from './rules'
import { survey } from './field'
import { turf } from './turf'
import { grass } from './grass'
import { monuments } from './stones'
import { gates } from './gates'
import { Hawthorn } from './hawthorn'
import { trees } from './trees'
import { pond } from './pond'
import { poppies } from './flowers'
import { owl } from './owl'
import { cast } from './cast'
import { traces } from './traces'
import { night } from './night'
import { heaven, lightFrom } from './heaven'
import { finish } from './finishes'
import { light, opening, orbit, tour, views } from './tour'
import asset from '../../assets/hare-hill/hill.glb?url'

export const load = prepare(asset, makeIsland, finish)
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { root, software } = v.world
    const audio = music([0, 8, 0])
    const field = survey()
    yield
    turf(root, field)
    yield
    grass(root, field, software)
    yield
    const sky = heaven(root, v.parts)
    action(sky.moon, 'moon', 'Moon')
    yield
    for (const name of ['Cliffs', 'Rubble', 'Den', 'Nests', 'Roots']) v.parts.piece(name)
    const arch = v.parts.piece('Arch')
    arch.position.set(15.4, 0, -3.2)
    arch.rotation.y = 0.5
    const stack = v.parts.piece('Stack')
    stack.position.set(-16.6, 0, 5.4)
    const stones = monuments(root, v.parts)
    yield
    const may = new Hawthorn()
    gates(root, may, software)
    yield
    trees(may, software)
    may.finish(root)
    yield
    pond(root, sky.moon.position)
    poppies(root, field)
    const fly = owl(root, v.parts, software)
    yield
    const hares = cast(root, v.parts, software)
    yield
    const lights = traces(root)
    const play = night(v, root)
    yield
    const key = new T.Vector3()
    let shown: Nights | undefined,
      late = -1
    function show(t: number) {
      const now = play.moment()
      if (now.s !== shown) lights.show((shown = now.s))
      if (now.hour !== late || now.rush) {
        late = now.hour
        lightFrom(late, key)
        v.world.setLight?.({ ...light, key: [key.x, key.y, key.z, light.key[3], light.key[4]] })
        sky.draw(late, now.rush)
        stones.draw(late)
      }
      play.open(now)
      hares.draw(now.s, now.hour, t, v.world.still)
      lights.draw(now.hour, v.world.still)
      fly(v.world.still ? 3.4 : t)
    }
    return [
      {
        opening,
        views,
        light,
        orbit,
        tour,
        audio,
        probe: [0, 14, 6],
        ownHorizon: true,
        optics: { bloom: 1, defocus: 0.35, haze: 0.5 },
      },
      {
        reset(text) {
          play.reset(text)
          late = -1
          shown = undefined
        },
        settle: play.settle,
        tick: play.tick,
        draw: show,
        hit: play.hit,
      },
    ]
  })
}
