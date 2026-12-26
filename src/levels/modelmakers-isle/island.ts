import { prepare } from '../../world/isles/finishes'
import { chapter } from '../../world/isles/stage'
import { music } from '../../world/isles/sound'
import type { Library } from '../../world/isles/finishes'
import model from '../../assets/modelmakers-isle/isle.glb?url'
import { cues, evening, span } from './evening'
import { play } from './play'
import { props } from './props'
import { biscuit, pier } from './rules'
import { dress } from './surfaces'
import { noon, opening, orbit, tour, twins, views } from './tour'

export const load = prepare(model, makeIsland, dress)

export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const p = yield* props(v)
    yield
    const audio = music([-0.9, 3.6, 3])
    const game = play(v, p, audio)
    const night = evening(v, p)
    yield
    // For pictures of a single moment: stop the clock, then move it by hand.
    const own = { stopped: false, evening: -1 }
    function step(dt: number) {
      game.tick(dt)
    }
    if (import.meta.env.DEV)
      Object.assign(globalThis, {
        maker: {
          game,
          p,
          world: v.world,
          visit: v,
          views,
          run(seconds: number) {
            own.stopped = true
            for (let i = 0; i < Math.round(seconds * 120); i++) step(1 / 120)
            v.world.invalidate(true)
          },
          evening(t: number) {
            own.evening = t
            v.world.invalidate(true)
          },
          twins,
          tour,
          orbit,
          go: () => (own.stopped = false),
        },
      })
    return [
      {
        opening,
        // The last one is not offered to anybody. The ending goes there by itself.
        views: { ...views, twins },
        light: noon,
        reveal: cues.rise,
        duration: span,
        probe: [1.5, 5.5, 0.5],
        tour,
        orbit,
        audio,
        submerged: true,
        ownHorizon: true,
        optics: { bloom: 0.5, defocus: 0.35, haze: 0.1 },
      },
      {
        reset(text) {
          game.reset(text)
        },
        tick(dt) {
          if (!own.stopped) step(dt)
        },
        settle() {},
        draw(time, dt) {
          const busy = game.draw(time, own.stopped ? 0 : dt)
          const late = own.evening >= 0 ? own.evening : v.ending ? v.celebration : 0
          if (late > 0) p.fire.burn(night.flare(late))
          night.draw(late, time)
          p.him.animate(time)
          p.bird.animate(time, game.state.at[biscuit] === pier && !p.bird.flying)
          p.crew.animate(time)
          p.detail(v.world.camera)
          if (busy && !v.world.still) v.world.invalidate(true)
        },
        after: () => game.idle,
        finale() {
          p.him.smile()
          if (!v.world.still) v.move('twins')
        },
        hit(id, point) {
          game.hit(id, point)
        },
        notice(id, point) {
          if (game.held < 0 && id && id !== 'lake') p.him.look(point, 0.9)
        },
        drag: (hit) => game.drag(hit),
        release: (over) => game.release(over),
        normal: () => game.normal(),
        dispose() {
          night.dispose()
          game.dispose()
          p.dispose()
        },
      },
    ]
  })
}
