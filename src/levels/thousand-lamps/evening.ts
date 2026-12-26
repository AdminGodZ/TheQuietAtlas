import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import { glide, journey, phase } from '../../world/isles/travel'
import { glow } from './dusk'
import { wick, type bowls } from './bowls'
import { runners, type flames } from './flames'
import { along, lines, places, swing } from './plan'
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
import type { sparks } from './sparks'
import { fires } from './strings'

// One gong, in seconds: the stroke, the run along the strings, the moment when
// everything catches, and a breath before the next.
export const beat = { stroke: 0.4, leave: 0.5, arrive: 1.7, settled: 2, breath: 2.4, verdict: 2.6 }
// Somebody hops up to a lamp, does something there, and is gone again.
export const errand = { act: 0.86, length: 1.7 }
export interface Errand {
  lamp: number
  helper: number
  start: number
  pace: number
  side: number
  // The kind of bowl that is brought and taken. With a jug there is neither.
  brings?: number
  takes?: number
}
const tidied = 1.85,
  kindled = 1.3,
  crew = 11

const has = (mask: number, i: number) => (mask & (1 << i)) !== 0
const all = Array.from({ length: lamps }, (_, i) => i)
// The lamps where two flames or more arrive with the next gong.
function quarrel({ burning, empty }: Round) {
  let once = 0,
    more = 0
  for (const i of all)
    if (has(burning, i)) {
      more |= once & near[i]!
      once |= near[i]!
    }
  return more & ~burning & ~empty
}
// Whoever comes stands on the side where there is more room.
const side = (i: number) => (places[i]!.x > 0.6 ? -1 : 1)
function pours(empty: number): Errand[] {
  return all
    .filter((i) => has(empty, i))
    .slice(0, crew)
    .map((lamp, k) => ({ lamp, helper: k, start: 0.024 * k, pace: 1.38, side: side(lamp) }))
}
// The golden bowls of the last evening go to the places of the next. What is
// left over is carried away, and clay takes its place.
function removal(before: number, after: number): Errand[] {
  const from = all.filter((i) => has(before & ~after, i)),
    to = all.filter((i) => has(after & ~before, i))
  const start = (k: number) => 0.7 * ((k * 0.618) % 1)
  return [
    ...from.map((lamp, k) => ({ lamp, start: start(k), brings: 0, takes: 1, helper: k })),
    ...to.map((lamp, k) => ({ lamp, start: 2 + start(k), brings: 1, takes: 0, helper: k })),
  ].map((e) => ({ ...e, pace: 1, side: side(e.lamp) }))
}
const moved = 2 + 0.7 + errand.length

type Stage = 'still' | 'bare' | 'round' | 'tidy' | 'move'
export function evening(
  v: Visit,
  lamp: ReturnType<typeof bowls>,
  fire: ReturnType<typeof flames>,
  spark: ReturnType<typeof sparks>,
  play: Song['play'],
) {
  const run = journey<Dusk>(v, { initial, pack, unpack, complete }, () => 0)
  let rounds: Round[] = [],
    // Which round of them the mountain shows, and the time since it began.
    at = 0,
    clock = 0,
    stage: Stage = 'still',
    rate = 1,
    errands: Errand[] = [],
    gold = 0
  // What was seen a moment ago, for everything that changes softly.
  const p = new T.Vector3()
  const start = () => ({ burning: run.state.lit, empty: 0 })
  const shown = () => rounds[at] ?? start()
  const last = () => at === rounds.length - 1
  function rest(next: Stage = 'still') {
    stage = next
    clock = 0
    rate = 1
  }
  function forget() {
    rounds = []
    at = 0
    errands = []
  }
  function finish() {
    rest()
    if (works(run.state)) {
      const before = golden(run.state)
      run.change(ring(run.state))
      forget()
      gold = golden(run.state)
      if (complete(run.state)) return
      play('answer')
      if (!v.world.still) {
        errands = removal(before, gold)
        rest('move')
      }
      // Whatever burned goes out, the empty ones are filled, and the lamps lit by hand burn again.
    } else if (!v.world.still) {
      errands = pours(rounds.at(-1)!.empty)
      rest('tidy')
    }
  }
  function settle() {
    if (stage === 'move' || stage === 'bare') rest()
    if (stage === 'tidy') {
      rest()
      at = 0
    }
    if (stage === 'round') {
      at = rounds.length - 1
      finish()
    }
    if (!stage || stage === 'still') errands = []
  }
  // Which kind of bowl stands on a pillar while they are carried about.
  function kind(i: number) {
    let now = has(gold, i) ? 1 : 0
    if (stage !== 'move') return now
    for (const e of errands) {
      if (e.lamp !== i) continue
      const t = clock - e.start
      now = t < errand.act - 0.24 ? e.takes! : t < errand.act + 0.24 ? -1 : e.brings!
    }
    return now
  }
  // Everything that can be heard during a round happens at one of these moments.
  function sounds(before: number) {
    const passed = (t: number) => before < t && clock >= t
    if (stage === 'round' && last()) return
    if ((stage === 'round' || stage === 'bare') && passed(beat.stroke)) {
      play('strike', 1 + at)
      v.gust(0.75)
    }
    if (stage === 'round') {
      const next = rounds[at + 1]!
      const count = all.filter((i) => has(next.burning, i)).length
      if (passed(beat.leave)) play('spark')
      if (passed(beat.arrive - 0.06) && count) play('ignition', count)
      if (passed(beat.arrive) && quarrel(shown())) play('steam')
      if (passed(beat.settled)) play('chime')
    }
    if (stage === 'tidy') {
      if (passed(0.12)) play('foot')
      if (passed(0.6) && errands.length) play('splash')
      if (passed(kindled)) play('lamp')
    }
    if (stage === 'move') for (const e of errands) if (passed(e.start + errand.act)) play('brass', e.brings)
  }
  const power = new Float32Array(lamps),
    fill = new Float32Array(lamps)
  // What each lamp should look like now.
  function aim() {
    const now = shown(),
      next = stage === 'round' ? rounds[at + 1] : undefined
    const run_ = next ? phase(clock, beat.leave, beat.arrive) : 0,
      taking = next ? phase(clock, beat.arrive, beat.arrive + 0.16) : 0,
      rolling = next ? phase(clock, beat.arrive - 0.25, beat.settled) : 0
    for (const i of all) {
      const before = has(now.burning, i) ? 1 : 0,
        dry = has(now.empty, i) ? 1 : 0
      if (stage === 'tidy') {
        const mine = errands.find((e) => e.lamp === i)
        const t = mine ? mine.start + errand.act / mine.pace : 0.5
        power[i] = Math.max(
          before * (1 - phase(clock, 0, 0.35)),
          has(run.state.lit, i) ? phase(clock, kindled, kindled + 0.3) : 0,
        )
        fill[i] = 1 - dry * (1 - phase(clock, t - 0.1, t + 0.2))
        lamp.flare[i] = 0
        continue
      }
      const after = next && has(next.burning, i) ? 1 : 0,
        drying = next && has(next.empty, i) ? 1 : 0
      // The old fire sinks while its flames are on their way.
      const old = next ? before * (1 - 0.62 * run_) * (1 - rolling) : before
      power[i] = Math.max(old, after * taking)
      const age = clock - beat.arrive
      lamp.flare[i] = after && age > 0 ? Math.min(1, age * 14) * Math.exp(-age * 4.5) : 0
      fill[i] = 1 - (next ? dry * (1 - rolling) + drying * rolling : dry)
    }
  }
  const won = (t: number, i: number) => phase(t, 0.2 + places[i]!.y * 0.15, 0.7 + places[i]!.y * 0.15)
  return {
    run,
    get state() {
      return run.state
    },
    get stage() {
      return stage
    },
    get clock() {
      return clock
    },
    get errands() {
      return errands
    },
    // The gongs struck so far, for the bells on the frame.
    get struck() {
      return at + (stage === 'round' && !last() && clock > beat.stroke ? 1 : 0)
    },
    get gongs() {
      return evenings[Math.min(run.state.evening, evenings.length - 1)]!.gongs
    },
    // Seconds since the last stroke, or a long time.
    get since() {
      if (stage === 'bare') return clock - beat.stroke
      if (stage !== 'round') return 99
      return clock - beat.stroke + (last() || (at && clock < beat.stroke) ? beat.breath : 0)
    },
    // Is the mallet on its way, and how long until or since it lands?
    get swing() {
      return stage === 'bare' || (stage === 'round' && !last()) ? clock - beat.stroke : undefined
    },
    reset(text: string) {
      run.reset(text)
      forget()
      rest()
      gold = golden(run.state)
      aim()
      lamp.power.set(power)
      lamp.fill.set(fill)
    },
    settle,
    tap(i: number) {
      if (stage === 'round' || complete(run.state)) return false
      forget()
      rest()
      const on = !has(run.state.lit, i)
      play(on ? 'lamp' : 'cloth')
      return run.change(light(run.state, i))
    },
    strike() {
      if (complete(run.state)) return play('strike', 1)
      // Whoever cannot wait strikes again, and the evening goes faster.
      if (stage === 'round') {
        if (at || clock > beat.settled) rate = 2.6
        return
      }
      forget()
      if (!run.state.lit) return v.world.still ? play('strike', 1) : rest('bare')
      rounds = night(run.state)
      rest('round')
      if (v.world.still) {
        play('strike', 1)
        settle()
        v.world.invalidate(true)
      }
    },
    // The prayer wheel turns through the rounds of the last try.
    turn(by: number) {
      play('turn')
      if (stage === 'tidy') settle()
      if (stage !== 'still' || !rounds.length) return
      at = (at + by + rounds.length) % rounds.length
      v.world.invalidate(true)
    },
    tick(dt: number) {
      run.tick(dt)
      const before = clock
      if (stage !== 'still') {
        clock += dt * rate
        sounds(before)
      }
      if (stage === 'round') {
        if (last()) {
          if (clock > beat.verdict) finish()
        } else if (clock > beat.breath) {
          at++
          clock -= beat.breath
        }
      } else if (stage === 'bare' && clock > 2.2) rest()
      else if (stage === 'tidy' && clock > tidied) settle()
      else if (stage === 'move' && clock > moved) settle()
      aim()
      // Outside the rounds everything follows softly.
      const soft = stage === 'still' || stage === 'bare' || (stage === 'round' && clock < beat.stroke)
      const f = soft ? 1 - Math.exp(-dt * 11) : 1
      for (const i of all) {
        lamp.power[i]! += (power[i]! - lamp.power[i]!) * f
        lamp.fill[i]! += (fill[i]! - lamp.fill[i]!) * f
      }
    },
    draw(time: number, wind: number, late: number) {
      if (v.world.still) {
        aim()
        lamp.power.set(power)
        lamp.fill.set(fill)
      }
      if (complete(run.state)) {
        const t = v.world.still ? 99 : v.celebration
        for (const i of all) lamp.power[i] = Math.max(lamp.power[i]!, won(t, i))
      }
      const now = shown(),
        next = stage === 'round' ? rounds[at + 1] : undefined
      for (const i of all) lamp.kind[i] = kind(i)
      const travel = next ? T.MathUtils.clamp((clock - beat.leave) / (beat.arrive - beat.leave), 0, 1) : 0
      const s = T.MathUtils.lerp(travel, glide(travel), 0.3)
      const taking = next ? phase(clock, beat.arrive, beat.arrive + 0.55) : 0
      // Smoke stays until the next flames are on their way.
      const old = at ? quarrel(rounds[at - 1]!) : 0,
        fresh = next ? quarrel(now) : 0
      const thin = stage === 'tidy' ? phase(clock, 0, 0.7) : travel
      for (const i of all) {
        const age = has(fresh, i) && taking ? taking : has(old, i) ? 1 + thin : 0
        lamp.burst.set(i, age, wick(Math.max(0, lamp.kind[i]!)) - 0.16)
        spark.pop(
          i,
          next ? clock - beat.arrive : -1,
          has(fresh, i) ? 2 : next && has(next.burning, i) ? 1 : 0,
          wick(Math.max(0, lamp.kind[i]!)),
        )
      }
      lamp.bowls(run.state.lit)
      lamp.draw(time, late)
      const over = next ? 1 - phase(clock, beat.arrive, beat.arrive + 0.14) : 0
      // Lamps that are dark lend their light to the flames on the strings.
      const free = all.filter((i) => lamp.power[i]! < 0.01)
      for (let k = 0; k < runners; k++) {
        const line = lines[k >> 1]!,
          back = k & 1
        const on = travel > 0 && over > 0 && has(now.burning, back ? line.b : line.a)
        const strength = on ? Math.min(1, 9 * s) * over : 0
        if (on) {
          swing(along(line, back ? 1 - s : s, p), k >> 1, s, time, wind)
          // It climbs from flag to flag and licks at each of them from below.
          p.y -= 0.32 - 0.07 * Math.abs(Math.sin((Math.PI * s * line.length) / 0.45))
          const spare = free.pop()
          if (spare !== undefined)
            glow.value[spare]!.set(p.x, p.y + 0.3, p.z + 0.12, strength * (0.3 + 0.3 * late))
        }
        fire.runner(k, p, strength)
        const f = fires.value[k >> 1]!
        if (back) f.setZ(s).setW(strength)
        else f.setX(s).setY(strength)
        spark.run(k, on || (travel === 1 && taking < 1 && has(now.burning, back ? line.b : line.a)))
      }
      spark.time(clock)
      fire.flush()
    },
  }
}
