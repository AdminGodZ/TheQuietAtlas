import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import { action } from '../../world/craft'
import { clamp } from '../../world/motion'
import { glide } from '../../world/isles/travel'
import { places, rules } from './places'
import { lighting, weather } from './air'
import { sky } from './sky'
import { course, ferry, stand, track, type Track } from './tracks'
import { views } from './tour'
import { hint } from './unseen'
import type { Ferry } from './canal'
import type { fires } from './lanterns'
import type { lamplighter } from './badger'

type Night = ReturnType<typeof rules.initial>
type Act =
  | { kind: 'sky'; to: Night }
  | { kind: 'walk'; way: Track; lamps: { at: number; lamp: number }[]; to: number; pace: number }
  | { kind: 'feel'; towards: T.Vector3; path: number; at: number }
// How long he stops to light a lamp, and how long he looks for a way.
const landings = rules.paths[ferry] as unknown as number[]
const stopping = 0.85,
  flying = 0.5,
  feeling = 2.05
// He sets off gently, walks evenly, and slows down again before he arrives.
const start = 0.25
function amble(t: number, time: number) {
  const s = Math.min(0.5, start / time),
    f = clamp(t / time, 0, 1)
  const g = f < s ? (f * f) / (2 * s) : f < 1 - s ? f - s / 2 : 1 - s - (1 - f) ** 2 / (2 * s)
  return g / (1 - s)
}

export function stroll(
  v: Visit,
  audio: Song,
  scene: {
    light: (lit: number[], finale: number) => void
    ferry: Ferry
    badger: ReturnType<typeof lamplighter>
    lodgers: (feast?: number) => void
    fires: ReturnType<typeof fires>
    // The last light: how far it has flown, how bright it is, how much of the
    // village it has given back.
    dawn: () => { flown: number; bright: number; back: number }
    // Seconds since the feast began.
    joy: () => number
    kindled: (lamp: number) => void
  },
) {
  const { root } = v.world
  // Wide invisible targets, one for every place a badger can stand.
  const reach = new T.CylinderGeometry(0.62, 0.62, 1.5, 12)
  const nothing = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  places.spots.forEach(([x, y, z], i) => {
    const target = action(new T.Mesh(reach, nothing), 'place-' + i, 'Place')
    target.position.set(x, y + 0.6, z)
    target.renderOrder = -10
    root.add(target)
  })
  // A lamp in the air is the nearest thing to a place one can see at first.
  const lampRoom = new T.CylinderGeometry(0.45, 0.45, 1.2, 10)
  places.lamps.forEach((place, i) => {
    const target = action(new T.Mesh(lampRoom, nothing), 'place-' + place, 'Lamp')
    const [x, y, z] = places.lampAt[i]!
    target.position.set(x, y - 0.4, z)
    target.renderOrder = -10
    root.add(target)
  })

  const { badger } = scene
  const morning = sky()
  let state = rules.initial()
  const acts: Act[] = []
  // Seconds into the present act, and how far each lamp has come back to life.
  let past = 0,
    walked = 0,
    going = 0,
    facing = 0.42,
    ending = 0,
    moved = true
  const glow = places.lamps.map(() => 0)
  const here = new T.Vector3(),
    ahead = new T.Vector3(),
    spare = new T.Vector3()
  const spot = (i: number, target = spare) => target.fromArray(stand[i]!)

  function save(next: Night) {
    state = next
    v.save(rules.pack(state), rules.complete(state) ? rules.pack(state, true) : '')
  }
  // At rest he turns to whoever is looking, a little towards the village.
  const rest = (at: number) => (at < 9 ? 0.42 : -0.5)
  const turn = (to: number, f: number) => {
    facing += Math.atan2(Math.sin(to - facing), Math.cos(to - facing)) * f
  }

  function legs({ way, lamps, pace }: Extract<Act, { kind: 'walk' }>, t: number) {
    // He stops at every dark lamp he comes past.
    let d = 0,
      left = t
    const stops = [...lamps, { at: way.long, lamp: -1 }]
    for (const stop of stops) {
      const long = stop.at - d,
        time = long / pace + start
      if (left < time) return { d: d + long * amble(left, time), lamp: -1, stop: 0 }
      left -= time
      d = stop.at
      if (stop.lamp < 0) break
      if (left < stopping) return { d, lamp: stop.lamp, stop: left }
      left -= stopping
    }
    return { d: way.long, lamp: -1, stop: 0, over: true }
  }
  let flight: { lamp: number; done: number } | undefined
  let dawned = false
  const awake = new Set<number>()

  function walk(act: Extract<Act, { kind: 'walk' }>, dt: number) {
    const at = legs(act, past)
    const step = at.d - walked
    walked = at.d
    const across = act.way.at(at.d, here, ahead)
    going = clamp(step / Math.max(1e-4, dt) / 2.2, 0, 1)
    if (across >= 0) going = 0
    if (step > 1e-5) turn(Math.atan2(ahead.x, ahead.z), 1 - Math.exp(-11 * dt))
    scene.ferry.ride(across)
    if (across >= 0) here.y = scene.ferry.deck()
    flight = undefined
    let lift = 0
    if (at.lamp >= 0) {
      const [x, , z] = places.lampAt[at.lamp]!
      turn(Math.atan2(x - here.x, z - here.z), 1 - Math.exp(-9 * dt))
      lift = Math.sin(Math.PI * clamp(at.stop / stopping, 0, 1))
      const done = (at.stop - 0.22) / flying
      if (done > 0 && done < 1) flight = { lamp: at.lamp, done }
      if (done >= 1) kindle(at.lamp)
    }
    badger.lift(lift)
    // Whatever he has passed is lit, even if a frame was long.
    for (const { at: d, lamp } of act.lamps) if (walked > d + 0.01) kindle(lamp)
    return at.over ?? false
  }
  function kindle(lamp: number) {
    if (awake.has(lamp)) return
    awake.add(lamp)
    scene.kindled(lamp)
    audio.play('ignition')
    audio.play('chime', 392 * 2 ** ([0, 4, 7, 12][awake.size - 1]! / 12))
  }

  // The points of the way begin where he stands.
  function wonder(act: Extract<Act, { kind: 'feel' }>) {
    if (act.path < 0) return
    course(act.path, hint.way.value)
    if (rules.paths[act.path]![1] === act.at) hint.way.value.reverse()
  }
  function feel(act: Extract<Act, { kind: 'feel' }>, dt: number) {
    const f = past / feeling
    const bold = glide(clamp(f / 0.2, 0, 1)) * (1 - glide(clamp((f - 0.8) / 0.2, 0, 1)))
    spot(act.at, here)
    ahead.copy(act.towards).sub(here).setY(0).normalize()
    // Then he looks at whoever sent him there.
    turn(f < 0.66 ? Math.atan2(ahead.x, ahead.z) : rest(act.at), 1 - Math.exp(-(f < 0.66 ? 12 : 7) * dt))
    here.addScaledVector(ahead, 0.3 * bold)
    // Twice the paw goes out and down, and twice there is nothing.
    badger.feel(bold, clamp((f - 0.18) / 0.46, 0, 1), clamp((f - 0.64) / 0.2, 0, 1))
    const seen = clamp((f - 0.28) / 0.66, 0, 1)
    hint.glow.value.set(act.path < 0 ? 0 : Math.sin(Math.PI * seen) ** 0.7, 0.5 + 6 * seen)
    if (past - dt < 0.62 && past >= 0.62) audio.play('foot')
    if (past - dt < 1.04 && past >= 1.04) audio.play('foot')
    if (past - dt < 1.42 && past >= 1.42) audio.play('voice', 236)
    return f >= 1
  }

  function finish(act: Act) {
    past = walked = 0
    if (act.kind === 'walk') {
      spot(act.to, here)
      scene.ferry.ride(-1)
    }
    if (act.kind === 'feel') spot(act.at, here)
    hint.glow.value.set(0, 0)
    badger.feel(0, 0, 0)
    badger.lift(0)
    going = 0
    flight = undefined
  }

  // A sky that has been wished away need not be finished first.
  function next() {
    const act = acts[0]
    if (act?.kind === 'feel') wonder(act)
    if (act?.kind !== 'sky') return
    while (acts[1]?.kind === 'sky') acts.shift()
    morning.turn((acts[0] as { to: Night }).to)
  }
  function add(act: Act) {
    acts.push(act)
    if (acts[0] === act || (act.kind === 'sky' && acts.every((a) => a.kind === 'sky'))) next()
  }

  // The music and the sounds of the weather follow, but only in steps an ear
  // can notice.
  let heard = ''
  function listen() {
    const now = [awake.size, ...weather.value.toArray().map((n) => Math.round(n * 8) / 8)]
    if (heard === now.join()) return
    heard = now.join()
    audio.mood(now, morning.beds)
  }

  function tick(dt: number) {
    moved = morning.tick(dt) || moved
    const act = acts[0]
    if (act) {
      moved = true
      // Somebody who is waited for hurries up.
      const hurry = acts.length > 1 ? (act.kind === 'feel' ? 3.5 : 1.9) : 1
      past += dt * hurry
      const done =
        act.kind === 'sky'
          ? morning.past > (acts[1] ? 0.6 : 0.999)
          : act.kind === 'walk'
            ? walk(act, dt)
            : feel(act, dt)
      if (done) {
        acts.shift()
        finish(act)
        next()
      }
    } else turn(rest(state.at), 1 - Math.exp(-4 * dt))
    moved = scene.ferry.tick(dt, here.x) || moved
    glow.forEach((g, i) => {
      if (!awake.has(i) || g >= 1) return
      glow[i] = Math.min(1, g + dt / 1.5)
      moved = true
    })
    if (rules.complete(state) && !acts.length && glow.every((g) => g >= 1)) ending = 1
    // Whatever the weather was, the feast is in the sun.
    if (v.ending && v.celebration > 0.7 && !dawned) {
      dawned = true
      morning.turn({ ...state, sky: 0 })
    }
  }
  function settle() {
    if (!acts.length && glow.every((g, i) => g === (state.lit & (1 << i) ? 1 : 0)) && morning.past >= 1)
      return
    const last = acts.at(-1)
    acts.length = 0
    finish({ kind: 'walk', to: state.at } as never)
    scene.ferry.set(here.x)
    facing = rest(state.at)
    glow.forEach((_, i) => {
      glow[i] = state.lit & (1 << i) ? 1 : 0
      if (glow[i]) awake.add(i)
    })
    dawned = rules.complete(state) && v.world.still
    morning.set(dawned ? { ...state, sky: 0 } : state)
    if (rules.complete(state)) ending = 1
    moved = true
    if (last?.kind !== 'feel') return
    // Without motion he simply stands there with one foot over nothing.
    past = feeling / 2
    wonder(last)
    feel(last, 0)
    facing = Math.atan2(ahead.x, ahead.z)
  }

  function go(to: number) {
    if (v.ending || acts.length > 8) return
    const after = rules.walk(state, to)
    if (after !== state) {
      const way = rules.route(state, to)
      const path = track(way)
      const lamps = way
        .map((place, i) => ({ at: path.marks[i]!, lamp: places.lamps.indexOf(place) }))
        .filter(({ lamp }) => lamp >= 0 && !(state.lit & (1 << lamp)))
      add({ kind: 'walk', way: path, lamps, to, pace: Math.max(2.5, path.long / 4) })
      save(after)
      return
    }
    if (to === state.at) {
      badger.greet()
      return
    }
    // There may be a way, only not in this weather. His paw is at the right
    // spot then, and something glimmers for a moment.
    const path = rules.paths.findIndex(
      ([a, b]) => (a === state.at && b === to) || (b === state.at && a === to),
    )
    add({ kind: 'feel', towards: spot(to, new T.Vector3()), path, at: state.at })
  }

  return {
    get state() {
      return state
    },
    get lit() {
      return glow
    },
    ready: () => !!ending,
    reset(text: string) {
      state = rules.unpack(text)
      acts.length = 0
      awake.clear()
      glow.fill(-1)
      ending = 0
      settle()
      hint.glow.value.set(0, 0)
      if (rules.complete(state)) save(state)
    },
    tick,
    settle,
    hit(key: string) {
      const [kind, n] = key.split('-')
      if (kind === 'place') go(+n!)
      // Whoever taps the raft wants to be on the other bank.
      if (kind === 'raft') go(state.at === landings[1] ? landings[0]! : landings[1]!)
      if (kind !== 'sky' || v.ending || acts.length > 8) return
      const after = rules.turn(state, +n!)
      if (after === state) return
      add({ kind: 'sky', to: after })
      save(after)
      audio.play(['glass', 'water', 'leaf', 'steam'][after.sky] as 'glass')
    },
    notice(_: string, point: T.Vector3) {
      if (!acts.length) badger.watch(point)
    },
    draw(t: number, dt: number) {
      if (moved) {
        moved = false
        listen()
        scene.lodgers(scene.joy())
        v.world.setLight?.(lighting())
        v.world.invalidate(true)
      }
      const { flown, bright, back } = scene.dawn()
      if (back > 0) {
        if (back < 1) moved = true
        else scene.lodgers(scene.joy())
        badger.cheer(clamp(scene.joy() - 2, 0, 1))
      }
      scene.light(glow, back)
      if (flown > 0) flight = flown < 1 ? { lamp: -1, done: flown } : undefined
      badger.group.position.copy(here)
      badger.group.rotation.y = facing
      const view = views.lamps!
      view.target[0] = here.x + 0.15
      view.target[1] = here.y + 0.85
      view.target[2] = here.z
      badger.pose(walked, going, t, dt)
      badger.group.updateMatrixWorld()
      scene.fires.draw(glow, bright, badger.tip(), flight)
    },
  }
}
