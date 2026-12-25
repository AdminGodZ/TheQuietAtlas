import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { music } from '../../world/isles/sound'
import { sky } from '../../world/isles/sky'
import { opening, views, light, orbit, tour } from './tour'
import { action } from '../../world/craft'
import { village, cameraGuard } from './flowers'
import { street } from './streets'
import { tailor } from './tailor'
import { drive } from './work'
import site from './layout.json' with { type: 'json' }
import asset from '../../assets/sunloom/sunloom.glb?url'

export const load = prepare(asset, makeIsland)
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { world } = v
    const { root } = world
    const audio = music([-6.377, 1.481, 4.413])
    yield
    sky(root, {
      seed: 171,
      disk: [-0.886, 0.196, -1, 0.041],
      sun: [2.297, 1.993, 0.921],
      sky: [0x3295c4, 0x50bce0, 0xffebbd],
      land: [0x33788b, 0x9bd3df],
      hills: 0.87,
      stars: 0,
      clouds: 0.743,
    })
    const { piece } = v.parts
    piece('Cliff')
    action(piece('Arcade'), 'quay', 'Quay')
    for (let i = 0; i < 6; i++)
      action(piece('Casa' + i), i === 5 ? 'studio' : i === 1 ? 'fountain' : 'roof', 'Seaside house')
    for (const i of [1, 2, 4]) action(piece('Tiles' + i), 'roof', 'Tiled roofs')
    const entry = action(piece('StudioFront'), 'studio', 'Tailor’s shop')
    const eaves = action(piece('Tiles5'), 'studio', 'Gabled roof')
    yield
    const gardens = village(root)
    yield
    for (const name of ['Loft', 'LoftAwning']) {
      const o = action(piece(name), 'loft', 'Sail loft')
      o.position.fromArray(site.loft.at)
      o.rotation.y = Math.PI
    }
    yield
    const motor = drive(v, audio, () => bed.pierce())
    yield
    const bed = tailor(v, audio, motor.fibre)
    yield
    const town = street(v, audio, motor)
    return [
      {
        opening,
        views,
        light,
        orbit,
        tour,
        audio,
        probe: [0.218, 5.773, 2.681],
        indoor: ['studio'],
        duration: 7.6,
        reveal: 0.35,
      },
      {
        guard: cameraGuard(),
        place(id) {
          eaves.visible =
            entry.visible =
            gardens.green.visible =
            town.scene.visible =
              id !== 'studio'
        },
        reset(s) {
          motor.reset()
          bed.reset(s)
          town.reset()
          gardens.gulls.reset()
        },
        tick(dt) {
          motor.tick()
          bed.tick(dt)
          town.tick(dt)
          gardens.gulls.tick(dt)
        },
        after: bed.ready,
        settle() {
          bed.settle()
          town.settle()
        },
        hit(key, point) {
          if (!bed.hit(key, point)) {
            motor.hit(key)
            town.hit(key)
            if (key === 'gulls') gardens.gulls.rise()
          }
        },
        normal: (key) => bed.normal(key) ?? motor.hand.normal(key),
        drag(hit, dx, dy) {
          if (town.drag(hit, dx, dy)) return true
          if (bed.drag(hit)) return true
          return !world.still && motor.drag(hit)
        },
        release() {
          bed.release()
          motor.hand.release()
        },
        cue(pass) {
          if (pass(3.619) || pass(21.4)) v.gust()
          if (pass(6.442)) motor.turn(false)
          if (pass(19.419)) {
            motor.sim.pushBell()
            audio.play('chime')
          }
          if (pass(25.39)) {
            town.notice()
            motor.sim.tug(false)
          }
        },
        finale() {
          town.notice()
          gardens.gulls.rise()
          motor.sim.pushBell()
        },
        draw(t) {
          motor.draw()
          bed.draw(t)
          town.draw(t)
          gardens.draw(t, v.wind, Math.min(1, v.celebration))
        },
        dispose: motor.dispose,
      },
    ]
  })
}
