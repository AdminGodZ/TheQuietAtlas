import * as T from 'three'
import { action } from '../../world/craft'
import { journey } from '../../world/isles/travel'
import type { Visit } from '../../world/isles/stage'
import { ground, spots } from './ground'
import { hedges } from './gates'
import { shiver, wide } from './hawthorn'
import {
  back,
  beat,
  beats,
  burrow,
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
  signs,
  stones,
  summit,
  trails,
  unpack,
  type Nights,
} from './rules'
import { lit } from './signs'
import { seatTop } from './stones'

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
  dawn: () => 2.7,
  recall: (from) => 0.7 + 0.14 * beat(from),
}
// The night stays over for a moment, in case the player wants the last beat back.
const pause = 1.7

export interface Moment {
  s: Nights
  hour: number
  // Hours that have just rushed by, for the trails of the stars.
  rush: number
}

// Turns the rules into one continuous hour. Whatever moves on the hill follows it.
export function night(v: Visit, root: T.Group) {
  const trip = journey<Nights>(
    v,
    { initial, pack, unpack, complete },
    (from, to) => spans[turn(from, to)](from),
    () => (rest = 0),
  )
  let rest = 0
  const alarm = new Float32Array(hedges.length)

  // Wide places to point at, around whatever stands there.
  const pick = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  const ball = new T.SphereGeometry(0.95, 12, 8)
  spots.forEach(([x, z], i) => {
    const name =
      i === burrow
        ? 'Burrow'
        : i === summit
          ? 'Hilltop'
          : stones.includes(i)
            ? signs[stones.indexOf(i)] + ' stone'
            : 'Clearing'
    const o = action(new T.Mesh(ball, pick), 'place-' + i, name)
    o.name = 'Pick volume'
    o.scale.y = 0.7
    o.position.set(x, ground(x, z) + (stones.includes(i) ? seatTop : 0) + 0.3, z)
    root.add(o)
  })

  function go(to: number) {
    const s = trip.state,
      at = run(s).at(-1)!
    if (trip.change(hop(s, to))) return
    // The way is there, but its hedge is shut.
    const shut = hedges.findIndex(({ trail }) => {
      const [a, b] = trails[trail]!
      return (a === at && b === to) || (b === at && a === to)
    })
    if (shut >= 0) alarm[shut] = 1
  }
  function moment(): Moment {
    const { from, to, progress } = trip
    if (progress >= 1) return { s: to, hour: beat(to), rush: 0 }
    const kind = turn(from, to),
      f = smoothstep(progress, 0, 1)
    // Whenever time moves, the stars draw it.
    const flow = Math.sin(Math.PI * progress) ** 2
    if (kind === 'hop') return { s: to, hour: beat(from) + progress, rush: 0.9 * flow }
    if (kind === 'back') return { s: from, hour: beat(from) - f, rush: -0.9 * flow }
    // Everything runs back to the evening, slowly at first, then in a rush.
    return { s: from, hour: beat(from) * (1 - f), rush: -1.6 * flow }
  }
  return {
    moment,
    get state() {
      return trip.state
    },
    reset(text: string) {
      trip.reset(text)
      rest = 0
      alarm.fill(0)
    },
    settle: () => trip.settle(),
    tick(dt: number) {
      trip.tick(dt)
      for (let i = 0; i < alarm.length; i++) alarm[i] = Math.max(0, alarm[i]! - dt * 1.7)
      if (!trip.ready() || !over(trip.state) || trip.state.length >= hares) return
      rest += dt
      if (rest > pause) trip.change(dawn(trip.state))
    },
    // How far each hedge stands open, and how brightly its sign shines.
    open({ s, hour }: Moment) {
      const k = Math.min(beats, Math.floor(hour + 1e-6)),
        f = clamp(hour - k, 0, 1)
      const now = held(s, k),
        then = held(s, k + 1)
      // Whoever leaves lets the others through first.
      now.forEach((yes, i) => (lit.value[i] = lerp(+yes, +then[i]!, smoothstep(f, 0.62, 0.98))))
      hedges.forEach(({ sign }, i) => {
        wide.value[i] = lit.value[sign]!
        shiver.value[i] = smoothstep(alarm[i]!, 0, 0.7)
      })
    },
    hit(key: string) {
      const s = trip.state,
        [what, number] = [key.replace(/-\d+$/, ''), Number(key.match(/\d+$/)?.[0] ?? -1)]
      if (what === 'hop' || what === 'place') return go(number)
      if (what === 'hare' && number === s.length - 1) return go(run(s).at(-1)!)
      if (what === 'gate') {
        const [a, b] = trails[hedges[number]!.trail]!,
          at = run(s).at(-1)!
        if (at === a || at === b) go(at === a ? b : a)
        else alarm[number] = 1
        return
      }
      if (what === 'back') trip.change(back(s))
      if (what === 'recall') trip.change(recall(s, number))
      if (what === 'dawn' || (what === 'moon' && over(s))) trip.change(dawn(s))
    },
  }
}
