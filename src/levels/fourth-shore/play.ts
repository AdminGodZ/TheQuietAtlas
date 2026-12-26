import { clamp } from '../../world/motion.ts'
import * as rules from './rules.ts'
import type { Shore } from './rules.ts'
import type { Three } from './space.ts'
import { recall, remember } from './trail.ts'

// What the traveller does, one move after the other. A decision counts and is
// saved the moment it is made; this list only plays it. Every move is a short film
// that is told by its share, from nothing to one, so taking it back is the same
// film run backwards.
export interface Move {
  kind: 'walk' | 'push' | 'bump' | 'turn' | 'cross' | 'end'
  from: Shore
  to: Shore
  // Seconds.
  span: number
  back?: boolean
  // The cells of a walk.
  path?: readonly number[]
  // Which lantern is pushed, where it was, and where it comes to rest.
  pushed?: number
  met?: number
  over?: number
  // A turn: which way, and how much of it a hand has done already.
  way?: 0 | 1
  lead?: number
  // Against what somebody ran: the middle of that cell, and in which direction.
  against?: Three
  heading?: Three
}
export interface Pose {
  act: number
  view: number
  // The slice goes through the pivot. The traveller may be on its way from there.
  pivot: Three
  at: Three
  turning: 0 | 1
  angle: number
  lanterns: Three[]
  // In which direction of the body it looks, if a move says so.
  heading?: Three
  // Cells it has walked, how hard it leans into something, how far it is rolled
  // up, and how many times the ball has turned.
  walked: number
  effort: number
  curl: number
  spin: number
  bow: number
  // How far the court has sunk into the gravel to make room for the next one.
  sunk: number
  sliding: boolean
  struck?: { at: Three; power: number; lantern: number }
}
export const middle = (c: number) => [0, 1, 2].map((axis) => rules.along(c, axis) + 0.5) as Three
const mix = (a: Three, b: Three, k: number) => a.map((v, i) => v + (b[i]! - v) * k) as Three
const less = (a: Three, b: Three) => a.map((v, i) => v - b[i]!) as Three
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

// Four courts, one after the other. Once all are done, the last one is still
// there, with every lantern on its seal.
export function shown(s: Shore, stood?: number): Shore {
  if (!rules.complete(s)) return s
  const act = rules.acts.length - 1
  const { seals, walls, start } = rules.acts[act]!
  const at = stood ?? [start, ...walls.keys()].find((c) => !walls[c] && !seals.includes(c))!
  return { act, view: s.view, lanterns: seals, at }
}
export function rest(s: Shore): Pose {
  const { act, view, at, lanterns } = shown(s)
  return {
    act,
    view,
    pivot: middle(at),
    at: middle(at),
    turning: 0,
    angle: 0,
    lanterns: lanterns.map(middle),
    walked: 0,
    effort: 0,
    curl: 0,
    spin: 0,
    bow: 0,
    sunk: 0,
    sliding: false,
  }
}

// Evenly along a path, with a soft start and a soft end.
function stride(p: number, steps: number) {
  const r = Math.min(0.5, 0.4 / steps)
  const whole = 1 - r
  if (p < r) return (steps * p * p) / (2 * r * whole)
  if (p > 1 - r) return steps - (steps * (1 - p) ** 2) / (2 * r * whole)
  return (steps * (p - r / 2)) / whole
}

// A push: run up to the lantern, lean into it with the whole weight, and let the
// heavy stone glide on for the rest of the way.
const reach = 0.27,
  meets = 0.26,
  parts = 0.62
export const push = {
  meets,
  parts,
  walker(p: number) {
    if (p < meets) return reach * smooth(0, meets, p)
    if (p < parts) return reach + 0.55 * ((p - meets) / (parts - meets)) ** 1.6
    return 1 - (0.45 - reach) * (1 - (p - parts) / (1 - parts)) ** 4.6
  },
  stone(p: number) {
    if (p < meets) return 0
    if (p < parts) return 0.55 * ((p - meets) / (parts - meets)) ** 1.6
    return 1 - 0.45 * (1 - (p - parts) / (1 - parts)) ** 2
  },
}
// When the acts change, in seconds.
export const crossing = { push: 0.6, bloom: 1.35, sink: 2.15, roll: 3.0, rise: 3.95, whole: 4.05 }

function pushing(m: Move, p: number, pose: Pose) {
  const a = middle(m.from.at),
    b = middle(m.met!)
  pose.heading = less(b, a)
  pose.at = mix(a, b, push.walker(p))
  pose.walked = push.walker(p)
  pose.effort = smooth(0.06, meets, p) * (1 - smooth(parts, 0.95, p))
  pose.lanterns[m.pushed!] = mix(b, middle(m.over!), push.stone(p))
}

// The picture a move shows at a share of its time.
export function film(m: Move, p: number): Pose {
  const pose = rest(m.from)
  switch (m.kind) {
    case 'walk': {
      const path = m.path!
      const d = stride(p, path.length - 1)
      const i = Math.min(Math.floor(d), path.length - 2)
      const a = middle(path[i]!),
        b = middle(path[i + 1]!)
      pose.at = mix(a, b, d - i)
      pose.heading = less(b, a)
      pose.walked = d
      break
    }
    case 'push':
    case 'end':
      pushing(m, p, pose)
      break
    case 'turn': {
      const lead = m.lead ?? 0
      pose.turning = m.way!
      // After a hand it only has to run out.
      const k = lead ? 1 - (1 - p) ** 2.4 : smooth(0, 1, p) * 0.6 + 0.4 * smooth(0, 1, smooth(0, 1, p))
      pose.angle = (Math.PI / 2) * clamp(lead + (1 - lead) * k, 0, 1)
      break
    }
    case 'bump': {
      // It runs into it, rolls up, rocks and opens again.
      const lantern = m.pushed ?? -1
      const near = lantern < 0 ? 0.11 : reach
      const hit = 0.17
      const out = p < hit ? smooth(0, hit, p) : 1 - smooth(hit, 0.6, p)
      pose.heading = m.heading
      pose.at = mix(pose.at, m.heading!.map((v, i) => v + pose.at[i]!) as Three, near * out)
      pose.walked = near * out
      pose.curl = smooth(hit - 0.02, hit + 0.1, p) * (1 - smooth(0.7, 0.9, p))
      const free = clamp((p - hit) / 0.6, 0, 1)
      pose.spin = -0.16 * Math.sin(free * 11) * (1 - free) ** 1.6
      const power = p < hit ? 0 : (1 - clamp((p - hit) / 0.7, 0, 1)) ** 1.5
      pose.struck = { at: m.against!, power, lantern }
      break
    }
    case 'cross': {
      const t = p * crossing.whole
      if (t < crossing.bloom || t < crossing.sink) {
        pushing(m, clamp(t / crossing.push, 0, 1), pose)
        pose.bow = smooth(crossing.push, crossing.push + 0.3, t) * (1 - smooth(1.1, crossing.bloom, t))
        pose.sunk = smooth(crossing.bloom, crossing.sink, t)
        pose.curl = smooth(crossing.sink - 0.35, crossing.sink, t)
        pose.pivot = middle(m.met!)
        break
      }
      const next = rest(m.to)
      const from = middle(m.met!)
      const u = smooth(crossing.sink, crossing.roll, t)
      next.at = mix(from, next.at, u)
      next.pivot = next.at
      next.sliding = t < crossing.roll
      next.walked = 0
      const way = less(middle(m.to.at), from)
      next.heading = way
      next.spin = (u * Math.hypot(...way) * 2) / 3.93
      next.curl = 1 - smooth(crossing.roll, crossing.roll + 0.3, t)
      next.sunk = 1 - smooth(crossing.roll - 0.1, crossing.rise, t)
      return next
    }
  }
  return pose
}

const spans = { walk: 0.17, push: 0.6, bump: 0.9, turn: 1.7, cross: crossing.whole, end: 0.7 }
const undone = { walk: 0.045, push: 0.2, bump: 0.1, turn: 0.42, cross: 0.8, end: 0.2 }

// A step along the picture that leads somewhere: a walk, or a push.
export function stepping(s: Shore, across: 0 | 1, way: 1 | -1): Move | undefined {
  const next = rules.go(s, across, way)
  if (next === s) return
  const axis = rules.views[s.view]![across]
  const met = rules.beside(s.at, axis, way)
  const pushed = s.lanterns.indexOf(met)
  if (pushed < 0) return { kind: 'walk', from: s, to: next, span: spans.walk + 0.07, path: [s.at, met] }
  const over = rules.beside(met, axis, way)
  const kind = rules.complete(next) ? 'end' : next.act !== s.act ? 'cross' : 'push'
  return { kind, from: s, to: next, span: spans[kind], pushed, met, over }
}
export function walking(s: Shore, to: number): Move | undefined {
  const path = rules.route(s, to)
  if (path.length < 2) return
  return { kind: 'walk', from: s, to: rules.walk(s, to), span: 0.1 + spans.walk * (path.length - 1), path }
}
export function turned(s: Shore, way: 0 | 1, lead = 0): Move {
  const span = 0.35 + (1 - lead) * (spans.turn - 0.35)
  return { kind: 'turn', from: s, to: rules.turn(s, way), span, way, lead }
}
// The court starts over.
export function afresh(s: Shore): Move {
  const to = rules.unpack(rules.restart(rules.pack(s)))
  return { kind: 'cross', from: s, to, span: 0.8, met: s.at, over: s.at }
}

export function play(hooks: {
  still: () => boolean
  save: (s: Shore) => void
  // Something begins, and something reaches a share of its time.
  starts: (m: Move) => void
  passes: (m: Move, from: number, to: number) => void
}) {
  let state = rules.initial()
  let past: Move[] = []
  // Where it stands once everything is done.
  let stood: number | undefined
  let queue: (Move & { time: number })[] = []

  function run(m: Move) {
    if (hooks.still()) return hooks.starts(m)
    // Somebody faster than the pangolin does not have to wait for its pauses.
    if (queue[0]?.kind === 'bump') queue.shift()
    queue.push({ ...m, time: 0 })
    if (queue.length === 1) hooks.starts(m)
  }
  function save() {
    hooks.save(state)
    remember(past, state)
  }
  function make(m: Move) {
    state = m.to
    past.push(m)
    run(m)
    save()
  }
  function bump(way: Three, against: number[], pushed?: number) {
    const span = spans.bump
    const at = against.map((v) => clamp(v, -0.35, rules.size + 0.35)) as Three
    run({ kind: 'bump', from: state, to: state, span, heading: way, against: at, pushed })
  }

  const game = {
    get state() {
      return state
    },
    // The last court, as it stands at the end.
    get finished() {
      return shown(state, stood)
    },
    get past() {
      return past.length
    },
    get waiting() {
      return queue.length
    },
    get kind() {
      return queue[0]?.kind
    },
    reset(text: string) {
      const next = rules.unpack(text)
      // Starting the court over can be taken back like any other step.
      const again = past.length > 0 && next !== state && rules.restart(rules.pack(state)) === text
      if (!again) past = recall(text)
      else if (rules.pack(state) !== text) {
        past.push(afresh(state))
        remember(past, next)
      }
      queue = []
      state = next
      stood = undefined
    },
    // One step along the picture: 0 across, 1 into it. It walks, pushes, or runs
    // into whatever is in the way.
    step(across: 0 | 1, way: 1 | -1) {
      if (rules.complete(state) || queue.length > 11) return
      const m = stepping(state, across, way)
      if (m) {
        if (m.kind === 'end') stood = m.met
        return make(m)
      }
      const s = state
      const axis = rules.views[s.view]![across]
      const heading = [0, 1, 2].map((i) => (i === axis ? way : 0)) as Three
      const pushed = s.lanterns.indexOf(rules.beside(s.at, axis, way))
      const far = pushed < 0 ? 1 : 2
      bump(
        heading,
        middle(s.at).map((v, i) => v + heading[i]! * far),
        pushed < 0 ? undefined : pushed,
      )
    },
    walk(to: number) {
      const m = walking(state, to)
      if (!m || queue.length > 11) return false
      make(m)
      return true
    },
    turn(way: 0 | 1, lead = 0) {
      if (rules.complete(state) || queue.length > 11) return
      make(turned(state, way, lead))
    },
    back() {
      if (!past.length || rules.complete(state)) return false
      const m = past.pop()!
      // What is still to come is skipped. Going back never waits.
      if (queue.some((q) => !q.back)) queue = []
      state = m.from
      const span = undone[m.kind] * (m.kind === 'walk' ? Math.min(4, m.path!.length + 1) : 1)
      run({ ...m, back: true, span, lead: 0 })
      save()
      return true
    },
    settle() {
      queue = []
    },
    tick(dt: number) {
      let left = dt
      while (queue.length && left > 0) {
        const m = queue[0]!
        // A long list is played faster.
        const speed = 1 + 0.75 * (queue.length - 1)
        const before = m.time / m.span
        m.time += left * speed
        const after = Math.min(1, m.time / m.span)
        hooks.passes(m, before, after)
        if (after < 1) break
        left = (m.time - m.span) / speed
        queue.shift()
        if (queue[0]) hooks.starts(queue[0])
      }
    },
    pose(): Pose {
      const m = queue[0]
      if (!m) return rest(shown(state, stood))
      const p = clamp(m.time / m.span, 0, 1)
      if (m.kind === 'cross' && m.pushed === undefined) return again(m, m.back ? 1 - p : p)
      return film(m, m.back ? 1 - p : p)
    },
  }
  return game
}

// Back from a court that was started over: it sinks, and rises as it was before.
function again(m: Move, p: number): Pose {
  const pose = rest(p < 0.5 ? m.from : m.to)
  pose.sunk = 1 - Math.abs(2 * p - 1)
  return pose
}
