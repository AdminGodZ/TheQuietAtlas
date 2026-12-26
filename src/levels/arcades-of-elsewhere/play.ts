import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import type { music } from '../../world/isles/sound'
import { journey, glide } from '../../world/isles/travel'
import { clamp } from '../../world/motion'
import { slice, type Elsewhere } from './elsewhere'
import type { Painter } from './paint'
import type { Shades } from './shade'
import type { Peacock } from './peacock'
import type { Lights } from './lights'
import type { Litter } from './litter'
import { gait } from './gait'
import { gates, squares } from './gates'
import { path, outward, type Path } from './walk'
import * as rules from './rules'
import site from './layout.json' with { type: 'json' }

const { exp, max, min, sin, PI, atan2 } = Math
type Stage = {
  places: Elsewhere
  brush: Painter
  shade: Shades
  bird: Peacock
  gems: Lights
  litter: Litter
  audio: ReturnType<typeof music>
}
// How long another world needs from the arch to the horizon, in seconds.
const flood = 1.5
const smooth = (x: number, a: number, b: number) => glide(clamp((x - a) / (b - a), 0, 1))
// Get going, stride out, and come to a stand.
function stride(u: number) {
  const a = 0.2,
    b = 0.27,
    top = 1 / (1 - (a + b) / 2)
  if (u < a) return (top * u * u) / (2 * a)
  if (u > 1 - b) return 1 - (top * (1 - u) ** 2) / (2 * b)
  return top * (u - a / 2)
}
const doorway = (s: rules.Walk, to: rules.Walk) =>
  rules.near(s.at).find((i) => rules.beyond(i, s.at) === to.at)!

export function play(v: Visit, { places, brush, shade, bird, gems, litter, audio }: Stage) {
  const legs = gait(bird, () => {
    if (legs.speed > 0.4) audio.play('foot', shared.walker.value)
  })
  const shared = brush.shared,
    hub = shared.hub.value
  let waiting = 0,
    hurry = 1
  const trip = journey<rules.Walk>(
    v,
    rules,
    (a, b) => (a.at === b.at ? 1.15 : 0.95 + 0.12 * path(doorway(a, b), a.at, home(a)).long),
    (a, b) => {
      waiting = max(0, waiting - 1)
      arrive(a, b)
    },
  )
  const home = (s: rules.Walk) => new T.Vector2(...squares[s.at]!.stand)
  // The walk that is under way, and whether its arch has been passed.
  let leg: rules.Walk | undefined,
    way: Path | undefined,
    passed = false,
    left = false
  // How far the other world has come, from 0 to 1.
  let tide = 1,
    awake = 1,
    beam = 1
  // Something the peacock does by the way: it cannot get through, it is asked
  // for something far away, or somebody says hello.
  type Aside = { kind: 'low' | 'wall' | 'look' | 'hello' | 'proud'; arch: number; t: number; span: number }
  let aside: Aside | undefined,
    knocked = false
  let next: Aside | undefined
  let still = 0,
    turns = 0,
    clock = 0,
    drawn = -1,
    stirred = true
  const spot = new T.Vector2(),
    ahead = new T.Vector2(),
    aim = new T.Vector3(),
    p = new T.Vector3()

  function rest(s: rules.Walk) {
    const { stand, turn, box } = squares[s.at]!
    places.show(s)
    audio.mood([s.world])
    shared.room.value[0]!.fromArray(box)
    shared.stride.value = 0
    shared.walker.value = s.world
    bird.appear(1 << s.world)
    bird.cradle(rules.load(s) >= 0)
    legs.stand(...stand, turn)
    tide = awake = beam = 1
    leg = way = undefined
    stirred = true
  }
  // The other world comes in behind the peacock.
  function pass(from: rules.Walk, to: rules.Walk) {
    passed = true
    if (places.flowing) land()
    const gate = way!.place(way!.gate, new T.Vector2())
    places.cross(to, gate.x, gate.y)
    shared.room.value[1]!.fromArray(squares[to.at]!.box)
    shared.stride.value = 1
    shared.walker.value = to.world
    tide = 0
    if (from.world !== to.world) audio.play('tide', to.world)
    audio.mood([to.world])
    current = to
  }
  let current = trip.state
  function land() {
    places.show(current)
    shared.room.value[0]!.copy(shared.room.value[1]!)
    shared.stride.value = 0
    bird.appear(1 << current.world)
    tide = 1
  }
  function arrive(from: rules.Walk, to: rules.Walk) {
    if (from.at === to.at) {
      const i = to.lights.findIndex((w, i) => w !== from.lights[i])
      if (to.lights[i] === rules.home[i] && !rules.complete(to)) {
        audio.play('answer')
        next = { kind: 'proud', arch: -1, t: 0, span: 2.6 }
      }
    } else if (!passed && way) pass(from, to)
    leg = way = undefined
    if (v.world.still) rest(to)
  }

  function walk(from: rules.Walk, to: rules.Walk, u: number, dt: number) {
    if (leg !== from) {
      leg = from
      passed = left = false
      way = path(doorway(from, to), from.at, legs.at)
    }
    const w = way!
    const s = w.long * stride(u)
    w.place(s, spot)
    w.place(min(w.long, s + 0.35), ahead)
    const last = w.long - s
    const face = last < 0.8 ? squares[to.at]!.turn : atan2(ahead.x - spot.x, ahead.y - spot.y)
    if (!left && s > 0.9) {
      left = true
      litter.leave(from.at, from.world)
    }
    if (!passed && s > w.gate - 0.3) pass(from, to)
    // It bows a little under every arch, and deeply under a low one.
    const low = rules.arches[w.arch]!.low
    const off = Math.abs(s - w.gate)
    legs.own.duck = low ? smooth(off, 2.5, 1.35) : 0.16 * smooth(off, 1.6, 0.4)
    bird.appear((1 << from.world) | (s > w.gate - 1.7 ? 1 << to.world : 0))
    legs.glance(0, 0.02)
    legs.tick(dt, spot.x, spot.y, face, 0.2)
  }
  const plinth = (s: rules.Walk) => {
    const { plinth, y } = squares[rules.pedestals[s.world]!]!
    return [plinth[0], y + 1.2, plinth[1]] as const
  }

  function perform(a: Aside, dt: number) {
    a.t += dt
    const u = a.t / a.span
    const s = trip.state
    const { stand, turn } = squares[s.at]!
    spot.set(...stand)
    let face = turn
    const own = legs.own
    if (a.kind === 'low') {
      // Down with the head where everybody can still see it, up to the arch, and
      // the light knocks on the stone.
      way ??= path(a.arch, s.at, legs.at)
      const reach = way.gate - 0.5
      const go = u < 0.44 ? stride(clamp((u - 0.1) / 0.34, 0, 1)) : u < 0.62 ? 1 : 1 - glide((u - 0.62) / 0.38)
      way.place(reach * go, spot)
      const out = outward(a.arch, s.at)
      face = u > 0.86 ? turn : atan2(-out.x, -out.y)
      if (go < 0.8 && u < 0.44) {
        way.place(min(reach, reach * go + 0.35), ahead)
        face = atan2(ahead.x - spot.x, ahead.y - spot.y)
      }
      // It steps back before it looks up, or the neck would go through the wall.
      own.duck = smooth(u, 0, 0.15) * (1 - smooth(u, 0.8, 0.96))
      bird.appear((1 << s.world) | (1 << max(0, rules.behind(a.arch, s.at, s.world))))
      if (!knocked && u > 0.47) {
        knocked = true
        audio.play('knock', 1)
        v.gust(0.3)
      }
      shared.clash.value.set(a.arch, knocked ? exp(-9 * max(0, u - 0.47)) : 0)
      legs.glance(u > 0.62 ? 0.5 : 0, 0)
    } else if (a.kind === 'look') legs.look(aim.x, aim.y, aim.z)
    else if (a.kind === 'wall') {
      const { at } = gates[a.arch]!
      legs.look(at[0], at[1] + 1.2, at[2])
      if (!knocked && u > 0.25) {
        knocked = true
        audio.play('knock', 0)
      }
      shared.clash.value.set(a.arch, knocked ? exp(-6 * max(0, u - 0.25)) : 0)
    } else if (a.kind === 'hello') {
      legs.look(v.world.camera.x, v.world.camera.y, v.world.camera.z)
      own.rattle = smooth(u, 0.05, 0.2) * (1 - smooth(u, 0.5, 0.9))
      own.open = 0.16 * own.rattle
      awake = 1 + 1.6 * sin(PI * min(1, u))
      places.wake(awake)
    } else if (a.kind === 'proud') {
      own.open = smooth(u, 0.0, 0.34) * (1 - smooth(u, 0.66, 1))
      own.rattle = smooth(u, 0.3, 0.4) * (1 - smooth(u, 0.55, 0.7))
      if (!knocked && u > 0.24) {
        knocked = true
        audio.play('voice', 700)
      }
    }
    legs.tick(dt, spot.x, spot.y, face, 1.6)
    if (u >= 1) finish()
  }
  function finish() {
    aside = undefined
    way = undefined
    knocked = false
    shared.clash.value.set(-1, 0)
    legs.own.duck = legs.own.open = legs.own.rattle = 0
    bird.appear(1 << trip.state.world)
    still = 0
  }
  // Nothing to do. It looks around, now here, now there.
  function idle(dt: number) {
    const { stand, turn } = squares[trip.state.at]!
    still -= dt
    if (still <= 0) {
      turns++
      const k = (turns * 0.61803) % 1
      still = 1.1 + 2.6 * ((turns * 0.7548) % 1)
      legs.glance(turns % 3 === 1 ? -0.68 : -1.3 + 2.4 * k, 0.24 * k - 0.05)
    }
    const own = legs.own
    own.duck *= exp(-6 * dt)
    own.open *= exp(-5 * dt)
    legs.tick(dt, ...stand, turn, 1.3)
  }
  function go(to: rules.Walk) {
    if (!trip.change(to)) return
    waiting++
    next = undefined
  }
  function glance(arch: number) {
    const { at } = gates[arch]!
    aim.set(at[0], at[1] + 1.2, at[2])
    refuse('look', arch)
  }
  // It cannot do that. Show why.
  function refuse(kind: Aside['kind'], arch: number) {
    if (v.world.still) {
      if (kind === 'hello') aim.copy(v.world.camera)
      else if (kind !== 'look') aim.set(...gates[arch]!.at)
      legs.look(aim.x, aim.y + (kind === 'hello' ? 0 : 1), aim.z)
      shared.clash.value.set(kind === 'low' || kind === 'wall' ? arch : -1, 0.8)
      const { stand, turn } = squares[trip.state.at]!
      legs.stand(...stand, turn)
      stirred = true
    } else next = { kind, arch, t: 0, span: { low: 2.5, wall: 1, look: 0.9, hello: 1.5, proud: 2.6 }[kind] }
    if (kind === 'low' || kind === 'wall') {
      if (v.world.still) audio.play('knock', +(kind === 'low'))
    } else audio.play(kind === 'hello' ? 'voice' : 'cloth', 640)
  }
  // The end. It flies up to the middle of the long wall, where everybody can see
  // it, opens its train, and all the worlds are there at once.
  const [px, py, pz] = site.perch as [number, number, number]
  function finale(dt: number, t: number) {
    const s = trip.state
    const { stand, turn, y } = squares[s.at]!
    const own = legs.own
    const up = smooth(t, 0.4, 1.7)
    own.sink =
      0.24 * smooth(t, 0.05, 0.36) * (1 - smooth(t, 0.42, 0.6)) +
      0.14 * sin(PI * clamp((t - 1.6) / 0.4, 0, 1))
    own.duck = 0.25 * sin(PI * clamp((t - 0.4) / 1.3, 0, 1))
    own.open = smooth(t, 1.75, 2.9)
    own.rattle =
      0.9 * smooth(t, 2.7, 3.1) * (1 - smooth(t, 3.9, 4.6)) +
      0.6 * smooth(t, 6, 6.3) * (1 - smooth(t, 6.9, 7.6))
    shared.parted.value = t < 1.7 ? 0 : 0.4 * (exp(7.05 * min(1.2, (t - 1.7) / 2.9)) - 1)
    spot.set(stand[0] + (px - stand[0]) * up, stand[1] + (pz - stand[1]) * up)
    const high = y + (py - y) * up + 2.3 * sin(PI * up)
    const across = atan2(px - stand[0], pz - stand[1])
    const face = t < 0.1 ? turn : t < 1.45 ? across : 0.5 + 0.22 * sin(max(0, t - 3) * 0.45)
    const eye = v.world.camera
    legs.look(eye.x, eye.y, eye.z)
    if (dt) {
      if (t > 0.4) legs.fly(high, dt)
      if (t > 0.4 && t - dt <= 0.4) audio.play('flap')
      legs.tick(dt, spot.x, spot.y, face, up < 1 ? 0.4 : 1.6)
    } else legs.stand(px, pz, face, py)
    if (shared.parted.value > 0) {
      const open = shared.parted.value > Math.hypot(spot.x - hub.x, spot.y - hub.z)
      bird.appear(31)
      shared.stride.value = open ? -2 : 0
      shared.walker.value = open ? slice(spot.x, spot.y) : s.world
    }
    stirred = true
  }

  return {
    get state() {
      return trip.state
    },
    hit(id: string) {
      const s = trip.state
      if (rules.complete(s)) return
      if (id === 'bird') return refuse('hello', -1)
      if (id === 'pedestal') {
        const next = rules.lift(s)
        if (next !== s) return go(next)
        // There is nothing on it, or already something.
        const [x, y, z] = plinth(s)
        aim.set(x, y, z)
        refuse('look', -1)
        if (rules.load(s) >= 0) audio.play('knock', 1)
        return
      }
      const arch = +id.slice(5)
      const beside = rules.near(s.at).includes(arch)
      const to = rules.pass(s, arch)
      if (to !== s) {
        go(to)
      } else if (!beside) glance(arch)
      else refuse(rules.behind(arch, s.at, s.world) < 0 ? 'wall' : 'low', arch)
      if (v.world.still && to !== s) litter.leave(s.at, s.world)
    },
    get calm() {
      return trip.ready() && !places.flowing
    },
    reset(text: string) {
      trip.reset(text)
      aside = next = undefined
      waiting = clock = 0
      hurry = 1
      knocked = false
      litter.sweep()
      shared.parted.value = 0
      shared.clash.value.set(-1, 0)
      current = trip.state
      legs.glance(-0.68, 0.02)
      rest(trip.state)
      drawn = -1
    },
    settle() {
      if (!trip.ready() || places.flowing || aside || next) {
        trip.settle()
        aside = next = undefined
        waiting = 0
        shared.clash.value.set(-1, 0)
        rest(trip.state)
      }
      if (v.ending) {
        finale(0, 99)
      }
    },
    tick(real: number) {
      clock += real
      // A long list of wishes is worked off faster.
      hurry += (1 + 0.42 * min(2, max(0, waiting - 1)) - hurry) * (1 - exp(-6 * real))
      const dt = real * hurry
      if (tide < 1) {
        tide = min(1, tide + dt / flood)
        places.flow(0.4 * (exp(7.05 * tide) - 1))
        if (tide === 1) land()
      }
      if (!trip.ready() && aside) finish()
      trip.tick(dt)
      if (!trip.ready()) {
        const { from, to, progress } = trip
        if (from.at !== to.at) walk(from, to, progress, dt)
        else {
          const { stand, turn } = squares[from.at]!
          legs.look(...plinth(from))
          legs.own.duck = 0.3 * sin(PI * min(1, progress * 1.1))
          legs.own.open *= exp(-7 * dt)
          bird.cradle(true)
          legs.tick(dt, ...stand, turn, 1.4)
        }
      } else if (v.ending) finale(dt, v.celebration)
      else {
        if (next && !aside) [aside, next] = [next, undefined]
        if (aside) perform(aside, dt)
        else idle(dt)
      }
      const busy = !trip.ready() || places.flowing || v.ending
      awake = clamp(awake + (busy ? -9 : 3.5) * dt, 0, aside?.kind === 'hello' ? awake : 1)
      places.wake(awake)
      const walking = !trip.ready() && trip.from.at !== trip.to.at
      beam += ((walking ? 0.2 : 1) - beam) * (1 - exp((walking ? -7 : -4) * dt))
    },
    draw(time: number) {
      const { from, to, progress } = trip
      const { x, y, z } = bird.body.position
      const laden = rules.load(from) >= 0 || rules.load(to) >= 0
      if (trip.ready() || from.at !== to.at) bird.cradle(rules.load(trip.ready() ? trip.state : from) >= 0)
      else bird.cradle(laden)
      const back = new T.Matrix4().multiplyMatrices(bird.body.matrixWorld, bird.bones[0]!)
      const t = v.ending ? (v.world.still ? 99 : v.celebration) : 0
      gems.draw(from, to, progress, back, bird.worlds, v.world.still ? 0 : time, smooth(t, 2.2, 6))
      // The small sheet of shadows follows the peacock. A bird at rest needs a
      // new one only now and then.
      const moving = !trip.ready() || aside || places.flowing || v.ending || legs.speed > 0.05
      if (stirred || moving || time - drawn > 0.085 || time < drawn) {
        drawn = time
        stirred = false
        const tail = bird.spine[9]!
        p.set((x + tail.x) / 2, y + 1.12, (z + tail.z) / 2)
        const wide = v.ending || legs.own.open > 0.05
        if (wide) p.set(x, y + 1.7, z)
        shade.follow(shared.walker.value, p, wide ? 3.6 : 3)
        shared.moving.value.set(x, y + 0.45, z, 1)
        shared.stand.value.set(p.x, squares[trip.state.at]!.y, p.z, v.ending ? 0 : beam)
        shared.stand.value.y = legs.height
      }
    },
  }
}
export type Play = ReturnType<typeof play>
