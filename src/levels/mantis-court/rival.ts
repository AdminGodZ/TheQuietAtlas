import * as T from 'three'
import { glide } from '../../world/isles/travel'
import { clamp } from '../../world/motion'
import { sequence } from '../../world/random'
import type { Mantis } from './mantis'
import { waiting, type Stance } from './mantis'
import { idle, posed, span, stanceAt, striking, type Manner } from './manners'

// The mantis as an actor. It stands on its pad, thinks, leaps at a stem, strikes in
// passing and is back before the stem has met the water.
export interface Spot {
  at: T.Vector3
  yaw: number
  size: number
}
const spare = new T.Vector3(),
  up = new T.Vector3(0, 1, 0)
export function rival(host: Mantis, land: () => void) {
  const random = sequence(77)
  const home: Spot = { at: new T.Vector3(), yaw: 0, size: 1 }
  // Where the point of its blade is when its arm is out.
  host.hold(striking)
  const reach = host
    .blade(-1)
    .position.clone()
    .add(new T.Vector3(0, -0.03, 0.11))
  host.hold(waiting)
  let act: Manner | '' = '',
    from: Stance = waiting,
    now: Stance = waiting,
    time = 0,
    rest = 5,
    last: Manner | '' = '',
    watch: T.Vector3 | null = null,
    watching = 0
  let leap: {
    a: T.Vector3
    b: T.Vector3
    lift: number
    yaw: [number, number]
    size: [number, number]
    t: number
    span: number
    back: boolean
  } | null = null
  const at = new T.Vector3()
  let yaw = 0,
    size = 1,
    air = 0
  function perform(name: Manner) {
    act = name
    from = now
    time = 0
  }
  function jump(to: T.Vector3, turn: number, long: number, lift: number, back: boolean, wide = size) {
    leap = {
      a: at.clone(),
      b: to.clone(),
      lift,
      yaw: [yaw, yaw + Math.atan2(Math.sin(turn - yaw), Math.cos(turn - yaw))],
      size: [size, wide],
      t: 0,
      span: long,
      back,
    }
  }
  const actor = {
    get at() {
      return at
    },
    get aloft() {
      return leap !== null || air > 0
    },
    perform,
    // Look at something for a while, instead of at the player.
    watch(p: T.Vector3 | null, seconds = 1) {
      watch = p?.clone() ?? null
      watching = seconds
    },
    // Put it on its pad without any motion.
    stand(spot: Spot, name: 'bow' | 'waiting' = 'waiting') {
      Object.assign(home, { at: spot.at.clone(), yaw: spot.yaw, size: spot.size })
      at.copy(home.at)
      yaw = home.yaw
      size = home.size
      leap = null
      air = 0
      act = ''
      now = posed[name]
      watch = null
      rest = 4 + 4 * random()
    },
    // The leap ends where the blade meets the stem. "side" tells from which side it comes.
    strike(target: T.Vector3, face: number, side: number, long: number) {
      const turn = face + side * (Math.PI / 2 + 0.42)
      const to = target.clone().sub(spare.copy(reach).multiplyScalar(size).applyAxisAngle(up, turn))
      actor.watch(target, long + 0.2)
      perform('fly')
      jump(to, turn, long, 0.35, false)
    },
    hit() {
      perform('strike')
    },
    // Back to its pad, or on to another one.
    settle(long: number, spot?: Spot, lift = 0.5) {
      if (spot) Object.assign(home, { at: spot.at.clone(), yaw: spot.yaw, size: spot.size })
      if (act !== 'strike') perform('fly')
      jump(home.at, home.yaw, long, lift, true, home.size)
    },
    tick(dt: number) {
      time += dt
      if (act) {
        now = stanceAt(act, from, time)
        if (time >= span(act)) act = ''
      } else if (!leap) {
        rest -= dt
        if (rest < 0) {
          const next = idle.filter((n) => n !== last)
          last = next[Math.floor(random() * next.length)]!
          perform(last)
          rest = span(last) + 5 + 8 * random()
        }
      }
      if (watching > 0 && (watching -= dt) <= 0) watch = null
      if (!leap) return
      leap.t += dt
      const u = clamp(leap.t / leap.span, 0, 1)
      // Out like an arrow, back like a petal.
      const f = leap.back ? glide(u) * 0.55 + u * u * 0.45 : 1 - (1 - u) ** 1.7
      at.lerpVectors(leap.a, leap.b, f)
      at.y += leap.lift * 4 * f * (1 - f)
      yaw = leap.yaw[0] + (leap.yaw[1] - leap.yaw[0]) * glide(clamp(u * 1.25, 0, 1))
      size = leap.size[0] + (leap.size[1] - leap.size[0]) * u
      air = leap.back ? 1 - u : u
      if (u < 1) return
      if (leap.back) {
        air = 0
        rest = 3.5 + 5 * random()
        perform('land')
        land()
      }
      leap = null
    },
    // "float" is how high the water carries its pad.
    draw(clock: number, float: number, eye: T.Vector3, still: boolean) {
      const { root } = host
      root.position.copy(at)
      root.position.y += float * (1 - air)
      root.rotation.y = yaw
      root.scale.setScalar(size)
      root.updateMatrixWorld()
      host.regard(watch ?? eye, still ? 1 : watch ? 0.2 : 0.09)
      host.hold(now, still ? 0 : clock)
    },
  }
  return actor
}
export type Rival = ReturnType<typeof rival>
