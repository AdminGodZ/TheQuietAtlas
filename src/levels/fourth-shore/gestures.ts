import type { Vector3 } from 'three'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import { ways } from './hands'
import type { play } from './play'
import * as rules from './rules'
import type { stage } from './scene'
import type { swing } from './swing'
import type { traveller } from './traveller'

// What a finger means: a tap on a cell, on a lantern or on the traveller, a hand that
// leads it through the court, and one that rests on it and lets the time run back.
export function gestures(cast: {
  v: Visit
  audio: Song
  game: ReturnType<typeof play>
  walker: ReturnType<typeof traveller>
  picture: ReturnType<typeof stage>
  turning: ReturnType<typeof swing>
}) {
  const { v, audio, game, walker, picture, turning } = cast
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

  return {
    back,
    press,
    touch,
    lead,
    letGo() {
      letGo()
      leash = undefined
    },
    // A tap on the traveller takes one step back, unless holding it already did.
    tapped() {
      if (!ran) back()
      ran = false
    },
    still: letGo,
  }
}
