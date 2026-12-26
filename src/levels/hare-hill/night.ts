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
import { habits } from './habits'
import type { Voice } from './voice'

const { smoothstep, lerp, clamp } = T.MathUtils
type Turn = 'hop' | 'back' | 'dawn' | 'recall'
const turn = (from: Nights, to: Nights): Turn =>
  to.length > from.length
    ? 'dawn'
    : to.length < from.length || (beat(to) === 0 && beat(from) > 1)
      ? 'recall'
      : beat(to) < beat(from)
        ? 'back'
        : 'hop'
// Seconds. A night takes many tries, so nobody should have to wait for a hare.
const spans: Record<Turn, (from: Nights) => number> = {
  hop: () => 0.86,
  back: () => 0.5,
  dawn: () => 2.3,
  recall: (from) => 0.8 + 0.08 * beat(from),
}
// Somebody who taps ahead does not want to watch, and neither does somebody whose finger
// rests on a hare: the night runs on until it is lifted.
const hurry = 2.4,
  gallop = 4.6
// The last part of the way back belongs to the hares at the burrow.
const home = (kind: Turn) => (kind === 'dawn' ? 0.68 : 0.6)
// The night stays over for a moment, in case the player wants the last beat back.
const pause = 1.2
// How long the night of a ghost stays drawn on the hill.
const patience = 5.5

export interface Moment {
  s: Nights
  hour: number
  // Hours that have just rushed by, for the trails of the stars.
  rush: number
  // How far a hare is out of the burrow: 0 asleep in its nest, 1 on the hill.
  out: (hare: number) => number
  // Whether a hare runs as a ghost, 0, or in the flesh, 1.
  flesh: (hare: number) => number
  // The first hare that would be called back, or -1, and whether the ones that would go to
  // sleep show themselves in their nests right now.
  from: number
  blink: boolean
  // A ghost whose whole night is drawn on the hill, or -1.
  chosen: number
}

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

  function quiet() {
    watch.leave()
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
    const common = { from: -1, blink: false, chosen }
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
    const kind = turn(from, to),
      f = smoothstep(progress, 0, 1)
    // Whenever time moves, the stars draw it.
    const flow = Math.sin(Math.PI * progress) ** 2
    const last = from.length - 1
    if (kind === 'hop' || kind === 'back') {
      const s = kind === 'hop' ? to : from
      return {
        ...common,
        s,
        hour: kind === 'hop' ? beat(from) + progress : beat(from) + (beat(to) - beat(from)) * f,
        rush: 0.9 * flow * (kind === 'hop' ? 1 : -1),
        out: (i) => +(i < s.length),
        flesh: (i) => +(i === last),
      }
    }
    // Everything runs back to the evening, slowly at first, then in a rush.
    const part = home(kind),
      back_ = clamp(progress / part, 0, 1),
      climb = clamp((progress - part) / (1 - part), 0, 1)
    const awake = to.length - 1
    return {
      ...common,
      s: from,
      hour: beat(from) * (1 - smoothstep(back_, 0, 1)),
      rush: -1.6 * Math.sin(Math.PI * back_) ** 2,
      out: (i) =>
        kind === 'dawn' ? (i === awake ? climb : +(i <= last)) : i > last ? 0 : i > awake ? 1 - climb : 1,
      flesh: (i) =>
        i === last && (kind === 'dawn' || awake < last)
          ? kind === 'dawn'
            ? 1 - smoothstep(progress, 0.02, 0.2)
            : 1
          : i === awake
            ? smoothstep(progress, part, 1)
            : +(i > awake && kind === 'recall' && climb > 0),
    }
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
      trip.tick(dt * pace)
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
        watch.tick(dt)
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
