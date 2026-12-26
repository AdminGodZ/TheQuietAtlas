import * as T from 'three'
import { coats } from '../../world/coats'
import { action } from '../../world/craft'
import { touch } from '../../world/isles/shapes'
import { glide, phase } from '../../world/isles/travel'
import type { Models } from '../../world/models'
import { crowd, dot, size, tiny } from './crowd'
import { warmed } from './dusk'
import { errand, type Errand } from './evening'
import site from './layout.json' with { type: 'json' }
import { places } from './plan'

const sides = ['L', 'R'] as const
const { sin, cos, max, min, exp, PI } = Math

interface Post {
  at: number[]
  yaw: number
  size: number
  // Head: nod, turn, tilt. Arms: lift, spread and twist, left then right.
  head?: number[]
  left?: number[]
  right?: number[]
  lean?: number[]
}
const posts = site.novices as Record<string, Post>
const names = Object.keys(posts)
// Besides those who have a place of their own, some only come when there is work.
const crew = 11

// What everybody on the mountain can see of the evening.
export interface Moment {
  still: boolean
  // Seconds until or since the mallet lands, while the abbot is at it.
  swing?: number
  since: number
  busy: boolean
  clock: number
  errands: Errand[]
  // The horns sound, from 0 to 1.
  blowing: number
}

const turn = (o: T.Object3D, by?: number[]) => by && o.rotation.set(by[0]!, by[1]!, by[2]!, 'YXZ')
const place = (o: T.Object3D, { at, yaw, size, lean }: Post) => {
  o.position.fromArray(at)
  o.rotation.set(lean?.[0] ?? 0, yaw, lean?.[1] ?? 0, 'YXZ')
  o.scale.setScalar(size)
}
// The mallet in the paws of the abbot: at rest, ready, drawn back, and on the gong.
const rest = [0.33, 0.62, 0.5, 0.03, 0.4, 0.05],
  ready = [0.12, 0.78, 0.5, -0.3, 0, 0.1],
  drawn = [0.16, 0.92, 0.32, -1.05, 0, 0.12],
  landed = [0, 0.8, 0.62, 1.1, 0, 0]
const between = (a: number[], b: number[], f: number) => a.map((x, i) => x + (b[i]! - x) * f)

// The second flight of the long stairs, for the porter. The model has the same steps.
const flight = { from: [-4.6, 7.1, -5.15], to: [4, 13.2, -5.5], steps: 32 }

export function folk(
  root: T.Group,
  parts: Models,
  carry: (k: number, gold: number, at?: T.Vector3, tilt?: number) => void,
) {
  const coat = coats(parts)
  const dress = (who: T.Object3D, name: string, hairs: number, small: boolean) => {
    const part = (tail: string) => who.getObjectByName(name + tail)!
    coat.fur(part('Head'), hairs, small ? 0.03 : 0.026)
    coat.fur(part('Tail'), Math.round(hairs * 0.12), 0.034)
    for (const s of sides) {
      coat.fur(part('Arm' + s), Math.round(hairs * 0.14), 0.026)
      coat.fur(part('HeadEar' + s), Math.round(hairs * 0.08), 0.016)
    }
    return sides.map((s, j) =>
      coat.eye(
        part('HeadIris' + s),
        j ? 1 : -1,
        0.084,
        small ? 0x9a6d49 : 0x8d8278,
        small ? 0xa9794f : 0xc9beb0,
        // Kind eyes: the lower lid is pushed up by the cheek, as in a smile.
        small ? { slant: -0.03 } : { gape: [0.031, 0.011], slant: -0.04 },
      ),
    )
  }

  // The abbot, at the gong, with a mallet as old as the gong.
  const abbot = action(parts.piece('Abbot'), 'abbot', 'Abbot')
  place(abbot, site.abbot)
  const joints = (who: T.Object3D, name: string) =>
    ['Head', 'ArmL', 'ArmR'].map((part) => who.getObjectByName(name + part)!) as [
      T.Object3D,
      T.Object3D,
      T.Object3D,
    ]
  const old = joints(abbot, 'Abbot')
  const oldEyes = dress(abbot, 'Abbot', 26000, false)
  const mallet = parts.piece('Mallet', abbot)

  // The sleeper is a marmot of its own, because its eyes are closed. From far
  // away nobody sees that, so there one of the crowd takes its place.
  const sleeper = action(parts.piece('Novice'), 'novice', 'Novice')
  place(sleeper, posts.asleep!)
  const drowsy = joints(sleeper, 'Novice')
  const sleepy = dress(sleeper, 'Novice', 11000, true)
  const yawn = parts.piece('Yawn', drowsy[0])
  yawn.position.set(0, -0.262, 0.545)

  const wing = new T.Group()
  const proto = parts.piece('Novice', wing)
  const eyes = dress(proto, 'Novice', 11000, true)
  eyes.forEach((lid) => lid(1))
  const group = new T.Group()
  group.name = 'Novices'
  root.add(group)
  // Anybody can be touched, though they are drawn together.
  const reach = new T.CapsuleGeometry(0.23, 0.26, 2, 8)
  for (const [name, { at }] of Object.entries(posts))
    if (name !== 'asleep' && name !== 'porter')
      action(touch(group, reach, 'novice', 'Novice', [at[0]!, at[1]! + 0.36, at[2]!]), 'novice', 'Novice')
  // The coats are cut in the background, so the copies are made on first sight.
  let many: ReturnType<typeof crowd> | undefined
  const away = Array.from({ length: crew }, () => true)
  const hold: Record<string, [string, number[], number[], number?]> = {
    filling: ['Jug', [0.0, 0.66, 0.66], [0.62, 0, 0]],
    sweeping: ['Broom', [0, 0, 0], [0, 0, 0]],
    porter: ['Bundle', [0, 0.2, -0.32], [0, 0, 0], 0.95],
    tending: ['Candle', [0.02, 0.62, 0.62], [0, 0, 0], 2.2],
    tea: ['Jug', [0.0, 0.62, 0.62], [0.1, 0, 0]],
  }
  const held: Record<string, T.Object3D> = {}
  const jugs: T.Object3D[] = []
  function gather() {
    many = crowd(proto, names.length + crew, group, (i, close) => {
      if (i >= names.length) return away[i - names.length]!
      if (names[i] !== 'asleep') return false
      return (sleeper.visible = close)
    })
    names.forEach((name, i) => {
      place(many!.rigs[i]![0]!, posts[name]!)
      const thing = hold[name]
      if (!thing) return
      const piece = (held[name] = parts.piece(thing[0], many!.rigs[i]![0]!))
      piece.position.fromArray(thing[1])
      piece.rotation.set(thing[2][0]!, thing[2][1]!, thing[2][2]!)
      piece.scale.setScalar(thing[3] ?? 1)
    })
    for (let k = 0; k < crew; k++) {
      const rig = many.rigs[names.length + k]![0]!
      rig.rotation.order = 'YXZ'
      const jug = parts.piece('Jug', rig)
      jug.visible = false
      jugs.push(jug)
    }
  }

  const yak = action(parts.piece('Yak'), 'yak', 'Yak')
  place(yak, site.yak)
  const yakHead = yak.getObjectByName('YakHead')!,
    yakTail = yak.getObjectByName('YakTail')!
  coat.fur(yak, 30000, 0.05)
  coat.fur(yakHead, 13000, 0.034)
  coat.fur(yakTail, 2600, 0.06)
  const calm = sides.map((s, j) =>
    coat.eye(yak.getObjectByName('YakIris' + s)!, j ? 1 : -1, 0.046, 0x3a261c, 0x2c1c16),
  )
  const leopard = action(parts.piece('Leopard'), 'leopard', 'Snow leopard')
  place(leopard, site.leopard)
  const catHead = leopard.getObjectByName('LeopardHead')!,
    catTail = leopard.getObjectByName('LeopardTail')!
  coat.fur(leopard, 24000, 0.024)
  coat.fur(catHead, 14000, 0.018)
  coat.fur(catTail, 6000, 0.024)
  const sharp = sides.map((s, j) =>
    coat.eye(leopard.getObjectByName('LeopardIris' + s)!, j ? 1 : -1, 0.036, 0x9d928c, 0xefeae4),
  )
  const still = [yakHead, yakTail, catHead, catTail].map((o) => o.rotation.clone())
  for (const one of [abbot, sleeper, wing, yak, leopard])
    one.traverse((o) => {
      if (o instanceof T.Mesh) warmed(o.material)
    })
  const large = [abbot, sleeper, yak, leopard].map((who) => {
    const small: T.Object3D[] = []
    who.traverse((o) => o instanceof T.Mesh && tiny(o) && small.push(o))
    return { who, small }
  })

  // Something has caught everybody's eye, and for a while their heads follow it.
  const goal = new T.Vector3(0, 9, 8),
    local = new T.Vector3()
  let interest = 0,
    turned = 0,
    now = 0
  const poked: Record<string, number> = {}
  const ago = (who: string) => now - (poked[who] ?? -99)
  // Everybody hops once when they are touched.
  const hop = (who: string, span = 0.5) => {
    const t = ago(who) / span
    return t > 0 && t < 1 ? sin(PI * t) : 0
  }
  function look(who: T.Object3D, head: T.Object3D, base: number[], weight: number, nod = 0, sway = 0) {
    who.updateWorldMatrix(true, false)
    who.worldToLocal(local.copy(goal))
    const yaw = T.MathUtils.clamp(Math.atan2(local.x, local.z), -0.95, 0.95),
      pitch = T.MathUtils.clamp(Math.atan2(local.y - 1.2, Math.hypot(local.x, local.z)), -0.5, 0.55)
    head.rotation.set(
      T.MathUtils.lerp(base[0]!, -pitch, weight) + nod,
      T.MathUtils.lerp(base[1]!, yaw, weight) + sway,
      base[2]!,
      'YXZ',
    )
  }
  const paw = new T.Vector3(),
    tip = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)

  function abbotAct(t: number, dt: number, m: Moment) {
    const at = m.swing !== undefined || (m.since > -1 && m.since < 2.2)
    turned = m.still ? 0 : T.MathUtils.clamp(turned + dt * (at ? 4.2 : -1.6), 0, 1)
    const f = glide(turned)
    abbot.rotation.y = T.MathUtils.lerp(site.abbot.yaw, 1.813, f)
    abbot.position.y = site.abbot.at[1]! + 0.09 * hop('abbot') + 0.05 * sin(PI * f)
    let pose = between(rest, ready, f),
      lift = 0.5 * f
    const s = m.swing
    if (s !== undefined && !m.still) {
      if (s < -0.1) pose = between(pose, drawn, phase(s, -0.34, -0.1))
      else if (s < 0) pose = between(drawn, landed, ((s + 0.1) / 0.1) ** 1.6)
      else pose = between(landed, ready, phase(s, 0.05, 0.75))
      lift = 0.5 + 0.7 * (phase(s, -0.34, -0.1) - phase(s, -0.1, 0.02))
    }
    mallet.position.fromArray(pose)
    mallet.rotation.set(pose[3]!, pose[4]!, pose[5]!)
    const { head, left, right } = site.abbot
    turn(old[1], [left[0]! - lift, left[1]! * (1 - 0.4 * f), left[2]!])
    turn(old[2], [right[0]! - lift, right[1]!, right[2]!])
    // Touched, he bows. Otherwise he follows what happens with his eyes.
    const bow = phase(ago('abbot'), 0, 0.4) * (1 - phase(ago('abbot'), 0.9, 1.6))
    look(abbot, old[0], head, 0.75 * interest * (1 - 0.6 * f), 0.42 * bow + 0.018 * sin(t * 0.8), -0.5 * f)
    const blink = (t + 1) % 5.3 < 0.16 ? 0.05 : 0.86 - 0.3 * bow
    oldEyes.forEach((lid) => lid(blink))
  }

  function sleep(t: number, m: Moment, rig: T.Object3D[]) {
    // The gong wakes it, but never for long.
    const awake = m.still ? 0 : exp(-max(0, m.since - 0.05) * 0.75) * (m.since > 0 && m.since < 9 ? 1 : 0)
    const woken = max(awake, phase(ago('asleep'), 0, 0.12) * (1 - phase(ago('asleep'), 1.6, 3)))
    // Every now and then it yawns with all its teeth.
    const u = m.still ? 0 : (t + 6.2) % 10.5
    const wide = phase(u, 0, 0.7) * (1 - phase(u, 1.7, 2.3)) * (1 - woken)
    const breath = 0.05 * sin(t * 1.3)
    const post = posts.asleep!
    const nod = post.head![0]! * (1 - woken) - 0.62 * wide + breath * (1 - wide)
    for (const [who, joint] of [
      [sleeper, drowsy],
      [rig[0]!, ['Head', 'ArmL', 'ArmR'].map((n) => rig.find((o) => o.name === 'Novice' + n)!)],
    ] as const) {
      who.position.y =
        post.at[1]! + 0.12 * max(hop('asleep'), m.since > 0 && m.since < 0.4 ? sin((PI * m.since) / 0.4) : 0)
      joint[0]!.rotation.set(
        nod,
        post.head![1]! * (1 - woken),
        post.head![2]! * (1 - woken) * (1 - wide),
        'YXZ',
      )
      turn(joint[1]!, [post.left![0]! - 1.5 * wide, post.left![1]! - 0.7 * wide, 0])
      turn(joint[2]!, [post.right![0]! - 1.5 * wide, post.right![1]! + 0.7 * wide, 0])
    }
    yawn.scale.set(0.75 + 0.35 * wide, max(0.001, wide), 0.4 + 0.6 * wide)
    yawn.visible = wide > 0.03
    sleepy.forEach((lid) => lid(woken))
  }

  // Everybody else has something to do as well.
  function work(name: string, i: number, t: number, m: Moment) {
    const post = posts[name]!,
      rig = many!.rigs[i]!
    const body = rig[0]!
    const joint = (part: string) => rig.find((o) => o.name === 'Novice' + part)!
    const beat = t * 0.9 + i * 2.4
    const start =
      m.since > 0 && m.since < 0.45 ? sin((PI * m.since) / 0.45) * (0.4 + 0.6 * ((i * 0.618) % 1)) : 0
    const high = 0.16 * hop(name) + 0.05 * start
    body.position.fromArray(post.at)
    body.position.y += high
    body.scale.set(post.size, post.size * (1 + 0.012 * sin(beat * 1.8)), post.size)
    const left = [...post.left!],
      right = [...post.right!]
    let nod = 0.03 * sin(beat),
      sway = 0.05 * sin(beat * 0.6),
      care = 0.7 * interest
    if (name === 'sweeping') {
      const stroke = m.still ? 0.2 : sin(t * 2.5) * (t % 13 < 9 ? 1 : 0)
      left[1]! -= 0.22 * stroke
      right[1]! -= 0.22 * stroke
      turn(joint('ArmR'), right)
      turn(joint('ArmL'), left)
      body.rotation.y = post.yaw + 0.16 * stroke
      const broom = held.sweeping!
      // The stick runs from the paw to the ground, wherever the paw is.
      joint('ArmR').updateMatrix()
      paw.set(-0.01, -0.25, 0.41).applyMatrix4(joint('ArmR').matrix)
      tip.set(paw.x - 0.08 - 0.36 * stroke, 0.03 + 0.05 * Math.abs(stroke) - high / post.size, paw.z + 0.24)
      paw.sub(tip)
      broom.position.copy(tip)
      broom.quaternion.setFromUnitVectors(up, local.copy(paw).normalize())
      // A good part of the stick stands out above the paw that holds it.
      broom.scale.set(0.95, (1.5 * paw.length()) / 0.9, 0.95)
    }
    if (name === 'daring') {
      // It dares to touch the gong, and the gong answers. Then it looks round for the abbot.
      const u = m.still ? 1 : t % 9.4
      const out = phase(u, 0.4, 1) * (1 - phase(u, 1.12, 1.4))
      right[0]! -= 0.75 * out
      left[0]! -= 0.75 * m.blowing + 1.5 * exp(-max(0, m.since)) * (m.since > 0 && m.since < 5 ? 1 : 0)
      body.position.x -= 0.09 * out
      const guilty = phase(u, 1.4, 1.7) * (1 - phase(u, 3.4, 4))
      sway += 0.5 * guilty
      care *= 1 - guilty
    }
    if (name === 'filling') {
      nod += 0.05 * sin(t * 0.7)
      held.filling!.rotation.x = 0.62 + 0.16 * sin(t * 0.7)
    }
    if (name === 'spinning') left[0]! += 0.24 * sin(t * 2.1)
    if (name === 'tending') {
      const lit = 0.16 * sin(t * 0.55)
      left[1]! += lit
      right[1]! += lit
      held.tending!.position.x = 0.02 + 0.55 * lit
      care = 0
    }
    if (name === 'hornA' || name === 'hornB') {
      const puff = max(m.blowing, phase(ago('horns'), 0, 0.2) * (1 - phase(ago('horns'), 1.6, 2.2)))
      care *= 1 - puff
      nod -= 0.1 * puff
      const q = 1 + 0.075 * puff
      joint('Head').scale.set(q, 1 + 0.03 * puff, 1)
    }
    if (name === 'porter') {
      // Step by step, with a rest wherever the wall has a post, and back again for the next load.
      const span = 0.95,
        n = flight.steps - 2
      const k = m.still ? 14 : 14 + max(0, t) / span
      const round_ = k % (2 * n + 20)
      const way = round_ < n ? 1 : round_ < n + 10 ? 0 : round_ < 2 * n + 10 ? -1 : 0
      const f = way === 1 ? round_ : round_ < n + 10 ? n : way === -1 ? 2 * n + 10 - round_ : 0
      const whole = Math.floor(f),
        rise = f - whole
      const e = way ? phase(way === 1 ? rise : 1 - rise, 0.15, 0.6) : 0
      const s = way === -1 ? whole + 1 - e : whole + e
      const on = 1 + s + 0.42
      body.position.set(
        ...(flight.from.map((x, j) => {
          const step = (flight.to[j]! - x) / flight.steps
          return x + step * (j === 1 ? on + 0.58 : on)
        }) as [number, number, number]),
      )
      body.position.y += 0.14 * sin(PI * e) * (way ? 1 : 0) + high
      body.position.z -= 0.16
      const heading = Math.atan2(flight.to[0]! - flight.from[0]!, flight.to[2]! - flight.from[2]!)
      const aim = way === -1 || (way === 0 && round_ > n + 5 && round_ < n + 10) ? heading + PI : heading
      let d = aim - body.rotation.y
      d = Math.atan2(sin(d), cos(d))
      body.rotation.y += m.still ? d : d * 0.08
      body.rotation.x = 0.1 * way
      care = 0
    }
    if (name !== 'sweeping') {
      turn(joint('ArmL'), left)
      turn(joint('ArmR'), right)
    }
    joint('Tail').rotation.y = 0.35 * sin(beat * 2.2) * (0.4 + hop(name, 1.2))
    look(body, joint('Head'), post.head!, care, nod, sway)
  }

  // Those who come running: they hop along the plank, jump up at the pillar, and are gone.
  const here = new T.Vector3(),
    onHead = new T.Vector3(),
    onPost = new T.Vector3(),
    flying = new T.Vector3()
  const small = 0.44
  function help(m: Moment) {
    away.fill(true)
    for (let k = 0; k < crew; k++) {
      jugs[k]!.visible = false
      carry(k, 0)
      carry(k, 1)
    }
    for (const e of m.errands) {
      const t = (m.clock - e.start) * e.pace
      if (t <= 0 || t >= errand.length) continue
      const k = e.helper,
        rig = many!.rigs[names.length + k]!,
        body = rig[0]!
      away[k] = false
      const p = places[e.lamp]!
      const back = t > errand.act
      const u = back ? errand.length - t : t
      // Two hops from the rock to the pillar, one jump there.
      const far = phase(u, 0, 0.28),
        close = phase(u, 0.28, 0.56)
      const x = e.side * (0.2 * far + 0.38 * close),
        z = -1.55 + 0.7 * far + 0.98 * close
      const jump = u > 0.56 ? sin((PI * (t - 0.56)) / 0.6) * (e.brings === undefined ? 0.55 : 0.42) : 0
      here.set(p.x + x, p.y - 1.27 + 0.2 * sin(PI * far) + 0.24 * sin(PI * close) + max(0, jump), p.z + z)
      body.position.copy(here)
      const show = min(1, u / 0.1)
      body.scale.setScalar(small * show)
      const inward = -e.side * 1.25,
        travel = back ? PI + e.side * 0.35 : e.side * 0.35
      body.rotation.set(0, T.MathUtils.lerp(travel, inward, u > 0.5 ? phase(u, 0.5, 0.64) : 0), 0)
      const act = 1 - min(1, Math.abs(t - errand.act) / 0.3)
      const joint = (part: string) => rig.find((o) => o.name === 'Novice' + part)!
      if (e.brings === undefined) {
        const jug = jugs[k]!
        jug.visible = true
        jug.position.set(0, 0.66 + 0.5 * act, 0.62)
        jug.rotation.set(0.15 + 0.95 * act, 0, 0)
        turn(joint('ArmL'), [-0.4 - 0.7 * act, 0.35, 0])
        turn(joint('ArmR'), [-0.4 - 0.7 * act, -0.35, 0])
        turn(joint('Head'), [-0.25 * act, 0, 0])
      } else {
        turn(joint('ArmL'), [-1.75, 0.1, 0])
        turn(joint('ArmR'), [-1.75, -0.1, 0])
        turn(joint('Head'), [-0.05, 0, 0])
        // The bowl from the head goes up in front, the one from the pillar comes down behind it.
        const f = phase(t, errand.act - 0.24, errand.act + 0.24)
        for (const [gold, inwards] of [
          [e.brings, true],
          [e.takes!, false],
        ] as const) {
          const wide = gold ? 1.2 : 1
          onHead.copy(here).setY(here.y + 1.5 * small * show + 0.24 * wide)
          onPost.copy(p).setY(p.y + (gold ? 0.05 : 0))
          const s = inwards ? f : 1 - f
          if (inwards ? f >= 1 : f <= 0) continue
          flying.lerpVectors(onHead, onPost, s)
          flying.z += (inwards ? 0.5 : -0.35) * sin(PI * s)
          flying.y += 0.22 * sin(PI * s)
          if (show >= 1) carry(k, gold, flying, 0.16 * sin(t * 15) * (1 - s))
        }
      }
    }
  }

  function animals(t: number, m: Moment) {
    const [a, b, c, d] = still as [T.Euler, T.Euler, T.Euler, T.Euler]
    // The yak chews, and shakes its head when it is touched, so that the bell rings.
    const shake = ago('yak') < 1 ? sin(ago('yak') * 24) * exp(-3 * ago('yak')) : 0
    const chew = m.still ? 0 : sin(t * 3.1) * (t % 17 < 11 ? 1 : 0)
    yakHead.rotation.set(
      a.x + site.yak.head[0]! + 0.022 * chew,
      a.y + site.yak.head[1]! + 0.2 * shake,
      a.z + 0.03 * sin(t * 1.55) + 0.12 * shake,
    )
    yakTail.rotation.set(b.x, b.y, b.z + 0.16 * sin(t * 0.9) + 0.3 * sin(t * 4) * exp(-(t % 8)))
    calm.forEach((lid) => lid((t + 2) % 6.7 < 0.2 ? 0.05 : 0.8))
    // The leopard only moves the tip of its tail, until somebody finds it.
    const found = phase(ago('leopard'), 0, 0.5) * (1 - phase(ago('leopard'), 2.6, 3.6))
    catHead.rotation.set(
      c.x - 0.22 * found + 0.015 * sin(t * 0.7),
      c.y + 0.12 * sin(t * 0.21),
      c.z + 0.16 * found,
    )
    catTail.rotation.set(d.x, d.y + 0.14 * sin(t * 0.8) + 0.3 * found * sin(t * 5), d.z)
    sharp.forEach((lid) => lid((t + 3) % 7.9 < 0.18 ? 0.05 : 0.72 + 0.25 * found))
  }

  return {
    // Heads turn to this place.
    glance(at: T.Vector3) {
      goal.copy(at)
      interest = 1
    },
    // Somebody was touched. The nearest novice answers.
    poke(who: string, at?: T.Vector3) {
      let name = who
      if (who === 'novice' && at && many) {
        let best = 9
        names.forEach((n, i) => {
          const d = many!.rigs[i]![0]!.position.distanceTo(at)
          if (d < best) [best, name] = [d, n]
        })
      }
      poked[name] = now
      if (at) this.glance(at)
    },
    // The daring one makes the gong shiver a little.
    get shiver() {
      const u = now % 9.4
      return u > 1 && u < 3 ? 0.012 * exp(-(u - 1) * 3) * sin((u - 1) * 46) : 0
    },
    draw(time: number, dt: number, m: Moment) {
      const t = m.still ? 0 : time
      now = t
      if (m.busy) interest = min(1, interest + dt * 2)
      else interest *= exp(-dt * 0.5)
      if (m.busy) goal.lerp(local.set(0.6, 11, 7), 1 - exp(-dt * 3))
      for (const { who, small: pieces } of large) {
        const seen = size(who) > dot
        pieces.forEach((o) => (o.visible = seen))
      }
      if (!many) gather()
      abbotAct(t, dt, m)
      // A jug in the paws of somebody that small is less than a dot.
      names.forEach((name, i) => {
        if (held[name] && name !== 'sweeping') held[name].visible = size(many!.rigs[i]![0]!) > 20
      })
      names.forEach((name, i) => (name === 'asleep' ? sleep(t, m, many!.rigs[i]!) : work(name, i, t, m)))
      help(m)
      animals(t, m)
      many!.flush()
    },
  }
}
