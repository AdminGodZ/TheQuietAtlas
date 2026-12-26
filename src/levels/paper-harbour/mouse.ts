import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { action, sequence } from '../../world/craft'
import { clamp } from '../../world/motion'
import { lamp } from '../../world/isles/shapes'
import { bake, type Weights } from './stitch'
import { brace, parts, rig, upright, type Stance } from './figure'
import { curled, ground, spot, stoop } from './folding'
import site from './layout.json'
import * as rules from './rules'
import type { Binding } from './binding'
import { soft, Spring } from './spring'

const { sin, cos, exp, atan2, hypot, max, min, abs, PI } = Math
// Rises, stays and falls again within its time.
const swell = (u: number, edge = 0.2) => soft(u / edge) * soft((1 - u) / edge)
// What it does with its body for a moment. Each lays itself over the pose.
const moods: Record<string, [seconds: number, (s: Stance, u: number, t: number) => void]> = {
  // Paper dust out of the fur.
  shake: [
    0.72,
    (s, u, t) => {
      const k = swell(u, 0.18)
      s.sway += 0.13 * k * sin(44 * t)
      s.look[2] += 0.24 * k * sin(44 * t + 1.1)
      s.look[0] += 0.16 * k * sin(44 * t + 0.4)
      s.ears[0] += 0.35 * k * sin(44 * t + 2.2)
      s.ears[1] -= 0.35 * k * sin(44 * t + 2.2)
      s.arms[1] += 0.45 * k
      s.arms[3] += 0.45 * k
      s.tail += 0.5 * k * sin(22 * t)
      s.scarf += 0.2 * k * sin(44 * t + 0.9)
    },
  ],
  // Still here? It looks across, and lets its ears hang.
  puzzled: [
    2.3,
    (s, u) => {
      const k = swell(u, 0.14)
      s.look[2] += 0.26 * k
      s.ears[0] = max(s.ears[0], 0.8 * k)
      s.arms[1] += 0.3 * k
      s.lean += 0.05 * k
    },
  ],
  no: [
    0.95,
    (s, u, t) => {
      const k = swell(u, 0.25)
      s.look[0] += 0.42 * k * sin(17 * t)
      s.ears[0] += 0.3 * k
      s.ears[1] += 0.3 * k
      s.look[1] += 0.06 * k
    },
  ],
  joy: [
    1.05,
    (s, u, t) => {
      const k = swell(u, 0.14)
      s.hop += 0.2 * k * abs(sin(3 * PI * u))
      s.duck += 0.35 * k * (1 - abs(sin(3 * PI * u))) ** 2
      s.arms[1] += 1.5 * k
      s.arms[3] += 0.5 * k
      s.look[1] -= 0.16 * k
      s.tail += 0.5 * k * sin(13 * t)
    },
  ],
  hello: [
    1.5,
    (s, u, t) => {
      const k = swell(u, 0.2)
      s.arms[0] += 0.9 * k
      s.arms[1] += k * (1.75 + 0.34 * sin(15 * t))
      s.look[2] -= 0.16 * k
      s.hop += 0.09 * max(0, sin(PI * min(1, 4 * u)))
      s.ears[0] -= 0.12 * k
      s.ears[1] -= 0.12 * k
    },
  ],
  // Both paws to the fire, and a little shiver.
  warm: [
    1.7,
    (s, u, t) => {
      const k = swell(u, 0.18)
      s.arms[0] += (1.15 + 0.06 * sin(19 * t)) * k
      s.arms[1] -= 0.35 * k
      s.arms[2] += (1.35 + 0.06 * sin(19 * t + 2)) * k
      s.arms[3] -= 0.3 * k
      s.lean += 0.1 * k
      s.sway += 0.012 * k * sin(37 * t)
      s.ears[0] -= 0.1 * k
    },
  ],
  take: [
    0.8,
    (s, u) => {
      const k = swell(u, 0.35)
      s.arms[2] += 1.25 * k
      s.look[1] -= 0.22 * k
      s.hop += 0.05 * k
    },
  ],
  bow: [
    2.2,
    (s, u) => {
      const k = swell(u, 0.22)
      s.lean += 0.62 * k
      s.look[1] += 0.2 * k
      s.arms[0] += 0.75 * k
      s.arms[1] -= 0.5 * k
      s.arms[3] += 0.75 * k
      s.legs[0] -= 0.3 * k
      s.ears[0] += 0.3 * k
      s.ears[1] += 0.3 * k
    },
  ],
}
export type Mood = keyof typeof moods

// Where it touches the page no light gets in. From high above, that dark spot
// says best where it stands.
function contact() {
  const n = 64,
    data = new Uint8Array(4 * n * n)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const d = min(1, hypot((i + 0.5) / n - 0.5, (j + 0.5) / n - 0.5) * 2)
      data.set([255, 255, 255, 255 * (1 - soft(d)) ** 1.3], 4 * (j * n + i))
    }
  const map = new T.DataTexture(data, n, n)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  const m = new T.Mesh(
    new T.PlaneGeometry(1.75, 1.35).rotateX(-PI / 2),
    new T.MeshBasicMaterial({
      map,
      color: 0x2b2438,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      toneMapped: false,
    }),
  )
  m.name = 'Contact shadow'
  m.raycast = () => {}
  m.renderOrder = 1
  return m
}
const limits: Record<string, number> = site.props

export function mouse(v: Visit, pages: T.Object3D) {
  const { figure, turned, bones, pose } = rig()
  const pieces = parts.map((name) => {
    const p = v.parts.piece(name)
    p.removeFromParent()
    return p
  })
  bake(
    v,
    pieces.map((piece, i) => ({ piece, weigh: () => [i, 0, 0] as Weights })),
    parts.map((name) => bones[name]),
  )
  pages.add(figure)
  const body = action(
    new T.Mesh(new T.CapsuleGeometry(0.42, 0.85, 3, 10), new T.MeshBasicMaterial({ visible: false })),
    'hero',
    'Paper mouse',
  )
  body.position.y = 0.85
  turned.add(body)
  const glow = lamp(bones.MouseLamp, [0, 0.42, 0.06], 0xff9a44, 0, 5.6)
  // Softer than a real flame, or the paw that holds it would burn out.
  glow.decay = 1.3
  // A second light draws a warm pool on the page. It waits at the brazier and
  // comes along with the flame.
  const pool = lamp(pages, [0, 0, 0], 0xffa04a, 0, 4.2)
  const shade = contact()
  pages.add(shade)
  const [bx, , bz] = spot(site.lamp)
  const brazier = new T.Vector3(bx, 1.05, bz - 0.1)
  const r = sequence(77)

  const at = new T.Vector3()
  let place = 0,
    turn = 0,
    home = 0,
    clock = 0,
    pressed = false,
    moving = 0,
    step = 0,
    room = 1
  const depth = new Spring(1, 460, 13),
    cower = new Spring(0, 260, 30),
    earLeft = new Spring(0, 240, 10),
    earRight = new Spring(0, 210, 9),
    tail = new Spring(0, 60, 6),
    scarf = new Spring(0, 90, 7),
    flame = new Spring(0, 90, 11),
    hop = { y: 0, v: 0 }
  const eyes = { yaw: 0, pitch: 0 },
    gaze = new T.Vector3()
  let interest = 0,
    glance = 2,
    twitch = 1.4
  // How much of the flame still burns in the brazier.
  const light = { brazier: 1 }
  const moodsNow: { name: Mood; t: number }[] = []
  let stance = upright()

  const facing = (x: number) => (x < 0 ? 0.42 : -0.28)
  // How much room there is behind a place for leaning back.
  const roomAt = (i: number) => limits[i] ?? 1
  const eye = v.world.camera,
    focus = v.world.target
  function look(x: number, y: number, z: number, seconds: number) {
    gaze.set(x, y, z)
    interest = max(interest, seconds)
  }
  function feel(name: Mood) {
    const i = moodsNow.findIndex((m) => m.name === name)
    if (i >= 0) moodsNow.splice(i, 1)
    moodsNow.push({ name, t: 0 })
  }
  function aim(dt: number) {
    let yaw = 0,
      pitch = 0
    if (interest > 0) {
      interest -= dt
      const dx = gaze.x - at.x,
        dz = gaze.z - at.z
      const far = hypot(dx, dz)
      const wanted = far < 0.2 ? 0 : atan2(sin(atan2(dx, dz) - home), cos(atan2(dx, dz) - home))
      // What lies behind it, it only sees by turning around a little.
      yaw = clamp(wanted, -1.05, 1.05)
      if (moving < 0.1) turn += (home + clamp(wanted - yaw, -1.3, 1.3) * 0.75 - turn) * (1 - exp(-5 * dt))
      pitch = clamp(atan2(1.15 - gaze.y, max(0.5, far)), -0.55, 0.6)
    } else if (moving < 0.1) turn += (home - turn) * (1 - exp(-4 * dt))
    const k = 1 - exp(-9 * dt)
    eyes.yaw += (yaw - eyes.yaw) * k
    eyes.pitch += (pitch - eyes.pitch) * k
  }
  function draw(book: Binding, half: number) {
    const s = upright()
    const t = clock,
      carrying = clamp(flame.x, 0, 1)
    s.turn = turn
    s.look = [eyes.yaw, eyes.pitch, 0.02 * sin(1.1 * t)]
    s.lean = 0.014 * sin(1.9 * t) + 0.12 * moving
    s.sway = 0.012 * sin(0.95 * t + 1)
    s.ears = [earLeft.x, earRight.x]
    s.tail = curled(place) * (1 - moving) + tail.x + 0.16 * sin(0.8 * t)
    s.scarf = scarf.x + 0.03 * sin(1.3 * t + 2)
    s.whiskers = 0.022 * sin(29 * t) * (0.4 + 0.6 * soft(sin(0.7 * t))) + 0.03 * sin(2.3 * t)
    // It holds the flame up and warms the other paw at it.
    s.arms = [
      (0.62 + 0.12 * sin(0.6 * t)) * carrying + 0.04 * sin(1.7 * t),
      -0.12 * carrying,
      0.86 * carrying,
      0.04 * carrying,
    ]
    s.lamp = flame.x
    if (moving > 0) {
      const beat = sin(PI * step),
        swing = cos(2 * PI * step)
      s.hop += 0.2 * moving * max(0, beat)
      s.duck += 0.42 * moving * (1 - max(0, beat)) ** 3
      s.legs = [0.5 * moving * swing, -0.5 * moving * swing]
      s.arms[0] += 0.4 * moving * swing
      s.arms[1] += 0.2 * moving * beat
      s.arms[2] -= 0.3 * moving * swing * (1 - carrying)
      s.sway += 0.05 * moving * swing
      s.look[1] -= 0.05 * moving * beat
    }
    for (const m of moodsNow) moods[m.name]![1](s, m.t / moods[m.name]![0], m.t)
    s.hop += hop.y
    // It looks up at whoever bends over the book, until the page moves.
    const steep = atan2(eye.y - focus.y, hypot(eye.x - focus.x, eye.z - focus.z))
    const high = soft((steep - 0.7) / 0.18) * (1 - soft(book.angle / 0.3))
    if (high > 0) {
      const above = atan2(eye.y - 1.6, hypot(eye.x - at.x, eye.z - at.z))
      s.toward = atan2(eye.x - at.x, eye.z - at.z)
      s.prop = high * room * clamp(above - 0.52, 0, 0.46)
      s.size = 1 + 0.33 * high * (0.35 + 0.65 * room)
      s.look[1] -= 0.26 * high
      s.look[0] *= 1 - 0.35 * high
    }
    shade.visible = high > 0
    if (shade.visible) {
      const material = shade.material as T.MeshBasicMaterial
      material.opacity = (0.78 * high) / (1 + 2.2 * s.hop)
      shade.position.set(at.x + 0.1, 0.034, at.z + 0.95 * sin(s.prop) - 0.02)
    }
    brace(s, clamp(cower.x, 0, 1), carrying > 0.5)
    s.rise = max(0, stoop(half, place) + 0.6 * book.spring * sin(half))
    s.flat = max(0.05, depth.x)
    if (moving > 0 || book.angle === 0) pose(s, new T.Matrix4().makeTranslation(at.x, 0.028, at.z))
    else pose(s, ground(half, book.bend, place))
    if (book.angle === 0 && s.flat > 1) {
      // The pop is as tall as it is round.
      turned.scale.set(1 + 0.25 * (s.flat - 1), 1 - 0.12 * (s.flat - 1), 1)
    } else turned.scale.setScalar(1)
    stance = s
    const flicker = 1 + 0.07 * sin(17 * t) + 0.05 * sin(29.3 * t + 1)
    const seen = carrying * (book.angle > 2.4 ? 0.25 : 1) * flicker
    glow.intensity = 3.6 * seen
    pool.position
      .set(at.x + 0.62 * sin(turn + 0.5), 0.62 + s.hop, at.z + 0.62 * cos(turn + 0.5))
      .lerp(brazier, 1 - carrying)
    pool.intensity = (2.2 * light.brazier * (1 - carrying) + 3.8 * carrying) * flicker * +(book.angle < 0.7)
  }
  return {
    figure,
    at,
    light,
    look,
    feel,
    get place() {
      return place
    },
    get stance() {
      return stance
    },
    // Puts it on a place, as it stands when nothing happens.
    stand(i: number, carrying: boolean) {
      place = i
      const [x, , z] = spot(i)
      at.set(x, 0, z)
      home = turn = facing(x)
      moving = 0
      pressed = false
      room = roomAt(i)
      flame.goal = +carrying
      for (const s of [flame, depth, cower, earLeft, earRight, tail, scarf]) s.rest()
      depth.goal = depth.x = 1
      cower.goal = cower.x = 0
      hop.y = hop.v = 0
      moodsNow.length = 0
      interest = eyes.yaw = eyes.pitch = 0
    },
    // Holds a look without moving.
    glare(x: number, y: number, z: number) {
      look(x, y, z, 1)
      eyes.yaw = clamp(atan2(x - at.x, z - at.z) - home, -1.05, 1.05)
      eyes.pitch = 0.3
      stance.ears[0] = 0.8
    },
    // Between two pages it is as flat as they are, and it comes off on "i".
    press(i: number) {
      place = i
      const [x, , z] = spot(i)
      at.set(x, 0, z)
      home = turn = facing(x)
      room = roomAt(i)
      pressed = true
      moodsNow.length = 0
      depth.goal = depth.x = 0.05
      depth.v = 0
    },
    // Springs back into its shape.
    pop() {
      if (!pressed) return false
      pressed = false
      depth.goal = 1
      depth.v = 3
      hop.v = 2.9
      earLeft.v = 11
      earRight.v = 9
      tail.v = 6
      feel('shake')
      return true
    },
    // One step of a walk: how far along the way, and which part of a hop.
    walk(x: number, z: number, heading: number, beat: number, weight: number, dt: number) {
      at.set(x, 0, z)
      let next = 0,
        near = 9
      rules.printed.forEach((there, i) => {
        const [a, , c] = spot(i),
          d = hypot(a - x, c - z)
        if (there && d < near) [next, near] = [i, d]
      })
      room += (roomAt(next) - room) * (1 - exp(-9 * dt))
      const d = atan2(sin(heading - turn), cos(heading - turn))
      turn += d * (1 - exp(-13 * dt))
      if (beat < step - 0.5) {
        earLeft.v -= 3.2
        earRight.v -= 2.8
        tail.v += 2.4 * (tail.v > 0 ? -1 : 1)
        scarf.v += 1.6
      }
      step = beat
      moving = weight
    },
    arrive(i: number) {
      place = i
      const [x, , z] = spot(i)
      at.set(x, 0, z)
      home = facing(x)
      moving = 0
      room = roomAt(i)
    },
    carry(yes: boolean) {
      flame.goal = +yes
    },
    tick(dt: number, book: Binding) {
      clock += dt
      // It starts to duck as soon as the page is off the ground.
      cower.goal = pressed ? 1 : book.angle > 0.02 ? soft(book.angle / 0.42) : 0
      for (const s of [depth, cower, earLeft, earRight, tail, scarf, flame]) s.step(dt)
      if (pressed) depth.x = 0.05
      if (hop.v || hop.y) {
        hop.v -= 17 * dt
        hop.y += hop.v * dt
        if (hop.y <= 0) {
          hop.v = hop.v < -1.2 ? -0.32 * hop.v : 0
          hop.y = 0
        }
      }
      twitch -= dt
      if (twitch < 0) {
        twitch = 0.7 + 3.4 * r()
        ;(r() < 0.5 ? earLeft : earRight).v += 2.5 + 3 * r()
      }
      for (const m of moodsNow) m.t += dt
      for (let i = moodsNow.length; i--;)
        if (moodsNow[i]!.t >= moods[moodsNow[i]!.name]![0]) moodsNow.splice(i, 1)
      glance -= dt
      if (glance < 0 && interest <= 0) {
        glance = 3.5 + 5 * r()
        // It keeps an eye on the flame, and later on the dark lighthouse.
        const pick = r()
        if (pick < 0.45) {
          if (flame.goal) look(-7.1, 4.6, -4.4, 1.8)
          else look(5.4, 0.9, 0.3, 1.8)
        } else if (pick < 0.7) look(at.x + 6 * (r() - 0.5), 0.2, at.z + 2, 1.2)
        else look(1.4 * r(), 9, 26, 1.6)
      }
      aim(dt)
    },
    draw,
  }
}
