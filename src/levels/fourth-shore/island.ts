import { Vector3 } from 'three'
import asset from '../../assets/fourth-shore/shore.glb?url'
import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { music } from '../../world/isles/sound'
import { cues } from './finale'
import { gate } from './door'
import { dreaming, farewell, leaving, light, opening, orbit, tour, unfolded, views } from './tour'
import { expanse } from './void'
import { frame } from './frame'
import { garden } from './garden'
import { gestures } from './gestures'
import { traveller } from './traveller'
import { edges } from './edges'
import { hands, ways } from './hands'
import { play } from './play'
import { sounds } from './sounds'
import { swing } from './swing'
import { stage } from './scene'
import * as rules from './rules'

const up = new Vector3(0, 1, 0)
export const load = prepare(asset, makeIsland)

export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { root } = v.world
    const audio = music([0, 3, 0])
    expanse(root, root.parent)
    yield
    const ground = frame(root)
    yield
    const court = garden(root, v.parts.piece)
    yield
    const walker = traveller(root, v.parts.piece)
    yield
    const grip = edges(root)
    const reach = hands(root)
    const heard = sounds(audio)
    const game = play({
      still: () => v.world.still,
      save: (s) => v.save(rules.pack(s), rules.complete(s) ? rules.pack(s, true) : ''),
      starts: (m) => heard.starts(m, v.world.still),
      passes: heard.passes,
    })
    const door = gate(root, v.parts.piece)
    const picture = stage({ v, game, ground, court, walker, grip, reach, door })
    const turning = swing({
      moved: () => heard.glass(turning.angle),
      through: (way, lead) => game.turn(way, lead),
    })

    const finger = gestures({ v, audio, game, walker, picture, turning })
    const noticed = new Vector3()
    // The camera and the sounds of the ending.
    let seen = 0
    function film(now: number) {
      const at = (t: number) => seen < t && now >= t
      if (at(cues.follow)) v.world.inspect(farewell)
      else if (at(cues.fold + 0.3)) v.world.inspect(leaving)
      else if (at(0.3)) v.world.inspect(unfolded)
      if (!v.world.still) heard.ending(at)
      else if (at(cues.door)) audio.play('globe')
      seen = now
    }
    // While the camera travels, the island dreams of a turn. It ends with the journey.
    let dream = 0
    function step(dt: number) {
      if (dream && (dream -= dt) <= 0) {
        dream = 0
        turning.release(v.world.still)
      }
      game.tick(dt)
      turning.tick(dt)
      walker.tick(dt)
      picture.tick(dt)
    }
    // For pictures of a single moment: stop the clock, then move it by hand.
    let stopped = false,
      moment: number | undefined
    if (import.meta.env.DEV)
      Object.assign(globalThis, {
        shore: {
          game,
          picture,
          turning,
          run(seconds: number) {
            stopped = true
            for (let i = 0; i < Math.round(seconds * 120); i++) step(1 / 120)
            v.world.invalidate(true)
          },
          go: () => (stopped = false),
          // One moment of the ending, held.
          at(t?: number) {
            moment = t
            v.world.invalidate(true)
          },
        },
        half: (angle: number, way: 0 | 1 = 0) => {
          turning.set(angle, way)
          v.world.invalidate(true)
        },
      })
    return [
      {
        opening,
        views,
        light,
        orbit,
        tour,
        audio,
        ownHorizon: true,
        clearAir: true,
        probe: [0, 7, 1],
        optics: { bloom: 0.16, defocus: 0.12, haze: 0.05, vignette: 0.12 },
        duration: cues.span,
        reveal: 0.25,
      },
      {
        reset(text) {
          finger.letGo()
          turning.reset()
          dream = 0
          game.reset(text)
          if (rules.complete(game.state)) v.save(rules.pack(game.state), rules.pack(game.state, true))
          picture.reset()
          seen = 0
        },
        tick(dt) {
          if (!stopped) step(dt)
        },
        after: () => !game.waiting && moment === undefined,
        settle() {
          game.settle()
          turning.finish()
        },
        draw(time) {
          const now = moment ?? v.celebration
          if (v.ending) film(v.world.still ? cues.span : now)
          picture.show(turning, now)
          walker.draw(time, v.world.still)
        },
        hit(id, point) {
          if (v.ending) return
          const seen = point.lengthSq() > 0
          if (id === 'turn-0' || id === 'turn-1') {
            if (!turning.angle) game.turn(id === 'turn-1' ? 1 : 0)
            return
          }
          if (id === 'back') return finger.back()
          if (id === 'pangolin') return finger.tapped()
          if (turning.angle) return
          if (ways[id]) return game.step(...ways[id])
          if (id === 'gravel' || id === 'planter') {
            const c = reach.cellAt(point.x, point.z)
            if (c >= 0) finger.touch(c)
          } else if (id.startsWith('lantern-')) {
            const c = game.state.lanterns[+id.slice(8)]
            if (c !== undefined) finger.touch(c)
          } else if (id.startsWith('seal-')) {
            const c = rules.acts[game.state.act]?.seals[+id.slice(5)]
            if (c !== undefined && reach.visible(c)) finger.touch(c)
            else walker.nod()
          }
          if (seen) walker.glance(Math.atan2(point.x - picture.x, point.z - picture.z))
        },
        // It looks where a pointer rests.
        notice(_key, point) {
          if (v.ending || point.distanceTo(noticed) < 1.2) return
          noticed.copy(point)
          walker.glance(Math.atan2(point.x - picture.x, point.z - picture.z))
        },
        normal(key) {
          if (key === 'pangolin') finger.press()
          return up
        },
        key(code) {
          const near = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[code]
          if (code === 'KeyZ' || code === 'Backspace') {
            finger.back()
            return true
          }
          if (near === undefined || v.ending) return false
          if (turning.angle) return true
          // Up is away from whoever looks, wherever they stand.
          const { camera, target } = v.world
          const yaw = Math.atan2(camera.x - target.x, camera.z - target.z)
          const side = (((near - Math.round(yaw / (Math.PI / 2))) % 4) + 4) % 4
          game.step(
            ...([ways['go-away']!, ways['go-right']!, ways['go-near']!, ways['go-left']!] as const)[side]!,
          )
          v.world.invalidate(true)
          return true
        },
        cue(_passed, seconds) {
          if (v.ending || game.waiting || (turning.held && !dream)) return
          dream = 0.25
          turning.set(dreaming(seconds), 0)
        },
        drag(h) {
          if (v.ending) return false
          const { x, z } = h.target ?? h.point
          if (h.key === 'turn-0' || h.key === 'turn-1') {
            // Whatever still moves comes to rest under the hand.
            if (!turning.held && game.waiting) game.settle()
            turning.pull(x, z, h.point)
            v.world.invalidate(true)
            return true
          }
          // A resting thumb is never quite still.
          if (h.key === 'pangolin' && Math.hypot(x - h.point.x, z - h.point.z) > 0.7) finger.still()
          if (!/^(gravel|pangolin|lantern-)/.test(h.key)) return false
          if (!turning.angle) finger.lead(h.key, x, z, h.point)
          return true
        },
        release() {
          finger.letGo()
          turning.release(v.world.still)
        },
        dispose() {
          finger.letGo()
          ground.dispose()
          walker.dispose()
          grip.dispose()
          reach.dispose()
          door.dispose()
          court.dispose()
        },
      },
    ]
  })
}
