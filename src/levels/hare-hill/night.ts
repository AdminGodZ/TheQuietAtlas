import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { journey } from '../../world/isles/travel'
import { hedges } from './gates'
import { shiver, wide } from './hawthorn'
import {
  back,
  beat,
  beats,
  choices,
  complete,
  dawn,
  hares,
  held,
  hop,
  initial,
  over,
  pack,
  recall,
  run,
  stones,
  trails,
  unpack,
  type Nights,
} from './rules'
import { lit } from './signs'
import { look } from './look'
import { between, spans, turn, type Moment } from './turns'
import { habits } from './habits'
import type { Voice } from './voice'

const { smoothstep, lerp, clamp } = T.MathUtils
// Somebody who taps ahead does not want to watch, and neither does somebody whose finger
// rests on a hare: the night runs on until it is lifted.
const hurry = 2.4,
  gallop = 4.6
// The night stays over for a moment, in case the player wants the last beat back.
const pause = 1.2
// How long the night of a ghost stays drawn on the hill.
const patience = 5.5

// Turns the rules into one continuous hour. Whatever moves on the hill follows it.
export function night(v: Visit, voice: Voice) {
  let rest = 0,
    // A move that is already on the screen when it is made.
    done = false,
    // Seconds since the night has begun to run on by itself, or -1.
    running = -1,
    pace = 1,
    // The move that has been heard last.
    heard: Nights | undefined
  const old = habits()
  const trip = journey<Nights>(
    v,
    { initial, pack, unpack, complete },
    (from, to) => {
      const kind = turn(from, to)
      return done ? 0 : spans[kind](from) * (kind === 'dawn' && old.knows(to.length - 1) ? 0.62 : 1)
    },
    () => (rest = 0),
  )
  const watch = look(v, voice, () => beat(trip.state))
  // Gates that somebody has run against, and signs that somebody has asked for.
  const alarm = new Float32Array(hedges.length),
    asked = new Float32Array(stones.length)
  const mark = { hare: -1, age: 0 },
    study = { hare: -1, age: 0, over: -1 }
  // The place that nobody can reach from here, since when.
  const lost = { age: 9 }

  function quiet(looking = false) {
    if (!looking) watch.leave()
    mark.hare = study.hare = study.over = -1
    lost.age = 9
    running = -1
    if (v.world.still) {
      alarm.fill(0)
      asked.fill(0)
    }
  }
  function change(next: Nights, silent = false) {
    const from = trip.state
    if (turn(from, next) === 'recall' && next !== from) old.keep(from, next.length - 1)
    if (!trip.change(next)) return false
    // What waits behind another move is heard when its turn has come.
    if (v.world.still && !silent) voice.move(turn(from, next), from, next)
    rest = 0
    return true
  }
  // One more beat, along the way the hare ran before, or else it stays where it is.
  function onward(silent = false) {
    const s = trip.state,
      at = run(s).at(-1)!,
      to = old.next(s.length - 1, run(s)) ?? at
    if (complete(s) || over(s)) return false
    if (choices(s).includes(to)) return change(hop(s, to), silent)
    go(to)
    return false
  }
  function start() {
    if (!v.world.still) return void (running = 0)
    while (onward(true));
    voice.hour(beat(trip.state))
  }
  function go(to: number) {
    const s = trip.state,
      at = run(s).at(-1)!
    if (change(hop(s, to))) return
    if (complete(s) || over(s)) return
    // The way is there, but its gate is shut. The stone that would open it answers.
    const shut = hedges.findIndex(({ trail }) => {
      const [a, b] = trails[trail]!
      return (a === at && b === to) || (b === at && a === to)
    })
    if (shut >= 0) knock(shut)
    else {
      lost.age = 0
      voice.lost()
    }
  }
  function knock(gate: number) {
    alarm[gate] = 1
    asked[hedges[gate]!.sign] = 1
    voice.shut()
  }
  function moment(): Moment {
    const { from, to, progress } = trip
    const chosen = study.over >= 0 ? study.over : study.hare
    if (progress >= 1) {
      const { hour, rush } = watch.now(beat(to))
      return {
        s: to,
        hour,
        rush,
        out: (i) => +(i < to.length),
        flesh: (i) => +(i === to.length - 1),
        chosen,
        from: mark.hare,
        blink: v.world.still ? mark.hare >= 0 : mark.age % 1 > 0.5,
      }
    }
    // Whoever plays while looking at another hour sees the moon come back first.
    if (watch.returning) return { ...between(from, to, 0), hour: watch.now(beat(from)).hour, chosen }
    return { ...between(from, to, progress), chosen }
  }
  return {
    moment,
    go,
    knock,
    quiet,
    watch,
    lost,
    get state() {
      return trip.state
    },
    // Where the hare that is awake would run if the night ran on by itself.
    habit: (s: Nights) => old.ahead(s.length - 1, run(s)),
    // Seconds since the night has ended.
    waited: () => rest,
    // All gates open and all signs shine when the night is won.
    ready: () => trip.ready(),
    reset(text: string) {
      trip.reset(text)
      rest = 0
      alarm.fill(0)
      asked.fill(0)
      mark.hare = study.hare = study.over = running = -1
      lost.age = 9
      heard = undefined
      old.forget()
      watch.reset()
    },
    settle: () => trip.settle(),
    tick(dt: number) {
      if (running >= 0) running += dt
      const queued = trip.to !== trip.state,
        slow = trip.to.length !== trip.from.length
      // The first beat passes in peace, so that a slow touch is still a single one.
      const wanted = running >= 0 ? Math.min(gallop, 1.5 + 2.6 * running) : queued ? hurry : 1
      pace += (Math.min(slow ? 1.7 : 9, wanted) - pace) * Math.min(1, dt * 12)
      const returning = watch.returning
      watch.tick(dt)
      if (!returning) trip.tick(dt * pace)
      const down = (list: Float32Array, speed: number) => {
        for (let i = 0; i < list.length; i++) list[i] = Math.max(0, list[i]! - dt * speed)
      }
      down(alarm, 1.7)
      down(asked, 0.62)
      lost.age += dt
      mark.age += dt
      study.age += dt
      if (study.age > patience) study.hare = -1
      if (trip.ready()) {
        const s = trip.state
        if (running >= 0 && !watch.busy && !over(s) && !onward()) running = -1
        // It ends with the night, unless the next hare knows its way as well.
        else if (over(s) && !old.knows(s.length)) running = -1
        if (!watch.busy && over(s)) {
          rest += dt
          if (rest > (running < 0 ? pause : 0.45) && s.length < hares) change(dawn(s))
        }
      }
      if (trip.ready() || trip.from === heard) return
      heard = trip.from
      voice.move(turn(trip.from, trip.to), trip.from, trip.to, pace)
    },
    // How far each hedge stands open, and how brightly its sign shines.
    open({ s, hour }: Moment, won: number, day: number) {
      const k = Math.min(beats, Math.floor(hour + 1e-6)),
        f = clamp(hour - k, 0, 1)
      const now = held(s, k),
        then = held(s, k + 1)
      // Whoever leaves lets the others through first.
      const free = now.map((yes, i) => lerp(+yes, +then[i]!, smoothstep(f, 0.62, 0.98)))
      free.forEach((much, i) => {
        const all = Math.max(much, smoothstep(won, 0.3 + 0.1 * i, 1.3 + 0.1 * i))
        lit.value[i] = Math.max(all, 0.85 * smoothstep(asked[i]!, 0, 0.5)) * (1 - 0.92 * day)
      })
      hedges.forEach(({ sign, at }, i) => {
        // In the morning they open one after the other, from the foot of the hill to its top.
        const turn_ = 0.4 + 0.12 * (10 - at[1])
        wide.value[i] = Math.max(free[sign]!, smoothstep(won, turn_, turn_ + 1.1))
        shiver.value[i] = smoothstep(alarm[i]!, 0, 0.7)
      })
    },
    beckon(sign: number) {
      asked[sign] = 1
      voice.sign(sign)
    },
    // The night runs on by itself until quiet() ends it, or a gate, or the dawn.
    start,
    stop: () => (running = -1),
    get running() {
      return running >= 0
    },
    // Shows which hares would go, while a finger rests on one of them or a mouse is over it.
    warn(hare: number) {
      if (mark.hare === hare) return false
      mark.hare = hare
      mark.age = 0
      return true
    },
    over(hare: number) {
      if (study.over === hare) return false
      study.over = hare
      return true
    },
    study(hare: number) {
      study.hare = study.hare === hare ? -1 : hare
      study.age = 0
      voice.mark()
    },
    // It and all that came after it go back to sleep.
    call(hare: number) {
      const s = trip.state
      quiet()
      if (hare < s.length - 1 || beat(s) > 0) change(recall(s, hare))
    },
    back: () => change(back(trip.state)),
    // The night begins again, for the next hare or, if all are out, for the last one.
    again() {
      const s = trip.state
      change(over(s) && s.length >= hares ? recall(s, s.length - 1) : dawn(s))
    },
    // Hours that the hand has turned back on the moon are gone.
    rewind(hour: number) {
      let s = trip.state
      while (beat(s) > hour && back(s) !== s) s = back(s)
      if (s === trip.state) return
      const from = trip.state
      // Only one beat back is a slip. Whoever goes back further may want the rest again.
      if (beat(from) - beat(s) > 1) old.keep(from, from.length - 1)
      done = true
      heard = from
      if (trip.change(s)) voice.move('back', from, s)
      done = false
      rest = 0
    },
  }
}
export type Night = ReturnType<typeof night>
