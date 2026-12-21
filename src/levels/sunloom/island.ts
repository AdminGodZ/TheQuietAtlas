import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { music } from '../../world/isles/sound'
import { sky } from '../../world/isles/sky'
import { opening, views, light, orbit, tour } from './tour'
import { zAxis } from '../../physics/world'
import { action } from '../../world/craft'
import { village, cameraGuard } from './flowers'
import { street } from './streets'
import { loom } from './loom'
import { drive } from './work'
import asset from '../../assets/sunloom/sunloom.glb?url'

export const load = prepare(asset, makeIsland)
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { world } = v
    const { root } = world
    const audio = music({
      bars: [
        [43, 71, 74, 79, 78],
        [50, 76, 74, 69, 0],
        [45, 72, 76, 79, 83],
        [40, 81, 79, 76, 0],
        [48, 64, 67, 72, 71],
        [47, 69, 74, 78, 0],
        [45, 76, 74, 72, 69],
        [38, 66, 62, 0, 0],
        [43, 59, 62, 67, 71],
        [48, 76, 79, 74, 0],
        [50, 78, 74, 72, 69],
        [43, 67, 71, 67, 0],
      ],
      timbre: 'strings',
      location: [-6.377, 1.481, 4.413],
      bed: [716, 1172, 312],
      seed: 7637,
    })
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
    const motor = drive(v, audio)
    yield
    const mill = loom(v, audio)
    yield
    const town = street(v, audio, motor)
    return [
      { opening, views, light, orbit, tour, audio, probe: [0.218, 5.773, 2.681], indoor: ['studio'] },
      {
        guard: cameraGuard(),
        place(id) {
          eaves.visible = entry.visible = gardens.green.visible = town.scene.visible = id !== 'studio'
        },
        reset(s) {
          motor.reset()
          mill.reset(s)
          town.reset()
          gardens.gulls.reset()
        },
        tick(dt) {
          motor.tick(dt)
          mill.tick(dt)
          town.tick(dt)
          gardens.gulls.tick(dt)
        },
        after: mill.after,
        settle() {
          mill.settle()
          town.settle()
        },
        hit(key) {
          if (!mill.hit(key)) {
            motor.hit(key)
            town.hit(key)
            if (key === 'gulls') gardens.gulls.rise()
          }
        },
        normal: (key) => (key === 'flag' ? zAxis : motor.hand.normal(key)),
        drag(hit, dx, dy) {
          if (town.drag(hit, dx, dy)) return true
          if (mill.drag(hit)) return true
          if (hit.key === 'flag' && hit.target && !world.still) {
            motor.cloth.take(hit.point, hit.target)
            return true
          }
          return !world.still && motor.hand.drag(hit)
        },
        release() {
          mill.release()
          motor.hand.release()
          motor.cloth.release()
        },
        cue(pass) {
          if (pass(3.619) || pass(21.4)) v.gust()
          if (pass(6.442)) motor.sim.spin()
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
          motor.sim.spin()
        },
        draw(t) {
          motor.draw()
          mill.draw()
          town.draw(t)
          gardens.draw(t, v.wind, Math.min(1, v.celebration))
        },
        dispose: motor.dispose,
      },
    ]
  })
}
