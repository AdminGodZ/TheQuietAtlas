import * as T from 'three'
import type { Models } from '../../world/models'
import { chain } from './chain'
import { actor } from './crew'
import layout from './layout.json'
import { beacon, bridged, complete, gap as chasm, harbour, ruler, teapot, type Desk } from './rules'
import { call, glimmer } from './signal'
import { stir } from './stir'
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

const { sin, cos, atan2, hypot, max, min, abs, PI } = Math
const alone = [0] as const
// When nothing but the teapot is left, the boat will not wait any longer. It
// takes a run, the chain below the teapot stops it with a jerk, and it swings back.
const again = 5 // seconds from one jerk to the next
const { smoothstep } = T.MathUtils
/** How far the boat has run into its chain, from 0 at the back to 1 where it is taut. */
const run = (t: number) => (t < 4.1 ? 1 - smoothstep(t, 0.45, 1.8) : ((t - 4.1) / 0.9) ** 2)
const freed = (s: Desk) => beacon(s) && bridged(s) && s.sea
const glance = 4.5 // seconds for each thing
const skip = (t: number) => (t < 0.9 ? 0.16 * abs(sin((PI * t) / 0.45)) : 0)
const ease = (x: number) => T.MathUtils.smootherstep(x, 0, 1)
const [wetX, wetY, wetZ] = layout.boat.afloat as [number, number, number],
  [, dryY] = layout.boat.dry as [number, number, number]
const bed = layout.dock.floor
const stern0 = wetZ - layout.boat.length / 2 - 0.05
// The keeper's way home, in steps he takes at an even pace.
const road = [spots.back, spots.wait, [11.9, 2.14, -3.05], [13.2, 1.9, -3.2], spots.under].map(vector)
const from = new T.Vector3(),
  to = new T.Vector3(),
  eye = new T.Vector3(),
  local = new T.Matrix4()

const route = new T.CatmullRomCurve3(
  (layout.boat.route as [number, number][]).map(([x, z]) => new T.Vector3(x, 0, z)),
)
const long = route.getLength()
const d3 = (sail: number) => T.MathUtils.smoothstep(sail, 0.4, 3)

export function waiting(root: T.Object3D, parts: Models, levels: readonly number[]) {
  const hull = actor(parts, 'Boat', levels),
    boat = hull.root
  const body = actor(parts, 'Skipper', levels, { host: boat }),
    mouse = body.root
  const top = actor(parts, 'SkipperTop', levels, { host: mouse }),
    scope = top.root
  const bow = actor(parts, 'BowLamp', levels, { host: boat }),
    hook = bow.root
  const old = actor(parts, 'Keeper', levels),
    mole = old.root
  const face = actor(parts, 'KeeperHead', levels, { host: mole }),
    head = face.root
  const held = actor(parts, 'KeeperLamp', levels, { host: mole }),
    hand = held.root
  mouse.scale.setScalar(0.94)
  hook.position.copy(vector(spots.bow))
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
    return { fire, glow, wick }
  }) as [Light, Light]
  let gone = false
  const rope = chain(root, parts.piece('Link'), levels)
  const ring = new T.Vector3()
  const stern = () => boat.localToWorld(ring.set(0, 0.45, -layout.boat.length / 2 - 0.05))
  let state!: Desk
  let targets = [mud]
  // How full the dock is, how far the boat has sailed, how long ago the ground shook.
  const hail = [9, 9]
  let tide = 0,
    sail = 0,
    shaken = 9,
    force = 0
  // Where the boat lies in the dock, forward of its place, and when it last ran into its chain.
  let ahead = 0,
    turnOf = 0,
    keen = 0,
    jerk = 9,
    clock = 0
  // Where the keeper is on the road, where he wants to be, and whether he sees a bridge.
  let step = 1,
    aim = 1,
    crossing = false,
    // The teapot is in somebody's hand, and the chain below it is free.
    lifted = false

  const caught = () => !lifted && state.at[teapot] === harbour
  const eager = () => caught() && freed(state) && tide >= 1 && sail === 0
  /** Where the boat wants to be. As long as the chain is caught, it ends where the chain does. */
  function berth(time: number) {
    if (!caught() || tide < 1) return 0.02 * sin(time * 0.6)
    const end = max(-0.1, min(0.55, rope.reach(ring.set(wetX, wetY + 0.45, wetZ)) - stern0))
    if (!eager()) return end - 0.05 + 0.05 * sin(time * 1.9) ** 3
    // Behind it is the wall of the dock.
    return max(-0.48, end - 0.6 * (1 - run(turnOf)))
  }

  /** Boat, skipper and lamps at a moment. */
  function pose(time: number) {
    const stuck = caught()
    const y = max(dryY, (bed + 0.05) * (1 - tide) + wetY)
    // It rights itself as soon as the water carries it.
    const float = T.MathUtils.smoothstep(y, dryY + 0.02, dryY + 0.34)
    const calm = (1 - float) * layout.boat.heel
    // While the water comes in it dances.
    const bob = float * (tide < 1 ? 4 : 1)
    // The bow goes down when the chain pulls at the stern.
    const jolt = Math.exp(-2.6 * jerk) * cos(jerk * 8)
    const strain = eager() ? 0.05 * run(turnOf) + 0.075 * jolt : 0.035 + 0.012 * sin(time * 1.9)
    boat.position.set(wetX, y + 0.025 * bob * sin(time * 1.1), wetZ + float * ahead)
    boat.rotation.set(
      stuck ? float * strain : 0,
      0.03 * (1 - float) + 0.03 * jolt,
      calm + 0.02 * bob * sin(time * 0.8) + 0.05 * bob * (1 - tide) * sin(time * 2.1),
    )
    if (sail > 0) {
      // Out through the gates, around the lighthouse and away to the open sea.
      const d = min(0.999, (1.9 * (sail - 1.6 * (1 - Math.exp(-sail / 1.6)))) / long)
      route.getPointAt(d, eye)
      boat.position.x = eye.x
      boat.position.z = eye.z
      route.getTangentAt(d, eye)
      const yaw = atan2(eye.x, eye.z)
      route.getTangentAt(min(1, d + 0.02), eye)
      boat.rotation.y = yaw
      boat.rotation.x -= 0.035 * min(1, sail)
      boat.rotation.z += 0.03 * sin(sail * 1.7) - 0.8 * (atan2(eye.x, eye.z) - yaw)
      stir.trail.value.set(boat.position.x, boat.position.z, sin(yaw), cos(yaw))
    }
    stir.trailing.value = d3(sail)
    // The sea of a model ends at its frame.
    gone = sail > 0 && boat.position.x > 18.6
    for (const n of [lights[0].fire, lights[0].glow]) n.levels(gone ? alone : levels)
    boat.updateMatrixWorld(true)
    // The skipper looks from one missing thing to the next.
    const n = targets.length
    const turn = time / glance
    const now = targets[Math.floor(turn) % n]!,
      last = targets[(Math.floor(turn) + n - 1) % n]!
    mouse.position.fromArray(spots.aground).lerp(eye.fromArray(spots.skipper), float)
    // Everybody jumps when a giant comes down.
    const hop = shaken < 0.55 ? force * 0.3 * sin((PI * shaken) / 0.55) : 0
    mouse.position.y += hop + skip(hail[0]!)
    local.copy(boat.matrixWorld).invert()
    const aimAt = (p: T.Vector3, out: T.Vector3) =>
      out
        .copy(p)
        .applyMatrix4(local)
        .sub(mouse.position)
        .sub(eye.set(0, 0.62, 0))
    aimAt(last, from)
    aimAt(now, to)
    const f = ease(min(1, ((turn % 1) * glance) / 0.9))
    const yaw = atan2(from.x, from.z),
      next = atan2(to.x, to.z)
    const round = atan2(sin(next - yaw), cos(next - yaw))
    const rise = (v: T.Vector3) => atan2(v.y, hypot(v.x, v.z))
    mouse.rotation.set(0, yaw + round * f, -0.1 * (1 - float))
    const lift = T.MathUtils.lerp(rise(from), rise(to), f)
    scope.rotation.set(-T.MathUtils.clamp(lift, -0.72, 0.62) + 0.012 * sin(time * 1.4) - 0.4 * hop, 0, 0)
    // The lamp hangs upright whatever the boat does.
    hook.rotation.set(-boat.rotation.x, 0, -boat.rotation.z + 0.05 * sin(time * 1.3))
    const question = state.sea && tide >= 1 ? (complete(state) ? 1 : call(time)) : 0
    lights[0].fire.mesh.visible = question > 0.4
    lights[0].glow.shine(question)
  }
  function stand() {
    const home = step > 3.99 && beacon(state)
    const i = min(road.length - 2, Math.floor(step)),
      f = step - i
    mole.position.lerpVectors(road[i]!, road[i + 1]!, f)
    const moving = abs(aim - step) > 0.001
    const way = eye.subVectors(road[i + 1]!, road[i]!).multiplyScalar(aim < step ? -1 : 1)
    let yaw = atan2(way.x, way.z)
    if (!moving) yaw = home ? spots.home[3]! : step > 3.5 ? spots.under[3]! : spots.wait[3]!
    if (home && !moving) mole.position.fromArray(spots.home)
    const turn = atan2(sin(yaw - mole.rotation.y), cos(yaw - mole.rotation.y))
    mole.rotation.y += moving ? turn * 0.2 : turn * 0.1
    if (moving) {
      mole.position.y += 0.06 * abs(sin(step * 9.5))
      // Without a bridge below him he has to jump.
      if (!crossing && step > 1 && step < 3) mole.position.y += 1.5 * sin((PI * (step - 1)) / 2)
    }
    mole.rotation.z = moving ? 0.07 * sin(step * 9.5) : 0
    mole.position.y += skip(hail[1]!)
    if (shaken < 0.5) mole.position.y += force * 0.24 * sin((PI * shaken) / 0.5)
  }
  const place = (s: Desk) => {
    // Something other than a bridge in the gap needs room.
    const full = s.at.some((at, i) => at === chasm && i !== ruler)
    return bridged(s) ? 4 : full ? 0 : 1
  }

  return {
    boat,
    list: [hull, body, top, bow, old, face, held].flatMap((a) => a.list),
    /** What sails away, and whether it has left the sea of the model. */
    afloat: new Set([hull, body, top, bow].flatMap((a) => a.list)),
    skipper: mouse,
    keeper: mole,
    /** One of them has been touched and waves back. */
    hop(who: number) {
      hail[who] = 0
    },
    get gone() {
      return gone
    },
    /** Where the lamps of the skipper and the keeper are. */
    lamps: lights.map((l) => l.wick),
    /** Everything as it is once all has come to rest. */
    show(s: Desk) {
      state = s
      lifted = false
      targets = wanted(s)
      tide = +s.sea
      sail = 0
      shaken = jerk = 9
      turnOf = keen = 0
      ahead = caught() && s.sea ? 0.14 : 0
      step = aim = place(s)
      crossing = bridged(s)
      pose(0)
      stand()
      mole.rotation.y = (step < 4 ? spots.wait : beacon(s) ? spots.home : spots.under)[3]!
      rope.lay(stern(), caught() ? spots.foot : null, s.sea)
      ahead = berth(0)
    },
    /** The same, but everybody goes there on foot. */
    turnTo(s: Desk) {
      const before = caught()
      state = s
      lifted = false
      if (caught() !== before) rope.hold(before ? null : spots.foot)
      targets = wanted(s)
      aim = place(s)
      crossing = bridged(s)
    },
    /** The teapot comes off the ground, for the time being. */
    lighten() {
      lifted = true
      rope.hold(null)
    },
    /** The bridge is about to go, or somebody wants to know whether he is still on it. */
    clear() {
      if (aim < 2) return
      aim = 1
    },
    get onBridge() {
      return step > 1.05 && step < 3
    },
    fill(f: number) {
      tide = f
    },
    sail(seconds: number) {
      if (sail === 0 && seconds > 0) rope.loose()
      sail = seconds
    },
    jump(amount: number) {
      shaken = 0
      force = amount
    },
    /** Returns whether the boat has just run into its chain. */
    tick(dt: number) {
      shaken += dt
      jerk += dt
      const wild = eager()
      turnOf = wild ? turnOf + dt : 0
      keen = wild ? keen + dt : 0
      const struck = turnOf >= again
      if (struck) {
        turnOf -= again
        jerk = shaken = 0
        force = 0.5
      }
      ahead += (berth(clock) - ahead) * (1 - Math.exp(-dt * min(34, 2.5 + 9 * keen)))
      hail[0]! += dt
      hail[1]! += dt
      const pace = dt * (crossing ? 1.25 : 2.4)
      step = step < aim ? min(aim, step + pace) : max(aim, step - pace)
      return struck
    },
    animate(time: number) {
      clock = time
      pose(time)
      stand()
      rope.pull(stern())
      const lit = beacon(state),
        home = step > 3.9
      // The keeper looks up at the lighthouse, and down at what is in the way.
      const down = home ? 0 : ease(min(1, max(0, sin(time * 0.5) * 2)))
      const up = home && lit ? 0.05 : home ? -0.62 : lit ? -0.4 : -0.24
      head.rotation.set(up + (0.36 - up) * down + 0.02 * sin(time * 1.1), 0.12 * sin(time * 0.43), 0)
      const wave = home && lit ? 0.35 * sin(time * 2.6) : 0.07 * sin(time * 1.6)
      hand.rotation.set(0.05 * sin(time * 1.2), 0, wave)
      lights[1].glow.shine(0.55 + 0.12 * sin(time * 5.3) + (home && lit ? 0.35 : 0))
    },
    dispose() {
      rope.dispose()
    },
  }
}
type Light = { fire: ReturnType<typeof flame>; glow: ReturnType<typeof glimmer>; wick: T.Group }
