import * as T from 'three'
import { tailor } from '../../world/tailor'
import type { Visit } from '../../world/isles/stage'
import { blend, goat, stance, type Pose } from './goat'
import { balk, leap, turnTo, type Moment } from './leap'
import { beats, homeward, type Act, type Beat } from './phrase'
import { after, columns, home, rows, start, type Herd } from './rules'
import site from './layout.json' with { type: 'json' }

const { sin, max, sign, floor } = Math
const { smoothstep, clamp } = T.MathUtils
export const shelf = (i: number) => new T.Vector3(...(site.shelves[i] as [number, number, number]))
// Which way a goat looks when it has nothing better to do.
const facing = (goat: number, ledge: number) => {
  if (home[goat] === ledge) return ledge % columns === columns - 1 ? -1 : 1
  const x = ledge % columns
  return x < 2 ? 1 : x > 2 ? -1 : [1, -1, 1][goat]!
}
const turned = (goat: number, ledge: number) => facing(goat, ledge) * [1.02, 1.12, 0.94][goat]!

// Three characters. The proud one stands above it all, the greedy one is
// always eating, and the nervous one has already heard something.
const idle: Partial<Pose>[] = [
  { neck: 0.74, nod: 0.5, turn: 0.12, look: 0.2, ears: [-0.35, -0.2], slope: -0.03 },
  { neck: 1.95, nod: 1.05, turn: 0.35, look: 0.1, ears: [-0.25, 0.1], slope: 0.05, rise: -0.012, lids: 0.8 },
  { neck: 0.86, nod: 0.66, turn: -0.3, look: -0.45, ears: [0.1, -0.6], slope: 0.02, tail: 0.5 },
]
const licking: Partial<Pose> = {
  neck: 1.62,
  nod: 0.72,
  turn: 0.08,
  ears: [-0.1, -0.1],
  slope: 0.05,
  rise: -0.015,
  tail: 0.6,
  lids: 0.45,
}
const stand = (goat: number, listening: boolean): Pose['feet'] => {
  const s = [0.03, 0.045, 0.05][goat]!
  return listening
    ? [
        [0, 0, 0.015],
        [0, 0, 0.03],
        [0, 0, -0.045],
        [0, 0, 0.02],
      ]
    : [
        [0, 0, s],
        [0.004, 0, -s],
        [0, 0, -s * 1.3],
        [0, 0, s * 1.1],
      ]
}

// How a goat stands on its ledge while nothing happens to it.
export function rest(goat: number, h: Herd, time = 0): Pose {
  const listens = h.all || h.who === goat
  const ledge = h.at[goat]!
  const slow = time * [0.9, 1.1, 1.45][goat]!
  if (!listens) {
    const eats = home[goat] === ledge
    const p = stance({ ...(eats ? licking : idle[goat]), feet: stand(goat, false) })
    if (!time) return p
    // They chew, lick and look about, each in its own time.
    p.rise += 0.004 * sin(slow * 1.7)
    p.nod += eats ? 0.09 * sin(time * 5.2 + goat) * max(0, sin(slow * 0.8)) : 0.03 * sin(slow * 1.3)
    if (!eats && goat === 1) p.neck += 0.05 * sin(time * 3.6) * max(0, sin(slow * 0.7))
    if (!eats && goat !== 1) p.look += 0.35 * smoothstep(sin(slow * 0.43 + goat), 0.2, 0.5)
    const flick = max(0, sin(time * 9 + goat)) * smoothstep(sin(time * 0.61 + 2 * goat), 0.8, 0.95)
    p.ears = [p.ears[0] + 0.7 * flick, p.ears[1]]
    p.tail += 0.5 * max(0, sin(time * 11)) * smoothstep(sin(time * 0.47 + goat), 0.85, 0.97)
    p.lids *= 1 - smoothstep(sin(time * 0.93 + 1.7 * goat), 0.985, 0.995)
    return p
  }
  // Head up, both ears towards the stones, nothing moves. If the next call is
  // meant the other way round, it listens over its shoulder.
  const aside = -turned(goat, ledge)
  const back = h.back ? -sign(aside) * 0.75 : 0
  return stance({
    neck: 0.34,
    nod: 0.32,
    turn: h.back ? back : aside * 0.55,
    look: h.back ? back : aside * 0.3,
    tilt: h.back ? 0.16 * sign(back) : 0,
    ears: h.back ? [0.4, 1] : [1, 1],
    slope: -0.045,
    rise: 0.004 + (time ? 0.003 * sin(time * 2.1) : 0),
    tail: 1.1,
    feet: stand(goat, true),
    lids: time ? 1 - smoothstep(sin(time * 0.71 + goat), 0.99, 0.997) : 1,
  })
}
const calm = new T.Vector3()
const place = (goat: number, h: Herd, time: number) => ({
  at: shelf(h.at[goat]!),
  yaw: turned(goat, h.at[goat]!),
  pose: rest(goat, h, time),
  rush: calm,
})

// Everything a goat does between two phrases, at any second of the way.
export function moment(goat: number, plan: Beat[], from: string, to: string, t: number, time = 0): Moment {
  if (!to && from) {
    const h = after(from)
    const { path, hop } = homeward(h.at)[goat]!
    const begin = place(goat, h, time)
    const at = { ...after(''), at: start }
    const last = place(goat, at, time)
    if (path.length < 2) {
      const f = smoothstep(t, 0, 0.4)
      return { ...last, pose: blend(begin.pose, last.pose, f) }
    }
    const i = clamp(floor(t / hop), 0, path.length - 2)
    const mid = (k: number) => {
      const ends = k === 0 ? begin : k === path.length - 1 ? last : undefined
      const next = path[Math.min(k + 1, path.length - 1)]!,
        here = path[k]!
      const course = sign((next % columns) - (here % columns)) || 1
      return ends ?? { at: shelf(here), yaw: course * 1.2, pose: stance({ neck: 0.8, nod: 0.5 }) }
    }
    // On the trot they do not stop to gather themselves.
    const f = clamp(t / hop - i, 0, 1)
    return leap(0.14 + f * (i === path.length - 2 ? 0.86 : 0.68), mid(i), mid(i + 1))
  }
  if (!plan.length) return place(goat, after(to), time)
  let done = 0
  while (done < plan.length - 1 && t >= plan[done + 1]!.act) done++
  const beat = plan[done]!
  const a = place(goat, beat.before, time),
    b = place(goat, beat.after, time)
  const step = beat.steps.find((s) => s.goat === goat)
  const share = (s: Act) => clamp((t - s.begin) / (s.done - s.begin), 0, 1)
  if (step && t >= step.begin) {
    const f = share(step)
    if (!('balks' in step)) return leap(f, a, b)
    const way = beat.stone === 2 ? 'x' : 'y'
    const back = beat.before.back ? -1 : 1
    const m = balk(f, a, { x: way === 'x' ? back : 0, y: way === 'y' ? back : 0 })
    if (f > 0.93) m.pose = blend(m.pose, b.pose, (f - 0.93) / 0.07)
    return m
  }
  // The ears are up before the wind arrives.
  const hears = beat.ears.includes(goat) ? smoothstep(t, beat.voice + 0.06, beat.act) : 0
  // Whoever still has to wait for its turn keeps listening.
  const turn = step || t < beat.act ? 0 : smoothstep(t, beat.act, Math.min(beat.end, beat.act + 0.4))
  const pose = blend(a.pose, b.pose, turn)
  if (hears && (step || t < beat.act)) {
    pose.ears = [pose.ears[0] + (1 - pose.ears[0]) * hears, pose.ears[1] + (1 - pose.ears[1]) * hears]
    pose.nod -= 0.12 * hears
  }
  // Someone wants to stand where another already stands. The other one has an
  // opinion about that.
  for (const s of beat.steps)
    if ('balks' in s && t >= s.begin && t < s.done) {
      const spot = wanted(beat, s.goat)
      // Where this one stands now, before or after its own turn.
      const here = step && t < step.begin ? a : b
      if (spot !== null && (here === a ? beat.before : beat.after).at[goat] === spot) {
        const f = share(s)
        const glare = smoothstep(f, 0.2, 0.32) * (1 - smoothstep(f, 0.6, 0.78))
        const at = shelf(beat.after.at[s.goat]!),
          own = shelf(spot)
        const aim = Math.atan2(at.x - own.x, Math.abs(at.x - own.x) > 1 ? 0.5 : 2.2)
        pose.neck += (1.0 - pose.neck) * glare
        pose.nod += (1.25 - pose.nod) * glare
        pose.turn *= 1 - glare
        pose.look *= 1 - glare
        return { ...here, yaw: turnTo(here.yaw, aim, glare), pose }
      }
    }
  return { at: a.at, yaw: turnTo(a.yaw, b.yaw, turn), pose, rush: calm }
}
// The ledge a refused call asked for, or null if there is only air or rock.
export function wanted(beat: Beat, goat: number) {
  const from = beat.after.at[goat]!,
    way = beat.before.back ? -1 : 1
  const x = (from % columns) + (beat.stone === 2 ? way : 0),
    y = floor(from / columns) + (beat.stone === 1 ? way : 0)
  return x >= 0 && x < columns && y >= 0 && y < rows ? x + y * columns : null
}

export function herd(v: Visit) {
  const cut = tailor()
  const goats = site.herd.map((_, i) => {
    const g = goat(v.parts, cut, i)
    v.world.root.add(g.root)
    return g
  })
  let plan: Beat[] = [],
    known = '',
    now = 0
  // Someone has touched a goat, or the salt that it is so fond of.
  const nudges = goats.map(() => ({ since: -9, aim: 0 }))
  return {
    goats,
    cut,
    nudge(goat: number, salt: T.Vector3 | null) {
      const { position, rotation } = goats[goat]!.root
      const way = salt ? salt.clone().sub(position) : new T.Vector3(0, 0, 1)
      // Straight up or down is not a direction, so then it looks to the front.
      const course = Math.abs(way.x) > 0.5 ? Math.atan2(way.x, 0.5) : 0
      const d = course - rotation.y
      nudges[goat] = { since: now, aim: clamp(Math.atan2(sin(d), Math.cos(d)), -1.15, 1.15) }
    },
    // "joy" is the time since all three arrived.
    draw(from: string, to: string, t: number, time: number, joy: number) {
      now = time
      const key = from + '>' + to
      if (key !== known) {
        known = key
        plan = beats(from, to)
      }
      goats.forEach((g, i) => {
        const m = moment(i, plan, from, to, t, v.world.still ? 0 : time + 1)
        // For a while they look up from the salt: who is that coming out there?
        const look = smoothstep(joy, 1.6 + 0.3 * i, 2.3 + 0.3 * i) * (1 - smoothstep(joy, 9.2, 10.2))
        if (look && !v.world.still) {
          const call =
            Math.max(0, sin((joy - 2.9 - 0.7 * i) * 5)) * (joy > 2.9 + 0.7 * i && joy < 3.5 + 0.7 * i ? 1 : 0)
          const down = stance({
            neck: 0.95,
            nod: 0.62 - 0.35 * call,
            look: -0.7 * sign(m.yaw),
            ears: [0.9, 0.9],
            tail: 1.6,
          })
          m.pose = blend(m.pose, { ...down, feet: m.pose.feet }, look)
        }
        const { since, aim } = nudges[i]!,
          ago = time - since
        if (ago < 1.7 && !plan.length && !v.world.still) {
          const w = smoothstep(ago, 0, 0.16) * (1 - smoothstep(ago, 1.15, 1.7))
          const cry = max(0, sin(ago * 19)) * (1 - smoothstep(ago, 0.5, 0.75))
          const answer = stance({
            neck: 0.42,
            nod: 0.36 - 0.16 * cry,
            turn: 0.5 * aim,
            look: 0.55 * aim,
            ears: [0.7 - 0.5 * cry, 0.7],
            tail: 1.5 + 0.4 * sin(ago * 21),
          })
          m.pose = blend(m.pose, { ...answer, feet: m.pose.feet }, w)
        }
        g.root.position.copy(m.at)
        g.root.rotation.y = m.yaw
        g.rush.copy(m.rush)
        g.draw(m.pose)
      })
    },
  }
}
