import * as T from 'three'
import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { music } from '../../world/isles/sound'
import { beat, beats, complete, hares as hareCount, over, type Nights } from './rules'
import { survey } from './field'
import { air, turf } from './turf'
import { grass } from './grass'
import { monuments } from './stones'
import { gates } from './gates'
import { Hawthorn } from './hawthorn'
import { trees } from './trees'
import { pond } from './pond'
import { landing } from './landing'
import { poppies } from './flowers'
import { owl } from './owl'
import { cast } from './cast'
import { traces } from './traces'
import { crowns } from './crowns'
import { ways } from './ways'
import { night } from './night'
import { places, touch } from './touch'
import { voice } from './voice'
import { heaven, lightFrom } from './heaven'
import { path } from './path'
import { dawn, daylight } from './day'
import { leap } from './leap'
import * as ending from './finale'
import { finish } from './finishes'
import { sea } from './sea'
import { light, opening, orbit, tour, views } from './tour'
import asset from '../../assets/hare-hill/hill.glb?url'

const { smoothstep } = T.MathUtils
export const load = prepare(asset, makeIsland, finish)
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { root, software } = v.world
    const audio = music([0, 8, 0]),
      sound = voice(audio)
    const field = survey()
    yield
    const hill = turf(root, field)
    yield
    grass(root, field, software)
    yield
    const sky = heaven(root, software),
      course = path(root)
    yield
    for (const name of ['Cliffs', 'Rubble', 'Den', 'Flints', 'Nests', 'Roots']) v.parts.piece(name)
    const arch = v.parts.piece('Arch')
    arch.position.set(13.3, 0, -0.6)
    arch.rotation.y = -0.2
    const stack = v.parts.piece('Stack')
    stack.position.set(-17.4, 0, 3.4)
    const flow = sea(root, v.world, sky.moon, sky.sun, [
      new T.Vector4(-17.4, 3.4, 1.25, 1),
      new T.Vector4(-15.4, 4.1, 0.75, 1),
      new T.Vector4(18.6, 0.75, 1.25, 1),
    ])
    const stones = monuments(root, v.parts)
    yield
    const may = new Hawthorn()
    gates(root, v.parts, may, software)
    yield
    trees(may, software)
    may.finish(root)
    yield
    const water = pond(root, { moon: sky.moon, face: sky.uniforms.face.value })
    const flowers = poppies(root, field)
    const bird = owl(root, v.parts, software)
    const ferry = landing(root, v.parts, v)
    yield
    const hares = cast(root, v.parts, software)
    yield
    const lights = traces(root),
      above = crowns(root),
      prints = ways(root)
    places(root)
    const last = ending.finale(leap(root), sky.sun, sound)
    const play = night(v, sound)
    yield
    const answer = touch(v, play, {
      hares,
      voice: sound,
      startle: bird.startle,
      ripple: () => (water.ring.value = 0),
      rock: ferry.rock,
      chime: stones.chime,
    })
    const key = new T.Vector3(),
      way = new T.Vector3()
    let shown: Nights | undefined,
      late = -1,
      lit = -1
    function show(t: number) {
      const now = play.moment(),
        { still } = v.world
      // Everything that happens after the last leap hangs on one clock.
      const won = v.ending && complete(now.s) ? v.celebration : 0
      const day = ending.day(won),
        hour = won ? ending.lateHour(now.hour, won) : now.hour,
        rush = won && !still ? ending.rushing(won) : now.rush
      if (now.s !== shown) {
        shown = now.s
        lights.show(shown, play.habit(shown))
        above.show(shown)
      }
      if (hour !== late || rush || day !== lit || stones.busy) {
        if (hour !== late || day !== lit) {
          v.world.setLight?.(daylight(light, lightFrom(Math.min(11, hour), key), day))
          // The shadow of the tall stone glides. It never ticks.
          if (!still) v.world.invalidate(true)
        }
        late = hour
        lit = dawn.value = day
        sky.draw(late, rush)
        stones.draw(late, day)
      }
      course(hour, beat(now.s), won ? 0 : play.watch.path)
      // The night is over. If no hare is left to wake up, the moon asks to be turned back.
      const waits = !won && over(now.s) && now.hour >= beats && (still || now.s.length >= hareCount)
      sky.uniforms.hail.value = waits ? (still ? 0.8 : 0.55 - 0.45 * Math.cos(play.waited() * 2.6)) : 0
      flow()
      air.gale.value = v.wind
      play.open(now, won, day)
      flowers.value = smoothstep(day, 0.55, 1)
      if (won) hares.rise(now.s, won, t, still)
      else hares.draw(now, t, still)
      const bright = 1 - smoothstep(won, 0.8, 2.4)
      lights.draw(hour, still, now.chosen, now.from, bright)
      above.draw(hour, now.chosen, now.from, bright)
      prints(now.s, won ? 9 : play.lost.age, still)
      hill.gone.value = last.draw(won, t, still)
      // The first thing one sees of the owl is the whole width of its wings.
      bird.fly(still ? 3.4 : t + 2.8)
      ferry.draw(t, still)
    }
    return [
      {
        opening,
        views,
        light,
        orbit,
        tour,
        audio,
        // No probe: whatever the moon does not reach shall stay dark.
        ownHorizon: true,
        duration: ending.duration,
        optics: { bloom: 0.34, defocus: 0, haze: 0.2 },
      },
      {
        reset(text) {
          play.reset(text)
          last.reset()
          sound.hush()
          hares.calm()
          late = lit = -1
          dawn.value = 0
          shown = undefined
        },
        settle: play.settle,
        tick(dt) {
          sound.tick(dt)
          play.tick(dt)
          hares.tick(dt)
          stones.tick(dt)
          bird.tick(dt)
          ferry.tick(dt)
          water.ring.value += dt
        },
        draw: show,
        hit: answer.tap,
        rest: answer.rest,
        notice: answer.notice,
        // Only the moon can be dragged. It hangs in front of the sky, so the plane faces the eye.
        normal(id) {
          if (id !== 'moon') return new T.Vector3(0, 1, 0)
          return way.copy(sky.moon).negate().clone()
        },
        drag(grip) {
          if (v.ending) return false
          if (grip.key !== 'moon') return answer.slide()
          if (!play.ready()) return true
          if (play.watch.held === undefined) {
            // A hand that comes back to the moon goes on from the hour it was left at.
            play.quiet(true)
            play.watch.grab(grip.point)
          }
          if (grip.target) play.watch.turn(grip.target)
          return true
        },
        release(over) {
          answer.lift(!!over)
          const drop = play.watch.drop()
          if (!drop) return
          play.rewind(drop.at)
          drop.ease()
        },
        after: () => play.ready(),
        // Without motion nobody would take the player out to where the sky can be seen.
        finale() {
          if (v.world.still) v.world.inspect()
        },
        cue(passed) {
          if (passed(14.2)) sound.owl()
        },
      },
    ]
  })
}
