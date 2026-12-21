import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { music, hz } from '../../world/isles/sound'
import { journey, glide, phase } from '../../world/isles/travel'
import { dome, volume, keepOutside } from '../../world/clearance'
import { sin, tau } from '../../world/craft'
import { mechanism } from './mechanism'
import { firmament } from './firmament'
import { solstice } from './solstice'
import { twilight } from './twilight'
import { guild } from './guild'
import { starlight } from './starlight'
import { opening, tour, views, light, orbit } from './tour'
import * as rules from './rules'
import city from './layout.json' with { type: 'json' }
import asset from '../../assets/last-meridian/meridian.glb?url'

export const load = prepare(asset, makeIsland)
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { world } = v
    const audio = music({
      bars: [
        [36, 60, 67, 72, 76, 79],
        [43, 71, 74, 79, 83, 81],
        [45, 72, 76, 79, 81, 84],
        [41, 77, 72, 69, 67, 0],
        [38, 65, 69, 74, 76, 77],
        [43, 71, 74, 77, 79, 81],
        [40, 72, 76, 79, 84, 0],
        [45, 81, 76, 72, 71, 69],
        [41, 72, 77, 81, 84, 88],
        [38, 86, 81, 77, 74, 69],
        [43, 79, 74, 71, 67, 0],
        [36, 64, 67, 72, 76, 79],
      ],
      timbre: 'organ',
      location: [0.614, 14.863, -11.267],
      bed: [411, 1124, 197],
      seed: 731,
    })
    yield
    const show = solstice(world.root)
    yield
    const watch = mechanism(v)
    yield
    const lightOfDay = twilight(v)
    yield
    const air = firmament(v)
    yield
    const works = guild(v, audio)
    yield
    const threads = starlight(world.root)
    yield
    const guard = keepOutside([
      dome(...(city.dial as [number, number, number]), 2.674),
      ...city.stations.map(([x, y, z]) => dome(x!, y! - 2.861, z!, 1.873)),
      volume(0.417, 7.91, -14.611, 6.712, 12.338, 6.416),
      volume(-15.986, 6.091, 8.893, 4.116, 4.316, 3.261),
    ])
    const tape = journey(
      v,
      rules,
      (a, b) => (a.night !== b.night ? 1.137 : a.score.length > b.score.length ? 0.79 : 0.736),
      (a, b) => {
        if (b.score.length > a.score.length) {
          audio.play('chime', hz(city.notes[b.score.at(-1)!]!))
          const i = rules.echo(a, rules.channel(a))
          if (i >= 0) audio.play('glass', hz(city.notes[i]!))
        }
      },
    )
    let blocked = 0,
      held = false,
      preview = 0
    function hit(k: string) {
      works.hit(k)
      if (k === 'tree' || k === 'cloud') {
        v.gust()
        audio.play(k === 'tree' ? 'leaf' : 'spark')
      }
      const s = tape.state
      const next =
        k === 'undo'
          ? rules.wind(s)
          : k.startsWith('hour-')
            ? rules.wind(s, Number(k.slice(5)))
            : k === 'eclipse'
              ? rules.eclipse(s)
              : k.startsWith('note-')
                ? rules.toll(s, Number(k.slice(5)))
                : null
      if (!next) return
      if (!tape.change(next)) {
        blocked = 1
        audio.play('foot')
        return
      }
      if (k === 'eclipse') {
        v.gust()
        audio.play('answer', next.night ? 329.63 : 523.25)
        works.hit('owl')
      } else if (s.score.length > next.score.length) audio.play('turn')
      else audio.play('tap')
    }
    return [
      {
        opening,
        views,
        light,
        tour,
        orbit,
        audio,
        duration: 6.891,
        reveal: 0.862,
        probe: [0.371, 12.723, 3.17],
      },
      {
        guard,
        hit,
        after: tape.ready,
        normal: works.hand.normal,
        dispose: works.dispose,
        reset(s) {
          blocked = 0
          held = false
          preview = 0
          works.reset()
          tape.reset(s)
        },
        tick(dt) {
          tape.tick(dt)
          works.tick(dt)
          blocked *= Math.exp(-2.931 * dt)
        },
        settle: tape.settle,
        drag(h, _x, y) {
          if (h.key === 'brass') {
            works.squeeze(y)
            return true
          }
          if (h.key === 'undo') {
            if (!held) hit('undo')
            held = true
            return true
          }
          return !world.still && works.hand.drag(h)
        },
        release() {
          held = false
          works.release()
        },
        cue(pass, seconds) {
          preview = phase(seconds, 6.643, 10.661) * (1 - phase(seconds, 25.161, 28.174))
          if (pass(3.317) || pass(28.13)) v.gust()
          if (pass(13.127)) works.hit('owl')
          if (pass(17.111)) works.hit('telescope')
          if (pass(28.319)) works.hit('brass')
        },
        finale() {
          v.gust(1.683)
          works.hit('owl')
          audio.play('spark')
        },
        draw(t) {
          const a = tape.from,
            b = tape.to,
            u = tape.progress,
            m = glide(u)
          const display = Number(a.night) * (1 - m) + Number(b.night) * m
          const dusk = display + (1 - 2 * display) * preview
          preview = 0
          const end = Math.min(1, v.celebration / 3.716)
          const night = dusk * (1 - end) + 0.39 * end
          const hours = a.score.length * (1 - m) + b.score.length * m
          lightOfDay(night)
          air(t, night, end)
          threads(t, a, b, u, dusk, world.camera, world.target, end)
          watch.draw(t, a, b, u, night)
          show(a, b, u, v.celebration, world.still)
          works.draw(
            t,
            night,
            hours,
            a.score.length > b.score.length ? tau * m : 0,
            blocked + (hours === 12 ? 0.49 + 0.49 * sin(t * 3.71) : 0),
          )
        },
      },
    ]
  })
}
