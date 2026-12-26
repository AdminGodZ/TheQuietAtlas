import * as T from 'three'
import type { Performance, Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import { journey } from '../../world/isles/travel'
import { sequence } from '../../world/random'
import type { Cast } from './cast'
import type { Gardens } from './plants'
import type { memory } from './memory'
import { rooms } from './house'
import { enter, opening, views } from './tour'
import * as rules from './rules'
import type { finale } from './finale'

// The duel as it is seen. Every cut is decided and saved at once. What follows is a small
// scene with its own clock: the bird darts to the stem, the plants fall, the mantis
// considers, leaps and strikes, and only then may the player cut again.
const { complete, exchange, garden, lost, theirs } = rules
export function duel(
  v: Visit,
  beds: Gardens,
  actors: Cast,
  past: ReturnType<typeof memory>,
  end: ReturnType<typeof finale>,
  audio: Song,
): Performance {
  const random = sequence(2600)
  const { actor, bird } = actors
  let clock = 0,
    agenda: { at: number; run: () => void }[] = [],
    busy = 0,
    pressed = 0,
    wish = false,
    shown = ''
  const later = (after: number, run: () => void) => void agenda.push({ at: clock + after, run })
  const play = journey<rules.Duel>(v, rules, () => busy, arrive)
  const point = new T.Vector3(),
    way = new T.Vector3()
  // A place on a stem, near the end by which it hangs.
  function near(court: number, stem: number, share = 0.16) {
    const { curve, top } = beds.beds[court]!.strands[stem]!
    const t = top ? 1 - share : share,
      u = 1 - t
    return point
      .set(0, 0, 0)
      .addScaledVector(curve[0], u ** 3)
      .addScaledVector(curve[1], 3 * u * u * t)
      .addScaledVector(curve[2], 3 * u * t * t)
      .addScaledVector(curve[3], t ** 3)
      .clone()
  }
  const all = (bits: number) => Array.from({ length: 24 }, (_, i) => i).filter((i) => bits & (1 << i))

  // Everything at rest, as the rules have it.
  function present(s: rules.Duel) {
    agenda = []
    enter(s.court)
    beds.show(s)
    past.show(s)
    actors.enter(s.court, lost(s) ? 'bow' : 'waiting')
    actors.rest(lost(s) && v.world.still)
    beds.beds[Math.min(s.court, 2)]!.show(-1, true)
  }
  function look() {
    // The camera goes along unless somebody is looking at something else.
    if (!v.view) v.world.inspect(opening.playView)
    else if (v.view === 'court' || v.view === 'mantis') v.world.inspect(views[v.view])
  }

  function cut(stem: number) {
    const s = play.state,
      x = exchange(s, stem)
    if (!x) return refuse(stem)
    const bed = beds.beds[s.court]!
    bed.show(-1, v.world.still)
    shown = ''
    if (v.world.still) {
      busy = 0
      play.change(x.next)
      return
    }
    const target = near(s.court, stem)
    const there = bird.visit(target)
    later(Math.max(0, there - 0.06), () => bird.snip())
    later(there, () => {
      const fell = bed.drop(s.stems & ~x.between, stem)
      audio.play('snip')
      audio.play('fall', fell)
      actor.watch(target, 0.7)
      if (fell > 2) actor.perform('admire')
    })
    later(there + 0.17, () => bird.home())
    if (x.reply < 0) return won(s, x, there)
    // It knows the answer at once. It would be impolite to show that.
    const choices = garden(s.court).cuts(x.between, theirs).length
    const thought = choices < 2 ? 0.82 : Math.min(1.55, 0.92 + 0.075 * choices + 0.3 * random())
    const at = there + thought
    if (thought > 1.05) later(there + 0.3, () => actor.perform(random() < 0.5 ? 'muse' : 'weigh'))
    later(at - 0.5, () => actor.perform('crouch'))
    later(at - 0.37, () => {
      const p = near(s.court, x.reply),
        room = rooms[s.court]!
      const side = way.copy(p).sub(actor.at).dot(room.u) >= 0 ? 1 : -1
      actor.strike(p, room.face, side, 0.37)
      audio.play('leap')
    })
    later(at, () => {
      actor.hit()
      const fell = bed.drop(x.between & ~x.next.stems, x.reply)
      audio.play('blade')
      audio.play('fall', fell)
    })
    later(at + 0.13, () => actor.settle(0.44))
    busy = at + 0.04
    play.change(x.next)
  }
  // Nothing left for the mantis. It bows out, the rest comes down by itself, and the way
  // into the next court opens.
  function won(s: rules.Duel, x: rules.Exchange, there: number) {
    const bed = beds.beds[s.court]!
    later(there + 0.45, () => {
      actor.perform('yield')
      audio.play('curtsy')
    })
    all(x.between).forEach((i, k) => later(there + 0.95 + 0.11 * k, () => bed.drop(1 << i)))
    if (complete(x.next)) {
      // The last court. The finale takes over from here.
      later(there + 2.5, () => end.begin())
      busy = there + 2.5
      play.change(x.next)
      return
    }
    const next = s.court + 1
    later(there + 1.35, () => {
      actors.part(s.court)
      audio.play('gate')
    })
    later(there + 1.95, () => {
      enter(next)
      beds.turn(next)
      past.show(x.next)
      look()
    })
    later(there + 2.1, () => {
      actors.follow(next)
      audio.play('leap')
    })
    later(there + 3.2, () => {
      actor.perform('greet')
      audio.play('voice', 640)
    })
    later(there + 6.5, () => beds.tidy(s.court))
    busy = there + 3.0
    play.change(x.next)
  }
  // It has won, and is sorry about it. Everything grows again in less than two seconds.
  function replant(polite: boolean) {
    const s = play.state,
      next = rules.again(s)
    if (next === s && !lost(s)) {
      if (!v.world.still) actors.water()
      return
    }
    if (v.world.still) {
      busy = 0
      play.change(next)
      return
    }
    const start = polite ? 0.62 : 0.12
    if (polite)
      later(0.34, () => {
        actor.perform('condole')
        audio.play('curtsy')
      })
    later(polite ? 0.45 : 0, () => actors.water())
    later(start, () => {
      beds.beds[s.court]!.plant()
      past.show(next, true)
      audio.play('grow')
    })
    actors.rest(false)
    busy = start + 0.98
    play.change(next)
  }
  // Crimson belongs to the mantis. The scissors slip off, and it lifts a foreleg.
  function refuse(stem: number) {
    const s = play.state,
      { strands } = beds.beds[s.court]!
    if (!strands[stem] || !(s.stems & (1 << stem))) return
    if (lost(s)) return replant(false)
    if (v.world.still) return
    const target = near(s.court, stem, 0.45)
    const there = bird.visit(target)
    later(there - 0.05, () => bird.snip())
    later(there, () => {
      bird.slip()
      audio.play('slip')
      way.copy(target).sub(bird.root.position).setY(0).normalize()
      beds.beds[s.court]!.knock(stem, way)
      beds.flying.spray(target, 0.1)
    })
    later(there + 0.18, () => {
      if (actor.aloft) return
      actor.perform('tut')
      audio.play('voice', 560)
    })
    later(there + 0.5, () => bird.home())
  }
  function arrive(from: rules.Duel, to: rules.Duel) {
    if (v.world.still) {
      present(to)
      if (complete(to)) end.begin()
      else if (from.court !== to.court) look()
      return
    }
    const asked = wish
    wish = false
    if (lost(to)) replant(true)
    else if (asked) replant(false)
  }
  return {
    reset(text) {
      agenda = []
      busy = 0
      wish = false
      clock = 0
      end.reset()
      play.reset(text)
      const s = play.state
      present(s)
      if (complete(s)) end.begin()
      // A court that was lost when the page was closed.
      else if (lost(s) && !v.world.still) later(0.9, () => replant(true))
      else later(0.5, () => actor.perform('greet'))
    },
    settle() {
      if (agenda.length) {
        agenda = []
        play.settle()
        present(play.state)
        if (complete(play.state)) end.begin()
      }
      end.settle()
    },
    tick(dt) {
      clock += dt
      if (agenda.length) {
        // In the order in which they are due. One may put another on the list.
        const due = agenda.filter((e) => e.at <= clock).sort((a, b) => a.at - b.at)
        if (due.length) {
          agenda = agenda.filter((e) => e.at > clock)
          for (const e of due) e.run()
        }
      }
      play.tick(dt)
      beds.tick(dt, v.world.lake.time, v.wind)
      actors.tick(dt)
      past.tick(dt)
      end.tick(dt)
    },
    draw(time) {
      beds.draw(v.world.lake.time, v.world.still)
      actors.draw(time, v.world.lake.time)
      past.draw()
      end.draw(time)
      beds.look()
    },
    // Rest on a stem, and what hangs by it alone gives a little.
    notice(id, _point, held = false) {
      const s = play.state
      if (complete(s)) return
      const stem = id.startsWith('stem-') ? Number(id.slice(5)) : -1
      pressed = held && stem >= 0 ? performance.now() : 0
      const now = s.court + ':' + stem
      if (now === shown && !v.world.still) return
      shown = now
      beds.beds[s.court]!.show(stem, v.world.still)
      beds.touch(s.court)
      v.world.invalidate(true)
    },
    hit(id) {
      const long = pressed && performance.now() - pressed > 650
      pressed = 0
      if (id === 'bird') {
        if (!v.world.still) bird.play()
        audio.play('voice', 2900)
      } else if (id === 'queen') end.stir()
      else if (complete(play.state)) return
      else if (id === 'again') {
        if (play.ready()) replant(false)
        else if (!lost(play.state)) wish = true
      } else if (id.startsWith('stem-')) {
        // A finger that stayed was only looking. And it is one cut at a time.
        if (long || !play.ready()) return
        cut(Number(id.slice(5)))
      }
    },
    // Never under water.
    guard(eye) {
      eye.y = Math.max(eye.y, 0.45)
    },
    place(id) {
      if (id === 'mantis' && !v.world.still && !actor.aloft && play.ready()) actor.perform('greet')
    },
    // On the scenic tour its hosts show themselves, if they are not busy.
    cue(passed) {
      if (complete(play.state) || !play.ready()) return
      if (passed(4.2) && !actor.aloft) actor.perform('greet')
      if (passed(14)) bird.play()
      if (passed(27)) audio.play('leaf')
    },
    after: () => end.ready(),
    finale: () => end.heal(),
  }
}
