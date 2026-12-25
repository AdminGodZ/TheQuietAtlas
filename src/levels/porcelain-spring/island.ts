import { chapter } from '../../world/isles/stage'
import type { Library } from '../../world/isles/finishes'
import { lilies, visitors } from './lakeGarden'
import { bathSound } from './sound'
import { cameraClearance } from './camera'
import { textiles } from './textiles'
import { air } from './air'
import { orchard } from './orchard'
import { garden } from './garden'
import { ready, zAxis } from '../../physics/world'
import { valley } from './valley'
import { springs } from './water'
import { WaveField } from '../../physics/waves'
import { bathers } from './bathers'
import { house } from './house'
import { fetchModels } from './finishes'
import { loadEasel, type Easel } from './painting'
import { mural } from './mural'
import { action } from '../../world/craft'
import { keep } from '../../world/models'
import { opening, views, tour, orbit } from './tour'

export const load = keep(async () => {
  const [easel] = await Promise.all([loadEasel(), ready()])
  return makeIsland(await fetchModels(easel), easel)
})
// Rooms, screens and gardens each belong to a view. Touching one goes there.
const nearby: Record<string, string> = {
  pour: 'cascade',
  bucket: 'grove',
  rocker: 'grove',
  lid: 'roof',
  flute: 'roof',
  capybara: 'springs',
  yuzu: 'springs',
  pot: 'rooms',
  drawer: 'rooms',
  fan: 'rooms',
}

export function makeIsland(create: Library, easel?: Easel) {
  return chapter(create, function* (v) {
    const { root } = v.world
    valley(root)
    const { piece } = v.parts
    const still = [
      action(piece('Kettle'), 'veranda', 'Tea house'),
      action(piece('Handle'), 'roof', 'Gallery'),
      action(piece('Spout'), 'pour', 'Painted spout'),
      piece('Mended'),
      piece('Foundations'),
      piece('Shore'),
      action(piece('Stonework'), 'cascade', 'Limestone terraces'),
      action(piece('Boardwalk'), 'veranda', 'Steps'),
      action(piece('Bridge'), 'grove', 'Cedar bridge'),
      action(piece('Torii'), 'veranda', 'Shrine gate'),
    ]
    const audio = bathSound()
    yield
    const flora = orchard(root)
    yield
    const pads = lilies(root, v.world.lake)
    yield
    const insects = visitors(root)
    const ponds = Array.from({ length: 4 }, () => new WaveField())
    yield
    const grove = garden(v.parts, root, ponds, () => audio.play('bamboo'))
    yield
    const water = springs(root, ponds)
    yield
    const guests = bathers(v.parts)
    yield
    const silk = textiles(v.parts, root)
    yield
    const inn = house(v.parts, root)
    yield
    const picture = mural(v, easel, [...still, ...inn.walls, ...silk.posts], audio)
    yield
    const mist = air(root)
    const guard = cameraClearance()
    return [
      {
        opening,
        views,
        light: 'morning',
        orbit,
        tour,
        audio,
        optics: picture.optics,
        probe: [0.11, 4.27, 4.516],
        indoor: ['rooms'],
        reveal: 0.6,
        duration: 7.6,
      },
      {
        guard,
        after: picture.ready,
        place(id) {
          inn.place(id)
          picture.place(id)
        },
        reset(state) {
          guests.reset()
          silk.reset()
          grove.reset()
          inn.reset()
          picture.reset(state)
        },
        settle: picture.settle,
        tick(dt) {
          silk.step(dt)
          grove.advance(dt)
          guests.step(dt)
          inn.step(dt)
          picture.tick(dt)
          for (const pond of ponds) pond.time += dt
        },
        draw(t, dt) {
          const { still } = v.world
          pads()
          insects(t, v.wind)
          silk.draw(t, v.wind)
          flora.draw(v.wind)
          mist.draw(t, v.wind, Math.min(1, v.celebration), inn.dim)
          grove.draw(t)
          inn.draw(t, still)
          guests.draw(t, still)
          picture.draw(dt)
          water(t)
        },
        cue(pass) {
          if (pass(3.392) || pass(26.176)) v.gust(0.873)
          if (pass(16.262)) {
            guests.notice(false)
            audio.play('paw')
          }
          if (pass(22.044)) {
            inn.hit('bell', false)
            audio.play('porch')
          }
          if (pass(30.619)) {
            silk.sound()
            audio.play('windbells')
          }
        },
        finale() {
          guests.notice(v.world.still)
          silk.sound()
        },
        hit(key, point) {
          const { still } = v.world
          if (picture.hit(key)) return
          if (key.startsWith('pool-') || key === 'pour') audio.play('splash')
          if (key.startsWith('fruit-') || key === 'yuzu' || key === 'bucket') audio.play('yuzu')
          if (key === 'petal') {
            v.world.ripple(point.x, point.z)
            audio.play('splash')
          }
          if (key === 'dragonfly') {
            v.gust(1.181)
            audio.play('gust')
          }
          if (key === 'rocker') audio.play('bamboo')
          if (key === 'flute' || key === 'lid') {
            silk.sound()
            audio.play('windbells')
          }
          if (key === 'bell') audio.play('porch')
          if (key === 'tree' || key === 'blossoms') audio.play('gust')
          if (key === 'pot' || key === 'lamp') audio.play('ceramic')
          if (key === 'drawer' || key === 'shoji' || key === 'fan') audio.play('slip')
          if (key.startsWith('pool-')) ponds[Number(key.slice(5))]!.strike(point.x, point.z, 2.793)
          if (['tree', 'blossoms', 'lid'].includes(key)) v.gust(1.161)
          if (key === 'capybara' || key === 'yuzu') guests.notice(still)
          if (key === 'capybara') audio.play('paw')
          grove.hit(key, still)
          inn.hit(key, still)
          if (nearby[key]) v.move(nearby[key])
        },
        normal: (key) => (key === 'rocker' ? zAxis : picture.normal(key)),
        drag(h, dx, dy) {
          const { still } = v.world
          return (
            picture.drag(h, dx) || grove.drag(h, still) || inn.drag(h.key, h.point.x, dx, dy, still)
          )
        },
        release() {
          grove.release()
          picture.release()
        },
        dispose() {
          grove.dispose()
          easel?.release()
        },
      },
    ]
  })
}
