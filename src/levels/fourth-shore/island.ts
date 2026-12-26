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

    // Holding the traveller runs the moves back, one after the other.
    let hold = 0,
      ran = false
    const letGo = () => {
      window.clearTimeout(hold)
      hold = 0
    }
    function back() {
      if (v.ending || turning.angle > 0) return
      if (!game.back()) walker.nod()
      v.world.invalidate(true)
    }
    function press() {
      letGo()
      ran = false
      const again = () => {
        ran = true
        back()
        hold = window.setTimeout(again, 90)
      }
      hold = window.setTimeout(again, 380)
    }

    // A lantern somebody points at, with no way to push it: go and stand beside it.
    function approach(i: number) {
      const s = game.state
      const to = s.lanterns[i]
      if (to === undefined) return
      const [x, y] = rules.views[s.view]!
      const sides = [x, y].flatMap((axis) => [1, -1].map((way) => rules.beside(to, axis, way)))
      const walks = sides.map((c) => rules.route(s, c)).filter((r) => r.length)
      const best = walks.sort((a, b) => a.length - b.length)[0]
      if (best && game.walk(best.at(-1)!)) return
      if (best) return
      picture.poke(to)
      walker.nod()
      audio.play('tap')
    }
    // Which way a neighbouring cell lies, as a step in the picture.
    function towards(c: number) {
      const s = game.state
      return Object.values(ways).find(
        ([across, way]) => rules.beside(s.at, rules.views[s.view]![across], way) === c,
      )
    }
    function touch(c: number) {
      const s = game.state
      const lantern = s.lanterns.indexOf(c)
      const way = towards(c)
      if (way && (lantern >= 0 || rules.wall(s.act, c))) return game.step(...way)
      if (lantern >= 0) return approach(lantern)
      if (game.walk(c)) return
      picture.poke(c)
      walker.nod()
      audio.play('tap')
    }

    // A finger that moves over the court leads the traveller, cell by cell.
    let leash: { x: number; z: number; key: string } | undefined
    function lead(key: string, x: number, z: number, from: Vector3) {
      leash ??= { x: from.x, z: from.z, key }
      const dx = x - leash.x,
        dz = z - leash.z
      const wide = Math.abs(dx) > Math.abs(dz)
      if (Math.max(Math.abs(dx), Math.abs(dz)) < 1.15) return
      const across = wide ? 0 : 1,
        way = (wide ? dx > 0 : dz < 0) ? 1 : -1
      if (wide) leash.x += 2 * way
      else leash.z -= 2 * way
      // Pulled at a lantern, it first walks around to the far side of it.
      const s = game.state
      const lantern = leash.key.startsWith('lantern-') ? s.lanterns[+leash.key.slice(8)] : undefined
      leash.key = ''
      if (lantern !== undefined) {
        const behind = rules.beside(lantern, rules.views[s.view]![across], -way as 1 | -1)
        if (behind !== s.at && !(behind >= 0 && game.walk(behind))) {
          picture.poke(lantern)
          return walker.nod()
        }
      }
      game.step(across, way as 1 | -1)
    }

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
          letGo()
          leash = undefined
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
          if (id === 'back') return back()
          if (id === 'pangolin') {
            if (!ran) back()
            ran = false
            return
          }
          if (turning.angle) return
          if (ways[id]) return game.step(...ways[id])
          if (id === 'gravel' || id === 'planter') {
            const c = reach.cellAt(point.x, point.z)
            if (c >= 0) touch(c)
          } else if (id.startsWith('lantern-')) {
            const c = game.state.lanterns[+id.slice(8)]
            if (c !== undefined) touch(c)
          } else if (id.startsWith('seal-')) {
            const c = rules.acts[game.state.act]?.seals[+id.slice(5)]
            if (c !== undefined && reach.visible(c)) touch(c)
            else walker.nod()
          }
          if (seen) walker.glance(Math.atan2(point.x - picture.x, point.z - picture.z))
        },
        normal(key) {
          if (key === 'pangolin') press()
          return up
        },
        key(code) {
          const near = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[code]
          if (code === 'KeyZ' || code === 'Backspace') {
            back()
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
            turning.pull(x, z)
            v.world.invalidate(true)
            return true
          }
          if (h.key === 'pangolin') letGo()
          if (!/^(gravel|pangolin|lantern-)/.test(h.key)) return false
          if (!turning.angle) lead(h.key, x, z, h.point)
          return true
        },
        release() {
          letGo()
          leash = undefined
          turning.release(v.world.still)
        },
        dispose() {
          letGo()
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
