import { prepare, type Library } from '../../world/isles/finishes'
import { chapter } from '../../world/isles/stage'
import { music } from '../../world/isles/sound'
import { sky } from '../../world/isles/sky'
import { volume, dome, keepOutside } from '../../world/clearance'
import { opening, views, light, orbit, tour } from './tour'
import { frost, winter } from './winter'
import { soundings } from './soundings'
import asset from '../../assets/ivory-fjord/fjord.glb?url'
export const load = prepare(asset, makeIsland, frost)
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { world } = v
    const audio = music({
      bars: [
        [33, 69, 72, 76, 0],
        [40, 71, 76, 74, 69],
        [36, 67, 72, 76, 79],
        [38, 81, 74, 0, 69],
        [41, 72, 76, 77, 0],
        [38, 69, 74, 77, 76],
        [31, 71, 74, 79, 0],
        [40, 76, 71, 72, 67],
        [33, 69, 76, 81, 83],
        [36, 84, 79, 76, 0],
        [38, 74, 69, 65, 62],
        [40, 64, 71, 74, 76],
      ],
      timbre: 'celesta',
      location: [-7.941, 6.473, 0.813],
      bed: [367, 1026, 2137],
      seed: 396,
    })
    yield
    const night = sky(world.root, {
      seed: 732,
      shore: 16.4,
      disk: [0.391, 0.241, -1, 0.039],
      sun: [1.197, 1.557, 1.916],
      sky: [0x051333, 0x183b76, 0x996bae],
      land: [0x13264b, 0x286496],
      hills: 1.497,
      stars: 0.176,
      clouds: 0.237,
      boreal: true,
    })
    yield
    const stations = soundings(v, audio)
    yield
    const weather = winter(v, audio, night)
    yield
    const guard = keepOutside([
      volume(-3.419, 2.131, 0, 15.736, 4.864, 4.051),
      volume(-8.237, 5.479, -0.516, 3.53, 3.21, 2.986),
      volume(-9.621, 3.471, 1.871, 3.661, 2.774, 2.536),
      volume(-6.8, 2.681, -3.43, 8.921, 5.334, 2.621),
      dome(9.723, 3.736, 0.921, 2.131),
      volume(6.231, 1.33, -0.716, 10.137, 2.716, 4.626),
    ])
    return [
      { opening, views, light, tour, orbit, audio, probe: [0.316, 4.617, 4.913] },
      {
        guard,
        dispose: weather.dispose,
        reset(text) {
          weather.reset()
          stations.reset(text)
        },
        tick(dt) {
          weather.tick(dt)
          stations.tick(dt)
        },
        draw(t) {
          weather.draw(t)
          stations.draw(t)
        },
        settle() {
          stations.settle()
          weather.settle()
        },
        hit(k) {
          weather.hit(k)
          stations.hit(k)
        },
        normal: weather.hand.normal,
        drag(h, dx, dy) {
          return stations.drag(h, dx, dy) || (!world.still && weather.hand.drag(h))
        },
        release() {
          stations.release()
          weather.hand.release()
        },
        cue(pass) {
          if (pass(2.216) || pass(27.484)) v.gust()
          if (pass(8.613)) weather.hit('horn')
          if (pass(13.247)) weather.hit('weather')
          if (pass(18.367)) weather.hit('seal')
          if (pass(23.814)) weather.hit('ivory')
        },
        finale() {
          weather.hit('seal')
          weather.hit('aurora')
          audio.play('answer', 523.251)
        },
      },
    ]
  })
}
