import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import { clamp } from '../../world/motion'
import { Binding, shut } from './binding'
import type { binding } from './book'
import type { mouse } from './mouse'
import type { sea } from './sea'
import type { workshop } from './toys'
import { open, spot } from './folding'
import { press } from './paper'
import { Spring } from './spring'
import * as rules from './rules'

const { acos, atan2, max, min, exp, PI, hypot } = Math
// One thing after the other: a walk, a fold, a look. Each act is handed the
// time that has passed and ends when it is done.
type Act = Generator<undefined, void, number>
type Props = {
  book: ReturnType<typeof binding>
  hero: ReturnType<typeof mouse>
  water: ReturnType<typeof sea>
  desk: ReturnType<typeof workshop>
  prints: T.Object3D[]
  audio: Song
  // Called before the page swings over.
  clear: () => void
}
export function play(v: Visit, { book, hero, water, desk, prints, audio, clear }: Props) {
  const hinge = new Binding()
  let state = rules.initial()
  let acts: Act[] = []
  // What the last fold left on the pages, and how long ago.
  let marks: [number, number] | undefined,
    dry = 0,
    fresh = 0
  // Where a tap will take the mouse, what the last contact did to it, and
  // whether it is still lying flat between the pages.
  let landing: number | undefined,
    came = { at: 0, lands: false, takes: false },
    flat = false,
    counted = false,
    held = false,
    grip = 1,
    wish = 0,
    rest = 0,
    fire = 1
  const bob = new Spring(0, 74, 5.2),
    roll = new Spring(0, 58, 4.6)

  function commit(next: rules.Tale) {
    if (next === state) return
    state = next
    v.save(rules.pack(state), rules.complete(state) ? rules.pack(state, true) : '')
  }
  function mark(a: number, b: number) {
    marks = [a, b]
    dry = 0
    prints.forEach((print, i) => {
      const at = i ? b : a
      const [x, , z] = spot(at)
      ;(rules.page(at) ? book.right : book.pages).add(print)
      print.position.set(x, 0.031, z)
    })
  }

  function* wait(seconds: number): Act {
    for (let t = 0; t < seconds;) t += yield
  }
  // Hops along the printed way.
  function* stroll(way: number[], takes: boolean): Act {
    const n = way.length - 1
    const each = max(0.36, 0.72 - 0.04 * n),
      beats = 3
    let dt = 0
    for (let i = 0; i < n; i++) {
      const [ax, , az] = spot(way[i]!),
        [bx, , bz] = spot(way[i + 1]!)
      const heading = atan2(bx - ax, bz - az)
      let t = 0,
        last = 1
      while (t < each) {
        t += dt = yield
        const u = min(1, t / each)
        const beat = (u * beats) % 1
        if (beat < last) audio.play('foot')
        last = beat
        // It gets going and comes to a stop, and does not care in between.
        const edge = min(i ? 1 : 6 * u + 0.15, i < n - 1 ? 1 : 6 * (1 - u) + 0.1, 1)
        hero.walk(ax + (bx - ax) * u, az + (bz - az) * u, heading, beat, max(0, edge), dt)
      }
      if (takes && way[i + 1] === rules.lamp) yield* take(i < n - 1)
    }
    hero.arrive(way[n]!)
  }
  function* take(hurry: boolean): Act {
    const [x, , z] = spot(rules.lamp)
    hero.arrive(rules.lamp)
    hero.look(x, 1.0, z - 0.7, 2.6)
    if (!hurry) {
      hero.feel('warm')
      yield* wait(1.35)
    }
    hero.feel('take')
    yield* wait(0.38)
    desk.flare()
    fire = 0
    hero.carry(true)
    audio.play('spark')
    yield* wait(hurry ? 0.2 : 0.4)
    if (!hurry) {
      hero.feel('joy')
      yield* wait(0.75)
    }
  }
  function* turnOver(to: number, lands: boolean, takes: boolean): Act {
    landing = to
    came = { at: to, lands, takes }
    clear()
    desk.tidy()
    hero.look(6, 2.4, spot(hero.place)[2], 0.7)
    audio.play('page')
    hinge.push = 'over'
    while (!flat) yield
    while (flat) yield
    landing = undefined
    yield* after()
  }
  // What the mouse makes of it, once the book lies open again.
  function* after(): Act {
    const { at, lands, takes } = came
    yield* wait(0.3)
    if (takes) yield* take(true)
    else if (!lands && !rules.complete(state)) {
      // Its feet are printed over there, but nothing over there could carry it.
      const [x, y, z] = spot(rules.facing(at))
      yield* wait(0.28)
      hero.look(x, y, z, 1.7)
      hero.feel('puzzled')
      audio.play('voice', 1420)
      yield* wait(0.5)
    }
  }
  function* refuse(to: number): Act {
    const [x, y, z] = spot(to)
    hero.look(x, y, z, 1.2)
    yield* wait(0.3)
    hero.feel('no')
    audio.play('voice', 1420)
    yield* wait(0.45)
  }
  function start(act: Act, limit = 6) {
    if (acts.length >= limit) return false
    acts.push(act)
    return true
  }

  function contact(closed: boolean, force: number) {
    if (force > 0.3) {
      water.gust(!closed, 0.75 * force)
      v.gust(0.6)
      bob.v -= (closed ? 0.5 : 0.36) * force
      roll.v += (closed ? 0.1 : -0.075) * force
      desk.shiver(force)
    }
    audio.play(closed ? 'cover' : 'spread', force)
    if (closed && !counted) {
      counted = flat = true
      rest = 0
      const from = hero.place
      if (landing === undefined) {
        const old = state
        commit(rules.close(state))
        came = { at: state.at, lands: state !== old, takes: state.lamp && !old.lamp }
      }
      hero.press(came.at)
      mark(from, rules.facing(from))
    } else if (!closed && flat) {
      flat = false
      fresh = 1.9
      hero.pop()
      audio.play('voice', 1980)
      // A fold by hand is not in the list, but what follows from it is.
      if (landing === undefined) acts.unshift(after())
    }
  }
  function release() {
    if (!held) return
    held = false
    hinge.hand = undefined
    if (v.world.still) {
      if (wish > PI / 2) fold()
      wish = 0
      return
    }
    if (flat) hinge.push = 'back'
    // A throw counts as much as a push past the middle.
    // A quick swipe is over before the page has followed the hand.
    else if (wish > 1.3 || hinge.angle > 1.3 || (hinge.angle > 0.35 && hinge.speed > 2.4)) hinge.push = 'over'
  }
  function fold() {
    const next = rules.close(state)
    const lands = next !== state,
      takes = next.lamp && !state.lamp
    if (v.world.still) {
      mark(state.at, rules.facing(state.at))
      commit(next)
      fresh = 1
      audio.play('cover', 0.8)
      return
    }
    if (acts.length < 6) {
      start(turnOver(next.at, lands, takes))
      commit(next)
    }
  }
  function quiet() {
    acts = []
    held = flat = counted = false
    landing = undefined
    wish = 0
    hinge.reset()
    bob.rest(0)
    roll.rest(0)
  }
  return {
    get state() {
      return state
    },
    get idle() {
      return !acts.length && hinge.calm && !held
    },
    // The book lies open and nobody is about to close it.
    get open() {
      return hinge.resting && landing === undefined && !held
    },
    fold,
    walk(to: number) {
      const next = rules.walk(state, to)
      if (next !== state) {
        const way = rules.route(state.at, to)
        if (!v.world.still && !start(stroll(way, next.lamp && !state.lamp))) return
        if (v.world.still) marks = undefined
        commit(next)
      } else if (to === state.at) {
        hero.feel('hello')
        audio.play('voice', 1980)
      } else if (!v.world.still) start(refuse(to), 2)
    },
    // The hand holds the page by its edge and takes it along.
    drag(from: T.Vector3, to: T.Vector3 | undefined) {
      if (!held) {
        if (acts.length || !hinge.resting) return
        held = true
        wish = 0
        grip = max(2, from.x - book.pages.position.x)
        clear()
        desk.tidy()
        if (!v.world.still) audio.play('page')
      }
      if (!to) return
      // The last bit is given away, so that nobody has to reach past the book to press it shut.
      const u = (to.x - book.pages.position.x) / grip
      wish = acos(clamp(u < 0 ? 1.09 * u : u, -1, 1))
      // Pressed down for good, not only laid down.
      if (!v.world.still) hinge.hand = wish > 3.02 ? 3.3 : wish
    },
    release,
    reset(text: string) {
      acts = []
      marks = undefined
      fresh = dry = 0
      quiet()
      state = rules.unpack(text)
      fire = +!state.lamp
      hero.stand(state.at, state.lamp)
      desk.rest(false)
      water.rest()
      if (rules.complete(state)) v.save(rules.pack(state), rules.pack(state, true))
    },
    settle() {
      const wanted = held
      quiet()
      held = wanted
      fire = +!state.lamp
      hero.stand(state.at, state.lamp)
      // Without motion, a look across has to say it.
      if (marks && marks[0] === state.at) hero.glare(...spot(marks[1]))
      desk.rest(false)
      water.rest()
    },
    tick(dt: number) {
      // A long list of wishes is worked off a little faster.
      const pace = 1 + 0.22 * max(0, acts.length - 1)
      const hit = hinge.step(dt * min(1.5, pace))
      if (hit) contact(hit.closed, hit.force)
      // A breath, and it opens again by itself.
      if (!held && counted && hinge.push === 'none' && hinge.angle === shut && hinge.speed === 0) {
        rest += dt * pace
        if (rest > 0.24) {
          hinge.push = 'back'
          audio.play('page')
        }
      }
      // By hand it can be shut as often as somebody likes.
      if (hinge.angle < shut - 0.7) counted = false
      const act = acts[0]
      if (act && (landing !== undefined || (hinge.angle === 0 && !held)) && act.next(dt * pace).done)
        acts.splice(acts.indexOf(act), 1)
      dry += dt
      fresh = max(0, fresh - 0.17 * dt)
      bob.step(dt)
      roll.step(dt)
      hero.tick(dt, hinge)
    },
    draw() {
      const half = (PI - hinge.angle) / 2
      const x = desk.extra
      x.bend = hinge.bend
      x.spring = hinge.spring
      desk.burn(fire)
      hero.light.brazier = fire
      const moved = book.fold(half, x)
      book.steady(half === open)
      book.raft.position.y = clamp(bob.x, -0.12, 0.08)
      book.raft.rotation.z = roll.x
      book.raft.rotation.x = 0.25 * bob.x
      hero.draw(hinge, half)
      // The offset stays for a few breaths, then the paper drinks it.
      press.fresh.value = min(1, fresh)
      const wet = v.world.still ? 0.9 : 0.26 + 0.68 * exp(-max(0, dry - 2.5) / 7)
      prints.forEach((print) => {
        print.visible = !!marks
        ink(print, wet)
      })
      return moved
    },
  }
}
const ink = (print: T.Object3D, wet: number) =>
  print.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const m = o.material as T.MeshStandardMaterial
    m.opacity = wet
    m.roughness = 0.75 - 0.65 * wet
  })
export const nearest = (x: number, z: number) => {
  let best = -1,
    far = 0.95
  rules.printed.forEach((there, i) => {
    if (!there) return
    const [a, , c] = spot(i),
      d = hypot(a - x, c - z)
    if (d < far) [best, far] = [i, d]
  })
  return best
}
