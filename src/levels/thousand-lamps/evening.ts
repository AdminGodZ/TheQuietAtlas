import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { glide, journey, phase } from '../../world/isles/travel'
import { wick, type bowls } from './bowls'
import { runners, type flames } from './flames'
import { along, lines, swing } from './plan'
import {
  complete,
  evenings,
  golden,
  initial,
  lamps,
  light,
  near,
  night,
  pack,
  ring,
  unpack,
  works,
  type Dusk,
  type Round,
} from './rules.ts'
import { fires } from './strings'

// One gong: the stroke, the run along the strings, the meeting, and a breath.
const stroke = 0.32,
  arrive = 1.72,
  settled = 2.25,
  breath = 3.05,
  // How long the last round stays before the lamps go out again.
  verdict = 5.2

// The lamps where two flames or more arrive with the next gong.
function quarrel({ burning, empty }: Round) {
  let once = 0,
    more = 0
  for (let i = 0; i < lamps; i++)
    if (burning & (1 << i)) {
      more |= once & near[i]!
      once |= near[i]!
    }
  return more & ~burning & ~empty
}

export function evening(v: Visit, lamp: ReturnType<typeof bowls>, fire: ReturnType<typeof flames>) {
  const run = journey<Dusk>(v, { initial, pack, unpack, complete }, () => 0)
  let rounds: Round[] = [],
    // Which round of them the mountain shows, and the time since its gong.
    at = 0,
    clock = 0,
    playing = false
  const p = new T.Vector3()
  const has = (mask: number, i: number) => (mask & (1 << i)) !== 0
  const start = () => ({ burning: run.state.lit, empty: 0 })
  const shown = () => rounds[at] ?? start()
  function forget() {
    rounds = []
    at = 0
    playing = false
  }
  function finish() {
    playing = false
    if (works(run.state)) {
      run.change(ring(run.state))
      forget()
      // The lamps go out, and what was lit by hand stands there again.
    } else if (!v.world.still) at = 0
  }
  return {
    run,
    get state() {
      return run.state
    },
    get playing() {
      return playing
    },
    // The gongs struck so far, for the bells on the frame.
    get struck() {
      return at + (playing && at < rounds.length - 1 && clock > stroke ? 1 : 0)
    },
    get gongs() {
      return evenings[Math.min(run.state.evening, evenings.length - 1)]!.gongs
    },
    // Seconds since the last stroke, or a long time.
    get since() {
      return playing ? clock - stroke : 99
    },
    reset(text: string) {
      run.reset(text)
      forget()
    },
    tap(i: number) {
      if (playing || complete(run.state)) return false
      forget()
      return run.change(light(run.state, i))
    },
    strike() {
      if (playing || complete(run.state) || !run.state.lit) return false
      rounds = night(run.state)
      at = 0
      clock = 0
      playing = true
      if (v.world.still) {
        at = rounds.length - 1
        finish()
        v.world.invalidate(true)
      }
      return true
    },
    // The prayer wheel turns through the rounds of the last try.
    turn(by: number) {
      if (playing) return
      if (!rounds.length) return
      at = (at + by + rounds.length) % rounds.length
      v.world.invalidate(true)
    },
    tick(dt: number) {
      run.tick(dt)
      if (!playing) return
      clock += dt
      const last = at === rounds.length - 1
      if (last && clock > verdict - breath) finish()
      else if (!last && clock > breath) {
        at++
        clock = 0
      }
    },
    draw(time: number, wind: number, late: number) {
      const now = shown(),
        next = playing ? rounds[at + 1] : undefined
      const travel = next ? phase(clock, stroke, arrive) : 0
      const taking = next ? glide(Math.min(1, Math.max(0, (clock - arrive) / (settled - arrive)))) : 0
      for (let i = 0; i < lamps; i++) {
        const before = has(now.burning, i) ? 1 : 0,
          after = next && has(next.burning, i) ? 1 : 0
        // The old fire sinks while its flames are on their way.
        const old = next ? before * (1 - 0.62 * travel) * (1 - taking) : before
        lamp.power[i] = Math.max(old, after * taking)
        const dry = has(now.empty, i) ? 1 : 0,
          drying = next && has(next.empty, i) ? 1 : 0
        lamp.fill[i] = 1 - (next ? dry * (1 - taking) + drying * travel : dry)
      }
      // Smoke stays until the next flames are on their way.
      const before = at ? quarrel(rounds[at - 1]!) : 0,
        after = next ? quarrel(now) : 0
      const gold = golden(run.state)
      for (let i = 0; i < lamps; i++) {
        const age = has(after, i) && taking ? taking : has(before, i) ? (next ? 1 + travel : 1) : 0
        lamp.burst.set(i, age, wick(has(gold, i) ? 1 : 0) - 0.16)
      }
      const flying = travel > 0 && taking < 1
      for (let k = 0; k < runners; k++) {
        const line = lines[k >> 1]!,
          back = k & 1
        const from = back ? line.b : line.a
        const on = flying && has(now.burning, from)
        const s = travel
        const strength = on ? Math.min(1, 8 * s) * (1 - taking) : 0
        if (on) swing(along(line, back ? 1 - s : s, p), k >> 1, s, time, wind)
        fire.runner(k, p, strength)
        const f = fires.value[k >> 1]!
        if (back) f.setZ(s).setW(strength)
        else f.setX(s).setY(strength)
      }
      lamp.bowls(gold, run.state.lit)
      lamp.draw(gold, time, late)
      fire.flush()
    },
  }
}
