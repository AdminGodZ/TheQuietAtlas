import { dome, keepOutside, volume } from '../../world/clearance'
import data from './layout.json' with { type: 'json' }
import { Group } from 'three'
import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { music } from '../../world/isles/sound'
import { midnight } from './summit'
import { sparkle, bevels } from './brilliance'
import { sanctuary } from './valley'
import { roost } from './roost'
import { stars } from './glints'
import { firebird } from './bird'
import { opening, views, light, tour, orbit } from './tour'
import asset from '../../assets/diamond-phoenix/phoenix.glb?url'
export const load = prepare(asset, makeIsland, sparkle)
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const song = music({
      bars: [
        [37, 68, 72, 78, 0],
        [32, 72, 75, 80, 78],
        [34, 73, 77, 80, 0],
        [30, 73, 78, 82, 75],
        [32, 72, 75, 80, 77],
        [37, 73, 80, 84, 85],
        [35, 71, 75, 80, 0],
        [30, 73, 78, 82, 80],
        [34, 73, 77, 80, 0],
        [39, 75, 78, 82, 78],
        [32, 75, 80, 84, 0],
        [37, 80, 77, 73, 68],
      ],
      timbre: 'bell',
      location: [0, 15.26, -3.13],
      bed: [173, 361, 817],
      seed: 219,
    })
    yield
    const fire = firebird(v),
      flock = roost(v, song)
    yield
    bevels(fire.bird)
    yield
    const lightshow = stars(fire)
    yield
    const court = sanctuary(v, song)
    yield
    const night = midnight(v)
    yield
    const keep = keepOutside([
      volume(0, 2.469, -6.427, 31, 4.84, 8.993),
      dome(0, 39.129, -3.417, 3.371),
      dome(0.056, 47.534, -3.014, 2.523),
      volume(-7.916, 41.932, -5.52, 12.44, 9.047, 4.46),
      volume(7.916, 41.932, -5.52, 12.44, 9.047, 4.46),
      dome(0, 5.37, -13.173, 3.316),
      ...data.nests.map(([x, y, z]) => dome(x!, y! + 0.361, z!, 1.003)),
      ...[-1, 1].map((s) => volume(s * 14.461, 6.31, 6.775, 3.817, 7.123, 3.367)),
    ])
    const valley = new Group()
    valley.name = 'The valley'
    valley.add(...v.world.root.children.filter((o) => o !== night.sky && o !== fire.bird))
    v.world.root.add(valley)
    return [
      {
        opening,
        views,
        light,
        tour,
        orbit,
        audio: song,
        probe: [-0.93, 17.317, 2.94],
        ownHorizon: true,
        optics: {
          get bloom() {
            return v.view === 'peak' ? 0.163 : 0.421
          },
          get defocus() {
            return v.view === 'peak' ? 0.031 : 0.716
          },
          get haze() {
            return v.view === 'peak' ? 0.033 : 1
          },
        },
        indoor: ['peak'],
        get submerged() {
          return v.view === 'peak'
        },
      },
      {
        guard: keep,
        place(id) {
          const open = id !== 'peak'
          valley.visible = open
          night.dark.value = open ? 0 : 1
        },
        after: flock.ready,
        normal: court.normal,
        drag(h) {
          return flock.drag(h) || (!v.world.still && court.drag(h))
        },
        release(over) {
          flock.release(over)
          court.release()
        },
        hit(k) {
          flock.hit(k)
          court.hit(k)
          if (k === 'call') {
            fire.call()
            song.play('voice', 418)
          }
          if (k === 'quill') {
            fire.spread()
            song.play('flap')
          }
        },
        cue(pass) {
          if (pass(2.174) || pass(17.33)) court.hit('air')
          if (pass(6.817)) court.hit('water')
          if (pass(10.91)) court.hit('wheel')
          if (pass(13.73)) court.hit('bells')
          if (pass(22.847) || pass(32.19)) fire.spread()
          if (pass(28.146)) fire.call()
        },
        finale() {
          fire.spread()
          fire.call()
          v.gust(1.931)
          song.play('voice', 626)
        },
        settle: flock.settle,
        reset(text) {
          fire.reset()
          court.reset()
          flock.reset(text)
        },
        draw(t) {
          const pulse = flock.draw(t)
          fire.draw(t, pulse)
          court.draw(t, pulse)
          lightshow(t, pulse * 0.416 + Math.min(1, v.celebration * 0.474))
        },
        tick(dt) {
          fire.tick(dt)
          flock.tick(dt)
          court.tick(dt)
        },
        dispose() {
          court.dispose()
          fire.dispose()
        },
      },
    ]
  })
}
