import * as T from 'three'
import { skyTime } from '../../world/materials'
import { journey } from '../../world/isles/travel'
import type { Visit } from '../../world/isles/stage'
import {
  complete,
  initial,
  lineAt,
  note,
  notes,
  pack,
  places,
  reach,
  step,
  tune,
  unpack,
  walk,
  type Air,
} from './rules'
import type { Instrument } from './instrument'
import type { Plate } from './plate'
import type { Pose } from './crab'
import { trail, type Trail } from './trail'
import { whereabouts } from './tour'

export const settling = 2
const hurry = 7.5 // metres a second
const refusal = 1.25

// Half a turn makes no difference to a crab that walks sideways.
const nearest = (angle: number, to: number, round: number) => angle + Math.round((to - angle) / round) * round

// The course of the puzzle: the note that sounds, the sand that follows it, and
// the crab that follows the sand.
export function performance(v: Visit, violin: T.Group, plate: Plate, wood: Instrument) {
  const { voice, sand, crab, mooring, parts } = wood
  const pace = voice.pace.value,
    figure = voice.notes.value
  // It likes to stand where the sand lies deep, not at the very end of a line.
  const berths = new Map<number, [number, number]>()
  function berth(i: number) {
    let b = berths.get(i)
    if (!b) {
      const p = places[i]!
      const deep = (x: number, z: number) => plate.drift(p.note, x, z)
      let best = -Infinity
      b = [p.x, p.z]
      for (let dx = -5; dx <= 5; dx++)
        for (let dz = -5; dz <= 5; dz++) {
          const x = p.x + dx * step,
            z = p.z + dz * step,
            off = Math.hypot(dx, dz) * step
          if (off > 1.01 || lineAt(p.note, x, z) !== p.piece || plate.room(x, z) < 0.62) continue
          const e = 0.3
          const sand = deep(x, z) + (deep(x + e, z) + deep(x - e, z) + deep(x, z + e) + deep(x, z - e)) / 2
          if (sand - 0.16 * off > best) [best, b] = [sand - 0.16 * off, [x, z]]
        }
      berths.set(i, b)
    }
    return b
  }
  const ways = new Map<string, Trail>()
  function way(from: Air, to: Air) {
    const key = from.at + ' ' + to.at
    let t = ways.get(key)
    if (!t) {
      const { note: n } = places[from.at]!
      t = trail(n, berth(from.at), berth(to.at), (x, z) => plate.drift(n, x, z))
      ways.set(key, t)
    }
    return t
  }
  const trip = journey<Air>(v, { initial, pack, unpack, complete }, (from, to) =>
    note(from) === note(to) ? Math.min(2.4, 0.4 + way(from, to).length / hurry) : settling,
  )
  const pose: Pose = { x: 0, z: 0, yaw: 0, walked: 0, pace: 0, shaken: 0, raised: 0, time: 0 }
  let phase = 0,
    began = -100,
    walked = 0,
    refused = 0,
    tried = 0,
    dt_ = 0
  function show(from: number, to: number, other: number) {
    if (figure.x === from && figure.y === to && figure.z === other) return
    if (figure.x !== from || figure.y !== to) {
      if (from !== to) began = skyTime.value - trip.progress * settling
    }
    figure.set(from, to, other)
    sand.figure(from, to, other)
  }
  // Along the line it stands on, and looking towards the player where it can.
  function rest(s: Air) {
    const { note: n } = places[s.at]!
    const [x, z] = berth(s.at)
    const e = 0.4
    const gx = plate.swinging(n, x + e, z) - plate.swinging(n, x - e, z),
      gz = plate.swinging(n, x, z + e) - plate.swinging(n, x, z - e)
    const yaw = Math.atan2(gx, gz)
    return Math.sin(yaw) * -0.6 + Math.cos(yaw) * 0.8 < 0 ? yaw + Math.PI : yaw
  }
  function stand() {
    const [x, z] = berth(trip.state.at)
    Object.assign(pose, { x, z, pace: 0, yaw: rest(trip.state) })
  }
  const point = new T.Vector3()
  const firm = (x: number, z: number) => plate.firm(x, z, 0.07)
  function change(next: Air, way_ = 0) {
    if (next === trip.state) {
      // The belly will not take this note while the crab stands in its way.
      const n = note(trip.state) + way_
      if (way_ && n >= 0 && n < notes && !v.world.still) {
        refused = refusal
        tried = n
      }
    } else trip.change(next)
  }
  function tap(at: T.Vector3) {
    const p = violin.worldToLocal(point.copy(at))
    const here = places[trip.state.at]!
    const line = lineAt(here.note, p.x, p.z)
    if (line && line !== here.piece) return
    let best = -1,
      least = 2.4
    for (const i of reach(trip.state.at)) {
      const d = Math.hypot(places[i]!.x - p.x, places[i]!.z - p.z)
      if (d < least) [best, least] = [i, d]
    }
    if (best >= 0) change(walk(trip.state, best))
  }
  return {
    reset(text: string) {
      trip.reset(text)
      figure.set(-1, -1, -1)
      began = -100
      refused = 0
      stand()
    },
    settle() {
      trip.settle()
      refused = 0
      stand()
    },
    tick(dt: number) {
      trip.tick(dt)
      phase += dt
      dt_ += dt
      refused = Math.max(0, refused - dt)
    },
    draw(time: number) {
      const { still } = v.world
      const from = note(trip.from),
        to = note(trip.to),
        u = trip.progress
      const moving = from !== to && !still
      show(from, to, refused > 0 ? tried : to)
      pace.x = moving ? u : 1
      const loud = moving ? Math.min(1, u * 9) * (1 - Math.min(1, Math.max(0, (u - 0.25) / 0.7))) ** 2 : 0
      const shy = refused > 0 ? Math.sin((1 - refused / refusal) * Math.PI) : 0
      pace.y = still ? 0 : 0.3 * loud + 0.12 * shy + 0.006
      pace.z = phase * 6.2832 * 6.3
      pace.w = 0.55 * shy
      sand.beat.set(moving ? began : -100, settling, still ? 0 : 0.1 + 0.3 * shy, moving ? 0.62 : 0)

      // The crab. It walks the sand sideways and holds on while the sand moves.
      let speed = 0,
        goal = rest(trip.to)
      if (from === to && u < 1 && trip.from.at !== trip.to.at) {
        const path = way(trip.from, trip.to)
        const f = u * u * (3 - 2 * u)
        const s = f * path.length
        const [x, z] = path.at(s),
          [ax, az] = path.at(Math.max(0, s - 0.25)),
          [bx, bz] = path.at(Math.min(path.length, s + 0.25))
        pose.x = x
        pose.z = z
        goal = nearest(Math.atan2(az - bz, bx - ax), pose.yaw, Math.PI)
        const ahead = (bx - ax) * Math.cos(pose.yaw) - (bz - az) * Math.sin(pose.yaw)
        speed = Math.sign(ahead) * 6 * u * (1 - u) * hurry
      } else {
        // While the sand runs it holds on. Then it shuffles over to the new line.
        const [ax, az] = berth(trip.from.at),
          [bx, bz] = berth(trip.to.at)
        const h = from === to ? 1 : T.MathUtils.clamp((u - 0.6) / 0.34, 0, 1)
        const f = h * h * (3 - 2 * h)
        pose.x = ax + (bx - ax) * f
        pose.z = az + (bz - az) * f
        if (h < 1) {
          goal = pose.yaw
          const ahead = (bx - ax) * Math.cos(pose.yaw) - (bz - az) * Math.sin(pose.yaw)
          speed = (Math.sign(ahead) * Math.hypot(bx - ax, bz - az) * 6 * h * (1 - h)) / (0.34 * settling)
        }
      }
      goal = nearest(goal, pose.yaw, 2 * Math.PI)
      const most = (speed ? 9 : 4.5) * dt_
      pose.yaw = still ? goal : pose.yaw + T.MathUtils.clamp(goal - pose.yaw, -most, most)
      walked += speed * dt_
      pose.walked = walked
      pose.pace = speed
      pose.shaken = still ? 0 : Math.max(loud * 0.5, shy)
      pose.time = still ? 0.6 : time
      const heaved = (x: number, z: number) => {
        let y = plate.floor(x, z) + plate.drift(u < 0.5 ? from : to, x, z) * 0.75
        if (pace.y > 0.0005) y += plate.swinging(u < 0.2 ? from : to, x, z) * pace.y * Math.sin(pace.z)
        return y
      }
      // Its body never hangs over a hole or over the edge.
      const [sx, sz] = plate.firm(pose.x, pose.z, 0.62)
      crab.pose({ ...pose, x: sx, z: sz }, heaved, firm)
      whereabouts.set(sx, plate.floor(sx, sz) + 0.4, sz)
      parts.show(trip.progress < 0.92 ? trip.from.got : trip.to.got)
      mooring.draw(time, moving ? from + (to - from) * Math.min(1, u * 1.6) : to)
      dt_ = 0
    },
    hit(key: string, at: T.Vector3) {
      if (key === 'peg-up' || key === 'peg-down') {
        const up = key === 'peg-up' ? 1 : -1
        change(tune(trip.state, up), up)
      } else if (key === 'tuner') {
        // Pushing the rim on one side turns the wheel up, on the other down.
        const { camera, target } = v.world
        mooring.screw.getWorldPosition(point)
        const side = (at.x - point.x) * (camera.z - target.z) - (at.z - point.z) * (camera.x - target.x)
        const up = side > 0 ? 1 : -1
        change(tune(trip.state, up), up)
      } else if (key === 'hermit') mooring.knock()
      else if (key === 'sand') tap(at)
      else if (key.startsWith('sand-')) change(walk(trip.state, Number(key.slice(5))))
      v.world.invalidate(true)
    },
  }
}
