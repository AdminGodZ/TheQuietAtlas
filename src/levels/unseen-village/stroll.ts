import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import { action } from '../../world/craft'
import { clamp } from '../../world/motion'
import { journey, phase } from '../../world/isles/travel'
import { places, rules } from './places'
import { lighting, water, weather } from './air'
import { spilling, pouring } from './canal'
import type { lamplighter } from './badger'
import type { flames } from './flames'
import site from './layout.json' with { type: 'json' }

type State = ReturnType<typeof rules.initial>
const { low, high } = site.canal
const turning = 2.8,
  pace = 0.85

export function stroll(
  v: Visit,
  audio: Song,
  scene: {
    light: (lit: number[], finale: number) => void
    raft: T.Object3D
    badger: ReturnType<typeof lamplighter>
    lodgers: () => void
    fires: ReturnType<typeof flames>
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
  const between = (a: State, b: State) =>
    a.sky !== b.sky ? turning : Math.max(1, rules.route(a, b.at).length - 1) * pace
  const trip = journey<State>(v, rules, between)
  let walked = 0,
    going = 0
  const point = new T.Vector3(),
    next = new T.Vector3()
  function spot(i: number, target: T.Vector3) {
    return target.fromArray(places.spots[i]!)
  }
  function pose() {
    const { from, to, progress } = trip
    const f = phase(progress, 0, 1)
    const air = [0, 0, 0, 0]
    air[from.sky]! += 1 - f
    air[to.sky]! += f
    weather.value.fromArray(air)
    water.level.value = T.MathUtils.lerp(from.high ? high : low, to.high ? high : low, f)
    water.ice.value = clamp(air[2]! * 1.5 - 0.5, 0, 1)
    pouring.value = air[1]!
    const way = from.sky === to.sky && from.at !== to.at ? rules.route(from, to.at) : [to.at]
    const along = progress * Math.max(0, way.length - 1)
    const leg = Math.min(way.length - 2, Math.floor(along))
    const { group } = scene.badger
    going = 0
    if (way.length > 1 && progress < 1) {
      spot(way[leg]!, point)
      spot(way[leg + 1]!, next).sub(point)
      const length = next.length()
      group.rotation.y = Math.atan2(next.x, next.z)
      point.addScaledVector(next, along - leg)
      walked = (along - leg) * length
      going = clamp(Math.min(along, way.length - 1 - along) * 6, 0, 1)
    } else {
      spot(to.at, point)
      // At rest he turns to whoever is looking, a little towards the village.
      group.rotation.y = to.at < 9 ? 0.42 : -0.5
    }
    group.position.copy(point)
    const lit = places.lamps.map((place, i) => {
      if (from.lit & (1 << i)) return 1
      if (!(to.lit & (1 << i))) return 0
      const step = way.indexOf(place)
      return progress >= 1 ? 1 : clamp((along - step + 0.2) / 1.1, 0, 1)
    })
    const last = rules.complete(to) ? clamp(v.celebration / 4, 0, 1) : 0
    scene.light(lit, last)
    places.lampAt.forEach(([x, y, z], i) => scene.fires(i, [x, y - 0.4, z], 0.19 * lit[i]!))
    const { at, tall } = site.tower
    scene.fires(5, [at[0]!, at[1]! + tall + 0.75, at[2]!], 0.7 * last)
    scene.lodgers()
    // The raft waits where the lamplighter left it.
    const side = [5, 3, 4, 6, 7, 8, 9, 10, 11, 12].includes(to.at) ? 5 : 1
    const [x, , z] = places.spots[side]!
    scene.raft.position.x = x + (side === 5 ? 0.1 : 0.45)
    scene.raft.position.z = z + 0.95
    scene.raft.rotation.y = side === 5 ? 0.12 : 0.72
    v.world.setLight?.(lighting())
  }
  let was = ''
  return {
    get state() {
      return trip.state
    },
    ready: trip.ready,
    reset(text: string) {
      trip.reset(text)
      was = ''
      pose()
    },
    tick: trip.tick,
    settle: trip.settle,
    hit(key: string) {
      const [kind, n] = key.split('-')
      if (kind === 'sky' && trip.change(rules.turn(trip.state, +n!))) audio.play('water')
      if (kind === 'place') trip.change(rules.walk(trip.state, +n!))
    },
    draw(t: number) {
      const now = [trip.progress, trip.to.sky, trip.to.at, trip.to.lit, v.celebration].join()
      if (now !== was) {
        was = now
        pose()
        v.world.invalidate(true)
      }
      scene.badger.pose(walked, going, t)
      scene.fires(4, scene.badger.tip(), 0.075)
    },
    spilling,
  }
}
