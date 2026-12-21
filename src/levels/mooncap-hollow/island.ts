import { prepare, type Library } from '../../world/isles/finishes'
import { forest } from './woodland'
import { wharf } from './wharf'
import { inhabitants } from './inhabitants'
import { hinge } from '../../world/isles/motion'
import { tint } from '../../world/isles/shapes'
import { nursery } from './nursery'
import { chapter } from '../../world/isles/stage'
import { sky } from '../../world/isles/sky'
import { music } from '../../world/isles/sound'
import { lamp } from '../../world/isles/shapes'
import { action } from '../../world/craft'
import { hearths } from '../../world/materials'
import { opening, views, light, orbit, tour } from './tour'
import asset from '../../assets/mooncap-hollow/mooncap.glb?url'

export const load = prepare(asset, makeIsland, (m) => {
  if (m.name === 'Sea') m.emissiveIntensity = 0.534
  if (m.name === 'Gill') m.emissiveIntensity = 0.773
})
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { parts, world } = v
    const { root } = world
    const audio = music({
      bars: [
        [47, 66, 71, 73, 74],
        [43, 71, 69, 66, 0],
        [50, 62, 66, 71, 69],
        [45, 64, 61, 0, 0],
        [43, 59, 62, 69, 71],
        [40, 76, 74, 71, 0],
        [42, 73, 71, 69, 66],
        [47, 62, 59, 0, 0],
        [43, 67, 69, 71, 74],
        [50, 78, 76, 74, 0],
        [45, 73, 69, 64, 66],
        [47, 71, 66, 59, 0],
      ],
      timbre: 'celesta',
      location: [-5.611, 2.571, 3.172],
      bed: [811, 1497, 217],
      seed: 8141,
    })
    yield
    sky(root, {
      seed: 2134,
      disk: [-1.106, 0.232, -1, 0.037],
      sun: [0.733, 1.562, 2.011],
      sky: [0x121536, 0x222562, 0x51579c],
      land: [0x092031, 0x343669],
      hills: 1.234,
      stars: 0.091,
      clouds: 0.55,
    })
    const { piece } = parts
    action(piece('Cap'), 'spores', 'Scarlet canopy')
    action(piece('Stalk'), 'village', 'Village')
    action(piece('Stairs'), 'perch', 'High walk')
    action(piece('Porch'), 'shop', 'Apothecary')
    action(piece('Hamlet'), 'hollow', 'Tangerine caps')
    action(piece('Landing'), 'village', 'Bridge')
    piece('Island')
    const grove = action(piece('Grove'), 'leaf', 'Glowcaps')
    const fungi = [...tint(grove, 'Shroom'), ...tint(grove, 'Morel')]
    action(piece('Willow'), 'tree', 'Willow')
    action(piece('Brook'), 'brook', 'Lily fountain')
    action(piece('Can'), 'can', 'Watering can')
    yield
    const garden = forest(root)
    yield
    const dock = wharf(v, audio)
    yield
    const mice = inhabitants(parts)
    yield
    const tracery = nursery(v, audio)
    const { piece: take } = parts
    const awning = action(take('Awning'), 'shop', 'Pharmacy sign')
    const facade = action(take('Shutter'), 'door', 'Apothecary door')
    const door = action(take('RoundDoor'), 'door', 'Apothecary door')
    action(take('Counter'), 'shop', 'Counter')
    action(take('Pharmacy'), 'shop', 'Pharmacy')
    const bottles = action(take('Bottles'), 'bottle', 'Bottle shelf')
    action(take('Book'), 'book', 'Leaf press')
    const page = action(take('LeafPage'), 'book', 'Leaf press')
    const drawer = action(take('Drawer'), 'drawer', 'Drawer')
    const globe = action(take('Globe'), 'globe', 'Glass cloche')
    const rack = hinge(0, 0.349)
    const base = drawer.position.z
    const leaf = hinge(0, Math.PI, 0, 11, 57)
    const spin = hinge(0, 0.126)
    const lamps = tint(facade, 'Light')
    const flasks = [...tint(bottles, 'Sea'), ...tint(bottles, 'Night')]
    let lit = true,
      dim = false
    lamp(root, [-1.267, 4.917, 0.611], 0xffaa55, 4.914, 4.619)
    lamp(root, [-1.287, 8.28, 1.451], 0xff9f43, 9.248, 6.43)
    lamp(root, [0.823, 4.681, 3.284], 0xff9136, 4.832, 5.271)
    lamp(root, [-6.116, 2.682, 5.494], 0x48e7eb, 5.177, 4.796)
    return [
      { opening, views, light, orbit, tour, audio, probe: [0.41, 4.62, 3.445], indoor: ['shop'] },
      {
        guard: garden.guard,
        place(id) {
          door.visible = awning.visible = facade.visible = id !== 'shop'
        },
        reset(state) {
          dock.reset()
          mice.reset()
          tracery.reset(state)
          rack.reset()
          leaf.reset()
          spin.reset()
          lit = true
          dim = false
        },
        settle() {
          tracery.settle()
          rack.settle()
          leaf.settle()
          spin.settle()
        },
        tick(dt) {
          dock.tick()
          mice.tick(dt)
          tracery.tick(dt)
          rack.tick(dt)
          leaf.tick(dt)
          spin.tick(dt)
        },
        after: tracery.after,
        release() {
          tracery.release()
          dock.grab.release()
        },
        normal: dock.grab.normal,
        drag(hit, dx, dy) {
          if (hit.key === 'drawer') {
            rack.shift(0.008 * dy)
            return true
          }
          if (hit.key === 'book') {
            leaf.shift(-0.025 * dx)
            return true
          }
          return tracery.drag(hit, dx, dy) || (!world.still && dock.grab.drag(hit))
        },
        hit(key) {
          if (tracery.hit(key)) return
          dock.hit(key)
          if (['door', 'drawer', 'book', 'globe', 'bottle'].includes(key)) v.move('shop')
          if (key === 'drawer') {
            rack.toggle()
            audio.play('wood')
          }
          if (key === 'globe') {
            spin.toggle()
            audio.play('glass')
          }
          if (key === 'book') {
            leaf.toggle()
            audio.play('cloth')
          }
          if (key === 'bottle') {
            dim = !dim
            audio.play('glass', dim ? 659 : 880)
          }
          if (key === 'lamp') {
            lit = !lit
            audio.play('tap')
          }
          if (key === 'mouse') {
            v.move('hollow')
            mice.wake(world.still)
            audio.play('voice', 1038)
          }
          if (key === 'moth') {
            v.gust()
            audio.play('flap')
          }
          if (key === 'spores' || key === 'roots') {
            v.gust()
            v.move('perch')
            audio.play('spark')
          }
          if (key === 'tree' || key === 'leaf') {
            v.gust()
            audio.play('leaf')
          }
          if (key === 'can') {
            v.move('brook')
            audio.play('water')
          }
        },
        dispose: dock.dispose,
        cue(passed) {
          if (passed(4.17) || passed(29.61)) v.gust(0.873)
          if (passed(24.12)) {
            mice.wake(false)
            audio.play('voice', 918)
          }
          if (passed(22.46)) dock.hit('bell')
          if (passed(28.002)) dock.hit('basket')
        },
        finale() {
          mice.wake(world.still)
        },
        draw(t) {
          tracery.draw(t)
          garden.draw(t, v.wind, v.celebration)
          mice.draw(t, v.wind)
          dock.draw(t)
          drawer.position.z = base + rack.value
          page.rotation.z = leaf.value
          globe.position.y = 3.763 + spin.value
          for (const [i, m] of fungi.entries())
            m.emissiveIntensity =
              1.214 +
              0.137 * Math.sin(1.681 * t + i) +
              Math.min(1, v.celebration) * (0.857 + 0.411 * Math.sin(4.41 * t + i))
          for (const m of lamps) m.emissiveIntensity = lit ? 1.916 : 0.06
          for (const m of flasks) m.emissiveIntensity = dim ? 0.046 : 1.336
          hearths.value[0]!.set(-1.134, 8.14, 1.643, 0.71)
        },
      },
    ]
  })
}
