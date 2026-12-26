import * as T from 'three'
import { skyTime } from '../../world/materials'
import { picture } from '../../world/detail'
import { journey } from '../../world/isles/travel'
import { hz } from '../../world/isles/sound'
import type { Song } from '../../world/isles/sound'
import type { Hit } from '../../world/view'
import type { Performance, Visit } from '../../world/isles/stage'
import { answers } from './answers'
import { berths } from './berths'
import type { Pose } from './crab'
import { smooth } from './ease'
import { amber } from './treasures'
import { finale, type Ending } from './finale'
import type { Instrument } from './instrument'
import { scale } from './melody'
import type { Plate } from './plate'
import {
  all,
  complete,
  footing,
  initial,
  lineAt,
  note,
  pack,
  part,
  places,
  reach,
  start,
  step,
  tune,
  underfoot,
  unpack,
  walk,
  type Air,
} from './rules'
import { sounding } from './score'
import { follower } from './follow'
import { tuning } from './tuning'

// With everything in its claws the crab hurries home, and the sand with it.
const glad = (s: Air) => s.got === all
const settling = (s: Air) => (glad(s) ? 1.2 : 1.7)
const hurry = (s: Air) => (glad(s) ? 12 : 7.5) // metres a second

// Rises and falls again between two moments.
const swells = (t: number, from: number, to: number) =>
  smooth(t, from, from + 0.6) * (1 - smooth(t, to - 0.6, to))
// Half a turn makes no difference to a crab that walks sideways.
const nearest = (angle: number, to: number, round: number) => angle + Math.round((to - angle) / round) * round
// Everything a hand can pull at to change the note, and which way a tap goes.
const levers: Record<string, 1 | -1 | 0> = {
  'peg-up': 1,
  'peg-down': -1,
  'high-peg': 1,
  'low-peg': -1,
  tuner: 0,
}

// The course of the puzzle: the note that sounds, the sand that follows it, and
// the crab that follows the sand.
export function performance(
  v: Visit,
  violin: T.Group,
  plate: Plate,
  wood: Instrument,
  audio: Song,
  dusk: Ending['dusk'],
): Performance {
  const { voice, sand, crab, mooring, parts, pegs } = wood
  const pace = voice.pace.value,
    figure = voice.notes.value
  const { berth, way, facing } = berths(plate)
  const play = audio.play
  const reply = answers(v, violin, wood, play)
  const trip = journey<Air>(
    v,
    { initial, pack, unpack, complete },
    (from, to) =>
      note(from) === note(to)
        ? Math.min(glad(from) ? 1.6 : 2.4, 0.3 + way(from, to).length / hurry(from))
        : settling(from),
    (from, to) => {
      if (note(from) !== note(to) || from.got === to.got) return
      if (glad(to)) spin = 0
      play('wood')
      play('answer', hz(scale[note(to)]! + 12))
    },
  )
  const lever = tuning(v, plate, play, {
    state: () => trip.state,
    settled: () => trip.ready() || note(trip.from) === note(trip.state),
    tune(way_) {
      // A step to the side, if the lines cross a little further on.
      const at = footing(trip.state, way_)
      if (at !== trip.state.at) change(walk(trip.state, at))
      change(tune(trip.state, way_))
    },
  })
  const end = finale(v, violin, plate, wood, play, dusk)
  const pose: Pose = {
    x: 0,
    z: 0,
    yaw: 0,
    walked: 0,
    pace: 0,
    shaken: 0,
    scrabble: 0,
    lift: 0,
    strain: 0,
    polish: 0,
    drum: 0,
    gaze: [0, 0],
    heed: 0,
    merry: 0,
    time: 0,
  }
  let phase = 0,
    began = -100,
    walked = 0,
    stepped = 0,
    idle = 0,
    heed = 0,
    since = 0,
    spin = 9,
    shown = -1,
    touched: readonly [number, number] = amber
  const point = new T.Vector3(),
    palm = new T.Vector3()

  // Marks for the keyboard: one on every place the crab can walk to.
  const marks = Array.from({ length: 48 }, () => {
    const m = new T.Mesh(new T.BoxGeometry(0.2, 0.05, 0.2), new T.MeshBasicMaterial({ visible: false }))
    m.raycast = () => {}
    violin.add(m)
    return m
  })
  // The top of the ridge at a place, which is what an eye and a finger aim at.
  const top = (i: number, out: T.Vector3) => {
    const { x, z } = places[i]!
    return out.set(x, plate.floor(x, z) + 0.2, z)
  }
  function chart() {
    const near = reach(trip.state.at).filter((i) => i !== trip.state.at)
    marks.forEach((m, k) => {
      const i = near[k]
      m.visible = i !== undefined
      m.userData.action = i === undefined ? '' : 'sand-' + i
      if (i !== undefined) top(i, m.position)
    })
  }

  function show(from: number, to: number, other: number) {
    if (figure.x === from && figure.y === to && figure.z === other) return
    figure.set(from, to, other)
    sand.figure(from, to, other)
  }
  function stand() {
    const [x, z] = berth(trip.state.at)
    Object.assign(pose, { x, z, pace: 0, yaw: facing(trip.state) })
  }
  const firm = (x: number, z: number) => plate.firm(x, z, 0.07)
  function look(x: number, z: number) {
    touched = [x, z]
    heed = 1
    idle = 0
  }
  function change(next: Air) {
    const before = trip.state
    if (!trip.change(next)) return false
    idle = 0
    chart()
    const n = note(next)
    if (n === note(before)) play('sand', Math.min(1, way(before, next).length / 14))
    else {
      sounding.pitch = scale[n]!
      play('bow', hz(scale[n]!))
      play('sand', 1)
    }
    return true
  }
  function go(i: number, x = places[i]!.x, z = places[i]!.z) {
    look(x, z)
    if (!change(walk(trip.state, i))) {
      reply.knock(x, z)
      play('tap')
    }
  }
  // The place a touch at this spot stands for: the nearest on the same line, or
  // -1. A finger is wider than a ridge, so beside it counts as well.
  function meant(x: number, z: number) {
    const here = places[trip.state.at]!
    let own = Infinity,
      other = Infinity
    for (let r = -4; r <= 4; r++)
      for (let c = -4; c <= 4; c++) {
        const line = lineAt(here.note, x + c * step, z + r * step),
          d = Math.hypot(c, r) * step
        if (!line) continue
        if (line === here.piece) own = Math.min(own, d)
        else other = Math.min(other, d)
      }
    let best = -1,
      least = Infinity
    if (own < 0.75 && own <= other + 0.1)
      for (const i of reach(trip.state.at)) {
        const d = Math.hypot(places[i]!.x - x, places[i]!.z - z)
        if (i !== trip.state.at && d < least) [best, least] = [i, d]
      }
    const [ax, az] = berth(trip.state.at)
    // Right beside the crab somebody only wants to say hello to it.
    return Math.hypot(ax - x, az - z) < 0.7 && least > 1 ? -1 : best
  }
  // A touch on the belly. Where no line of the crab runs, the wood answers.
  function tap(x: number, z: number) {
    const place = meant(x, z)
    if (place >= 0) go(place, x, z)
    else {
      look(x, z)
      reply.knock(x, z)
      play('tap')
    }
  }
  // The handles of the claw are larger than the claw. A place in the sand wins
  // if the finger is closer to it than to the middle of either half of the claw.
  // A step aside is not worth a tap, because the crab takes it by itself where
  // that helps.
  function beside(at: T.Vector3) {
    if (!picture.eye || !at.lengthSq()) return -1
    const wide = innerWidth / 2,
      high = innerHeight / 2
    const flat = (p: T.Vector3) => [p.x * wide, p.y * high] as const
    const [x, y] = flat(point.copy(at).project(picture.eye))
    const [cx, cy] = flat(crab.claw(palm).project(picture.eye))
    const here = places[trip.state.at]!
    let best = -1,
      least = Math.min(20, Math.hypot(cx - x, Math.abs(cy - y) - 14))
    for (const i of reach(trip.state.at)) {
      const p = places[i]!
      const lure = i === start || part(i) >= 0
      if (i === trip.state.at || (!lure && Math.hypot(p.x - here.x, p.z - here.z) < underfoot)) continue
      const [px, py] = flat(violin.localToWorld(top(i, point)).project(picture.eye))
      const d = Math.hypot(px - x, py - y)
      if (d < least) [best, least] = [i, d]
    }
    return best
  }

  // A hand on a lever. It can tap it, pull it, or stay on it and listen.
  let grab: { key: string; on: T.Vector3; way: 1 | -1; pulled: number; from: number; at: number } | undefined
  let staying: ReturnType<typeof setTimeout> | undefined
  function free() {
    clearTimeout(staying)
    grab = undefined
  }
  function around(at: T.Vector3) {
    mooring.screw.getWorldPosition(point)
    return Math.atan2(at.z - point.z, at.x - point.x)
  }
  function side(at: T.Vector3): 1 | -1 {
    // Pushing the rim on one side turns the wheel up, on the other down.
    const { camera, target } = v.world
    mooring.screw.getWorldPosition(point)
    return (at.x - point.x) * (camera.z - target.z) - (at.z - point.z) * (camera.x - target.x) > 0 ? 1 : -1
  }
  function press(hit: Hit) {
    if (!(hit.key in levers) || v.ending) return
    free()
    grab = {
      key: hit.key,
      on: hit.point.clone(),
      way: levers[hit.key] || side(hit.point),
      pulled: 0,
      from: around(hit.point),
      at: globalThis.performance.now(),
    }
    const mine = grab
    staying = setTimeout(() => {
      if (grab !== mine || mine.pulled) return
      lever.hold(0.8 * mine.way)
      v.world.invalidate(true)
    }, 280)
  }
  function drag(hit: Hit, dx: number, dy: number) {
    if (!grab || grab.key !== hit.key || v.ending) return hit.key in levers && !!grab
    clearTimeout(staying)
    if (grab.key === 'tuner' && hit.target) {
      const now = around(hit.target)
      const turned = Math.atan2(Math.sin(now - grab.from), Math.cos(now - grab.from))
      grab.pulled = turned / 0.95
    } else grab.pulled -= (dy - (grab.key === 'tuner' ? dx : 0)) / 46
    grab.pulled = T.MathUtils.clamp(grab.pulled, -1.25, 1.25)
    lever.hold(grab.pulled)
    return true
  }
  // A tap on a lever. A place in the sand right behind the claw comes first.
  function touch(key: string, at: T.Vector3) {
    const place = key.startsWith('peg-') ? beside(at) : -1
    if (place >= 0) go(place)
    else lever.commit(levers[key] || side(at))
  }
  function release(over?: () => Hit | undefined) {
    if (!grab) return
    const { key, on, pulled, at } = grab
    const brief = globalThis.performance.now() - at < 350
    free()
    lever.drop()
    if (over) {
      // A finger is never quite still. A short twitch is still a tap.
      if (brief && Math.abs(pulled) < 0.3) touch(key, on)
      else if (Math.abs(pulled) > 0.55) lever.commit(pulled > 0 ? 1 : -1)
    }
    v.world.invalidate(true)
  }

  const follow = follower(v)
  // How high the sand stands under the crab while two notes are compared.
  function ridge(x: number, z: number, n: number, tried: number, w: number) {
    let h = plate.drift(n, x, z)
    if (w > 0.001 && tried >= 0) {
      const stir =
        Math.max(smooth(Math.abs(plate.swinging(tried, x, z)), 0.02, 0.3), 0.42) * (1 - plate.stillness(x, z))
      h = Math.max(h * (1 - 0.96 * w ** 1.6 * stir), plate.drift(tried, x, z) * 0.85 * w ** 1.75)
    }
    return h
  }
  return {
    press,
    drag,
    release,
    reset(text) {
      free()
      lever.clear()
      reply.reset()
      end.reset()
      trip.reset(text)
      figure.set(-1, -1, -1)
      began = -100
      idle = heed = stepped = 0
      spin = 9
      shown = -1
      sounding.pitch = scale[note(trip.state)]!
      stand()
      chart()
    },
    settle() {
      trip.settle()
      lever.settle()
      heed = 0
      spin = 9
      stand()
    },
    tick(dt) {
      trip.tick(dt)
      lever.tick(dt)
      reply.tick(dt)
      phase += dt
      since += dt
      idle += dt
      spin += dt
      heed = Math.max(0, heed - dt / 3.4)
    },
    after: () => trip.ready() && !lever.busy,
    // The tour passes by a few things that move of themselves.
    cue(at) {
      if (at(4.4)) idle = 6
      if (at(12.4)) reply.hit('pine-north')
      if (at(15.1)) reply.hit('coils')
      if (at(27.9)) reply.hit('boat')
      if (at(31.2)) reply.hit('hermit')
    },
    finale: end.begin,
    place: follow.place,
    draw(time) {
      const { still } = v.world
      const film = end.draw()
      const from = film ? film.from : note(trip.from),
        to = film ? film.to : note(trip.to)
      const u = film ? film.u : trip.progress,
        span = film ? film.span : settling(trip.from)
      const moving = from !== to && !still && u < 1
      const hand = lever.look()
      const w = film ? 0 : hand.level,
        tried = w > 0 ? hand.tried : to
      // The grains need to know when their change began.
      const change_ = moving ? from * 10 + to : -1
      if (change_ !== shown) {
        shown = change_
        began = moving ? skyTime.value - u * span : -100
      }
      show(from, to, tried)
      pace.x = moving ? u : 1
      const loud = moving ? Math.min(1, u * 9) * (1 - Math.min(1, Math.max(0, (u - 0.25) / 0.7))) ** 2 : 0
      pace.y = still ? 0 : 0.3 * loud + 0.1 * w * (0.6 + hand.scrabble) + 0.006
      pace.z = phase * 6.2832 * 6.3
      pace.w = w
      sand.beat.set(began, span, still ? 0 : 0.1 + 0.16 * w, moving ? 0.62 : 0)

      // The crab. It walks the sand sideways and holds on while the sand moves.
      let speed = 0,
        goal = facing(trip.to)
      if (!film && from === to && u < 1 && trip.from.at !== trip.to.at) {
        const path = way(trip.from, trip.to)
        const s = smooth(u) * path.length
        const [x, z] = path.at(s),
          [ax, az] = path.at(Math.max(0, s - 0.25)),
          [bx, bz] = path.at(Math.min(path.length, s + 0.25))
        pose.x = x
        pose.z = z
        goal = nearest(Math.atan2(az - bz, bx - ax), pose.yaw, Math.PI)
        const ahead = (bx - ax) * Math.cos(pose.yaw) - (bz - az) * Math.sin(pose.yaw)
        speed = Math.sign(ahead) * 6 * u * (1 - u) * hurry(trip.from)
      } else if (film) {
        const [x, z] = berth(trip.state.at)
        const turn = goal
        pose.x = x + film.aside * Math.cos(turn)
        pose.z = z - film.aside * Math.sin(turn)
        speed = film.speed
      } else {
        // While the sand runs it holds on. Then it shuffles over to the new line.
        const [ax, az] = berth(trip.from.at),
          [bx, bz] = berth(trip.to.at)
        const h = from === to ? 1 : T.MathUtils.clamp((u - 0.6) / 0.34, 0, 1)
        const f = smooth(h)
        pose.x = ax + (bx - ax) * f
        pose.z = az + (bz - az) * f
        if (h < 1) {
          goal = pose.yaw
          const ahead = (bx - ax) * Math.cos(pose.yaw) - (bz - az) * Math.sin(pose.yaw)
          speed = (Math.sign(ahead) * Math.hypot(bx - ax, bz - az) * 6 * h * (1 - h)) / (0.34 * span)
        }
      }
      goal = nearest(goal, pose.yaw, 2 * Math.PI)
      const most = (speed ? 9 : 4.5) * since
      pose.yaw = still ? goal : pose.yaw + T.MathUtils.clamp(goal - pose.yaw, -most, most)
      walked += speed * since
      stepped += Math.abs(speed) * since
      if (stepped > 1.3) {
        stepped = 0
        play('foot')
      }
      const passed = since
      since = 0
      pose.walked = walked
      pose.pace = speed
      pose.shaken = still ? 0 : Math.max(loud * 0.5, hand.shaken * 0.7)
      pose.scrabble = film ? 0 : hand.scrabble
      pose.strain = film ? 0 : hand.strain
      pose.lift = film ? film.lift : hand.lift
      // Left alone, it looks after its claw or drums a little with one leg.
      const rest = film || still ? 0 : Math.max(0, idle - 4) % 19
      const calm = lever.busy ? 0 : 1
      pose.polish = calm * smooth(rest, 2, 2.6) * (1 - smooth(rest, 6.2, 6.9))
      pose.drum = calm * smooth(rest, 10.5, 10.9) * (1 - smooth(rest, 14.6, 15))
      // One thing it has always before its eyes, and cannot get at.
      const longing =
        film || trip.state.got & 4 || moving || lever.busy
          ? 0
          : still
            ? 1
            : 1 - smooth(rest, 1.4, 2) + swells(rest, 7, 10.4) + swells(rest, 15.1, 19)
      const mind = still ? 0 : smooth(heed, 0, 0.35)
      pose.heed = Math.max(mind, longing * (1 - mind))
      const [ex, ez] = longing * (1 - mind) > mind ? amber : touched
      const quick = still ? 1 : 1 - Math.exp(-7 * passed)
      pose.gaze = [pose.gaze[0] + (ex - pose.gaze[0]) * quick, pose.gaze[1] + (ez - pose.gaze[1]) * quick]
      pose.lift += 0.3 * longing * (1 - mind) * (still ? 1 : 0.5 + 0.5 * Math.sin(time * 1.9))
      // A turn on the spot when the last of the three is found.
      const twirl = still ? 0 : 2 * Math.PI * smooth(spin, 0, 1)
      pose.merry = !film && !still && glad(trip.from) ? 1 : 0
      pose.time = still ? 0.6 : time
      const under = film ? (u < 0.5 ? from : to) : u < 0.5 ? from : to
      const heaved = (x: number, z: number) => {
        let y = plate.floor(x, z) + ridge(x, z, under, tried, w) * 0.75
        if (pace.y > 0.0005) y += plate.swinging(u < 0.2 ? from : to, x, z) * pace.y * Math.sin(pace.z)
        return y
      }
      // Its body never hangs over a hole or over the edge.
      const [sx, sz] = plate.firm(pose.x, pose.z, 0.62)
      crab.pose({ ...pose, x: sx, z: sz, yaw: pose.yaw + twirl }, heaved, firm)
      if (picture.eye) crab.hold(picture.eye as T.PerspectiveCamera, innerHeight)
      follow.draw(violin, sx, plate.floor(sx, sz) + 0.4, sz)
      if (!film) parts.show(trip.progress < 0.92 ? trip.from.got : trip.to.got)
      const tone = film ? 0 : (moving ? from + (to - from) * smooth(u, 0, 0.62) : to) + hand.turned * 0.19
      mooring.draw(time, tone, film?.home ?? 0)
      pegs.forEach((peg, i) => {
        peg.rotation.x = (i < 2 ? -1 : 1) * (0.42 * tone + (film?.wound[i] ?? 0))
      })
      if (film) end.tie(time)
      else wood.strings.draw(time, slack, reply.quiver)
      if (!still && (moving || lever.busy || film?.busy || speed || spin < 1)) v.world.invalidate(true)
    },
    hit(key, at) {
      const seen = at.lengthSq() > 0
      const p = seen ? violin.worldToLocal(at.clone()) : undefined
      if (key in levers) {
        free()
        lever.drop()
        if (!v.ending) touch(key, at)
      } else if (key === 'listen-up' || key === 'listen-down') {
        if (!v.ending) lever.listen(key === 'listen-up' ? 1 : -1)
      } else if (p && (key === 'sand' || (key === 'crack' && meant(p.x, p.z) >= 0))) tap(p.x, p.z)
      else if (key.startsWith('sand-')) {
        // A part can lie on lines of several notes. The one in the sand counts.
        const i = Number(key.slice(5)),
          k = part(i)
        go(reach(trip.state.at).find((j) => j === i || (k >= 0 && part(j) === k)) ?? i)
      } else if (reply.hit(key, p) && p) look(p.x, p.z)
      v.world.invalidate(true)
    },
  }
}
const slack = [0, 0, 0, 0]
