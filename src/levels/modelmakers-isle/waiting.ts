import * as T from 'three'
import type { Models } from '../../world/models'
import { chain } from './chain'
import { crowd } from './crew'
import layout from './layout.json'
import { beacon, bridged, complete, gap as chasm, harbour, ruler, teapot, type Desk } from './rules'
import { call, glimmer } from './signal'
import { flame } from './tumbler'

// The skipper wants to sail and the keeper wants to go home to the lighthouse.
// Where they stand and what they look at tells what is still missing, on the
// island and in every model of it.
const spots = layout.crew
const vector = (p: readonly number[]) => new T.Vector3(p[0], p[1], p[2])
const mud = vector(spots.mud),
  spout = vector(spots.spout),
  gap = vector(spots.gap),
  lamp = vector(spots.lamp),
  sea = vector(spots.sea)

/** Everything the skipper is waiting for. Without water nothing else matters. */
export function wanted(s: Desk) {
  if (complete(s)) return [sea]
  if (!s.sea) return [mud]
  return [
    ...(s.at[teapot] === harbour ? [spout] : []),
    ...(bridged(s) ? [] : [gap]),
    ...(beacon(s) ? [] : [lamp]),
  ]
}

const glance = 4.5 // seconds for each thing
const ease = (x: number) => T.MathUtils.smootherstep(x, 0, 1)
const from = new T.Vector3(),
  to = new T.Vector3(),
  eye = new T.Vector3(),
  local = new T.Matrix4()

export function waiting(root: T.Object3D, parts: Models, levels: readonly number[]) {
  const boat = parts.piece('Boat')
  const mouse = parts.piece('Skipper', boat),
    scope = parts.piece('SkipperTop', mouse),
    hook = parts.piece('BowLamp', boat)
  const mole = parts.piece('Keeper'),
    head = parts.piece('KeeperHead', mole),
    hand = parts.piece('KeeperLamp', mole)
  mouse.scale.setScalar(0.94)
  hook.position.copy(vector(spots.bow))
  for (const o of [boat, mole]) crowd(o, levels)
  const lights = [
    [hook, 1.25],
    [hand, 1],
  ].map(([lantern, k]) => {
    const wick = new T.Group()
    wick.position.y = -0.225 * (k as number)
    wick.scale.setScalar(0.72 * (k as number))
    ;(lantern as T.Object3D).add(wick)
    const fire = flame(wick)
    fire.levels(levels)
    const glow = glimmer(wick, levels)
    glow.mesh.position.y = 0.06
    return { fire, glow }
  }) as [Light, Light]
  const rope = chain(root, parts.piece('Link'), levels)
  const ring = new T.Vector3()
  const stern = () => boat.localToWorld(ring.set(0, 0.45, -layout.boat.length / 2 - 0.05))
  let state!: Desk
  let targets = [mud]
  let stuck = false

  /** Boat, skipper and lamps at a moment. */
  function pose(time: number) {
    const [x, y, z] = state.sea ? layout.boat.afloat : layout.boat.dry
    if (state.sea) {
      // It wants to be off. If something holds the chain, it tugs at it.
      const tug = stuck ? 0.1 + 0.05 * Math.sin(time * 1.9) ** 3 : 0.02 * Math.sin(time * 0.6)
      boat.position.set(x!, y! + 0.025 * Math.sin(time * 1.1), z! + tug)
      boat.rotation.set(stuck ? 0.035 + 0.012 * Math.sin(time * 1.9) : 0, 0, 0.02 * Math.sin(time * 0.8))
    } else {
      boat.position.set(x!, y!, z!)
      boat.rotation.set(0, 0.03, layout.boat.heel)
    }
    boat.updateMatrixWorld(true)
    // The skipper looks from one missing thing to the next.
    const n = targets.length
    const turn = time / glance
    const now = targets[Math.floor(turn) % n]!,
      last = targets[(Math.floor(turn) + n - 1) % n]!
    local.copy(boat.matrixWorld).invert()
    const aim = (p: T.Vector3, out: T.Vector3) =>
      out
        .copy(p)
        .applyMatrix4(local)
        .sub(mouse.position)
        .sub(eye.set(0, 0.62, 0))
    aim(last, from)
    aim(now, to)
    const f = ease(Math.min(1, ((turn % 1) * glance) / 0.9))
    const yaw = Math.atan2(from.x, from.z),
      next = Math.atan2(to.x, to.z)
    const round = Math.atan2(Math.sin(next - yaw), Math.cos(next - yaw))
    const rise = (v: T.Vector3) => Math.atan2(v.y, Math.hypot(v.x, v.z))
    mouse.rotation.set(0, yaw + round * f, state.sea ? 0 : -0.1)
    const lift = T.MathUtils.lerp(rise(from), rise(to), f)
    scope.rotation.set(-T.MathUtils.clamp(lift, -0.72, 0.62) + 0.012 * Math.sin(time * 1.4), 0, 0)
    // The lamp hangs upright whatever the boat does.
    hook.rotation.set(-boat.rotation.x, 0, -boat.rotation.z + 0.05 * Math.sin(time * 1.3))
    const question = state.sea ? (complete(state) ? 1 : call(time)) : 0
    lights[0].fire.mesh.visible = question > 0.4
    lights[0].glow.shine(question)
  }

  return {
    boat,
    show(s: Desk) {
      state = s
      targets = wanted(s)
      stuck = s.at[teapot] === harbour
      const home = bridged(s)
      mouse.position.fromArray(s.sea ? spots.skipper : spots.aground)
      // Something other than a bridge in the gap needs room.
      const full = s.at.some((place, i) => place === chasm && i !== ruler)
      const [x, y, z, yaw] = home ? (beacon(s) ? spots.home : spots.under) : full ? spots.back : spots.wait
      mole.position.set(x!, y!, z!)
      mole.rotation.y = yaw!
      pose(0)
      rope.lay(stern(), stuck ? spots.foot : null, s.sea)
    },
    animate(time: number) {
      pose(time)
      rope.pull(stern())
      const lit = beacon(state),
        home = bridged(state)
      // The keeper looks up at the lighthouse, and down at what is in the way.
      const down = home ? 0 : ease(Math.min(1, Math.max(0, Math.sin(time * 0.5) * 2)))
      const up = home && lit ? 0.05 : home ? -0.62 : lit ? -0.4 : -0.24
      head.rotation.set(
        up + (0.36 - up) * down + 0.02 * Math.sin(time * 1.1),
        0.12 * Math.sin(time * 0.43),
        0,
      )
      const wave = home && lit ? 0.35 * Math.sin(time * 2.6) : 0.07 * Math.sin(time * 1.6)
      hand.rotation.set(0.05 * Math.sin(time * 1.2), 0, wave)
      lights[1].glow.shine(0.55 + 0.12 * Math.sin(time * 5.3) + (home && lit ? 0.35 : 0))
    },
    dispose() {
      rope.dispose()
    },
  }
}
type Light = { fire: ReturnType<typeof flame>; glow: ReturnType<typeof glimmer> }
