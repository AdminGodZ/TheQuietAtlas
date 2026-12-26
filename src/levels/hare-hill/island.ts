import * as T from 'three'
import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { music } from '../../world/isles/sound'
import { beat, held, unpack } from './rules'
import { survey } from './field'
import { turf } from './turf'
import { grass } from './grass'
import { monuments } from './stones'
import { gates, hedges } from './gates'
import { Hawthorn, wide } from './hawthorn'
import { trees } from './trees'
import { pond } from './pond'
import { poppies } from './flowers'
import { owl } from './owl'
import { lit } from './signs'
import { cast } from './cast'
import { traces } from './traces'
import { heaven, lightFrom } from './heaven'
import { finish } from './finishes'
import { light, opening, orbit, tour, views } from './tour'
import asset from '../../assets/hare-hill/hill.glb?url'

export const load = prepare(asset, makeIsland, finish)
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { root } = v.world
    const audio = music([0, 8, 0])
    const field = survey()
    yield
    turf(root, field)
    yield
    grass(root, field, v.world.software)
    yield
    const sky = heaven(root, v.parts)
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
    gates(root, may, v.world.software)
    yield
    trees(may, v.world.software)
    may.finish(root)
    yield
    pond(root, sky.moon.position)
    poppies(root, field)
    const fly = owl(root, v.parts, v.world.software)
    yield
    const hares = cast(root, v.parts, v.world.software)
    yield
    const lights = traces(root)
    yield
    let state = unpack('')
    const key = new T.Vector3()
    function shine(hour: number) {
      lightFrom(hour, key)
      v.world.setLight?.({ ...light, key: [key.x, key.y, key.z, light.key[3], light.key[4]] })
      sky.draw(hour)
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
          state = unpack(text)
          const hour = beat(state)
          shine(hour)
          stones.draw(hour)
          lights.show(state)
          const open = held(state, hour)
          open.forEach((yes, i) => (lit.value[i] = +yes))
          hedges.forEach(({ sign }, i) => (wide.value[i] = +open[sign]!))
        },
        settle() {},
        tick() {},
        draw(t) {
          hares.draw(state, beat(state), t, v.world.still)
          lights.draw(beat(state), v.world.still)
          fly(v.world.still ? 3.4 : t)
        },
        hit() {},
      },
    ]
  })
}
