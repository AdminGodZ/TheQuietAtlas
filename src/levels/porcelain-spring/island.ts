import { lilies, visitors } from './lakeGarden'
import { bathSound } from './sound'
import { cameraClearance } from './camera'
import { textiles } from './textiles'
import { air } from './air'
import { orchard } from './orchard'
import { garden } from './garden'
import { ready, yAxis, zAxis } from '../../physics/world'
import { Apparatus } from './mechanism'
import { workshop } from './workshop'
import { valley } from './valley'
import { springs } from './water'
import { WaveField } from '../../physics/waves'
import { bathers } from './bathers'
import { house } from './house'
import { fixedClock } from '../../world/motion'
import { fetchModels } from './finishes'
import { action } from '../../world/craft'
import { indexPicking } from '../../world/picking'
import { focusGuide } from '../../world/focus'
import { opening, views, tour, orbit } from './tour'
import type { Builder } from '../../game/types'

let preparation: Promise<Builder> | undefined
export function load() {
  return (preparation ??= Promise.all([fetchModels(), ready()])
    .then(([model]) => makeIsland(model))
    .catch((e) => {
      preparation = undefined
      throw e
    }))
}
export function makeIsland(create: Awaited<ReturnType<typeof fetchModels>>): Builder {
  return function* (world) {
    const { root } = world
    valley(root)
    const parts = create(root)
    action(parts.piece('Kettle'), 'veranda', 'Tea house')
    action(parts.piece('Handle'), 'roof', 'Gallery')
    action(parts.piece('Spout'), 'pour', 'Painted spout')
    parts.piece('Mended')
    parts.piece('Foundations')
    parts.piece('Shore')
    action(parts.piece('Stonework'), 'cascade', 'Limestone terraces')
    action(parts.piece('Boardwalk'), 'veranda', 'Steps')
    action(parts.piece('Bridge'), 'grove', 'Cedar bridge')
    action(parts.piece('Torii'), 'veranda', 'Shrine gate')
    const audio = bathSound()
    const machine = new Apparatus(world.checkpoint, audio.play)
    yield
    const shop = workshop(parts, root, machine)
    yield
    const flora = orchard(root)
    yield
    const pads = lilies(root, world.lake)
    yield
    const insects = visitors(root)
    const ponds = Array.from({ length: 4 }, () => new WaveField())
    yield
    const grove = garden(parts, root, ponds, () => audio.play('bamboo'))
    yield
    const water = springs(root, ponds)
    yield
    const guests = bathers(parts)
    yield
    const silk = textiles(parts, root)
    yield
    const inn = house(parts, root)
    const ticks = fixedClock((dt) => {
      silk.step(dt)
      grove.advance(dt)
      machine.tick()
      guests.step(dt)
      inn.step(dt)
      world.lake.time += dt
      for (const pond of ponds) pond.time += dt
    })
    yield
    const mist = air(root)
    let gust = 0,
      filmed = -1,
      fanfare = false,
      resuming = false
    yield
    const guide = focusGuide(root, views)
    indexPicking(root)
    let location = ''
    let prior = ''
    const cutaway = {
      weight: 0,
      previous: () => inn.place(prior),
      current: () => inn.place(location),
    }
    function place(id: string) {
      prior = location
      location = id
      inn.place(id)
      cutaway.weight = (prior === 'rooms') !== (location === 'rooms') && !world.still ? 1 : 0
    }
    function visit(id: string, toggle = true) {
      place(toggle && location === id ? '' : id)
      world.inspect(views[location])
      world.invalidate(true)
    }
    function approach(id: string) {
      if (location !== id) visit(id, false)
    }
    return {
      light: 'morning',
      framing: opening,
      probe: [0.11, 4.27, 4.516],
      ownWeather: true,
      maxDelta: 0.25,
      cutaway,
      orbit,
      constrainCamera: cameraClearance(),
      ambience: audio.ambience,
      backgroundLevel: 0.29,
      waterSound() {
        audio.play('splash')
      },
      tour(t) {
        if (t < filmed) filmed = -1
        const cue = (time: number) => filmed < time && t >= time
        if (cue(3.392) || cue(26.176)) gust = 0.873
        if (cue(16.262)) {
          guests.notice(false)
          audio.play('paw')
        }
        if (cue(22.044)) {
          inn.hit('bell', false)
          audio.play('porch')
        }
        if (cue(30.619)) {
          silk.sound()
          audio.play('windbells')
        }
        filmed = t
        return tour(t)
      },
      focus: guide.focus,
      overview() {
        place('')
      },
      open(state) {
        gust = 0
        filmed = -1
        fanfare = false
        machine.open(state)
        resuming = machine.latched
        place('')
        guests.reset()
        silk.reset()
        grove.reset()
        inn.reset()
        ticks.reset()
        cutaway.weight = 0
        guide.focus('', false)
      },
      hit(key, point) {
        if (key.startsWith('pool-') || key === 'pour') audio.play('splash')
        if (key.startsWith('fruit-') || key === 'yuzu' || key === 'bucket') audio.play('yuzu')
        if (key === 'petal') {
          world.ripple(point.x, point.z)
          audio.play('splash')
        }
        if (key === 'dragonfly') {
          gust = 1.181
          audio.play('gust')
        }
        if (key === 'capybara') audio.play('paw')
        if (key === 'rocker') audio.play('bamboo')
        if (key === 'flute' || key === 'lid') audio.play('windbells')
        if (key === 'bell') audio.play('porch')
        if (key === 'tree' || key === 'blossoms') audio.play('gust')
        if (key === 'pot' || key === 'lamp') audio.play('ceramic')
        if (key === 'drawer' || key === 'shoji' || key === 'fan') audio.play('slip')
        if (key.startsWith('pool-')) ponds[Number(key.slice(5))]!.strike(point.x, point.z, 2.793)
        if (key.startsWith('tube-') || key.startsWith('valve-') || key === 'reset') {
          approach('works')
          if (key.startsWith('valve-')) machine.push(Number(key.slice(6)))
          if (key === 'reset') machine.rewind()
        }
        if (grove.hit(key, world.still) && (key === 'bucket' || key === 'rocker')) approach('grove')
        if (['tree', 'blossoms', 'lid'].includes(key)) gust = 1.161
        if (key === 'lid' || key === 'flute') {
          silk.sound()
          approach('roof')
        }
        inn.hit(key, world.still)
        if (key === 'capybara' || key === 'yuzu') {
          guests.notice(world.still)
          approach('springs')
        }
        if (['pot', 'drawer', 'fan'].includes(key)) approach('rooms')
        if (Object.hasOwn(views, key)) visit(key)
        if (key === 'pour') approach('cascade')
        world.invalidate(true)
      },
      dragNormal(k) {
        return k === 'rocker' ? zAxis : yAxis
      },
      release() {
        grove.release()
      },
      drag(h, dx, dy) {
        return grove.drag(h, world.still) || inn.drag(h.key, h.point.x, dx, dy, world.still)
      },
      animate(t, dt) {
        if (resuming) {
          resuming = false
          visit('works', false)
        }
        cutaway.weight = Math.max(0, cutaway.weight - dt * 2.17)
        if (!world.still) ticks.step(dt)
        else machine.settle()
        if (machine.impact > 0.456 && !fanfare) {
          fanfare = true
          if (!world.still) {
            gust = 1.352
            visit('', false)
            guests.notice(false)
            silk.sound()
          }
        }
        gust *= Math.exp(-dt * 0.715)
        pads()
        insects(t, gust)
        silk.draw(t, gust)
        flora.draw(gust)
        mist.draw(t, gust, Math.min(1, machine.impact), inn.dim)
        grove.draw(t)
        shop.draw()
        inn.draw(t, world.still)
        guests.draw(t, world.still)
        water(t)
        audio.mix(world.camera, world.target, gust, location === 'rooms')
        guide.draw(world.camera)
        if (!world.still && Math.floor(12 * (t - dt)) !== Math.floor(t * 12)) world.invalidate(true)
      },
      dispose() {
        grove.dispose()
        machine.dispose()
        parts.release()
      },
    }
  }
}
