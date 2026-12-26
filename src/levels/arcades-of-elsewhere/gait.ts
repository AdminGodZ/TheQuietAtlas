import * as T from 'three'
import { big, link, links, size, type Peacock } from './peacock'
import { ground, slope } from './walk'
import { clamp } from '../../world/motion'

// How the peacock moves. Somebody says where it should be and which way it
// should face. The rest follows from that: feet that stay where they were set
// down, a head that holds still for a moment and then catches up, and a train
// that is dragged over every step.
const { atan2, acos, cos, exp, hypot, max, min, PI, sin, sign, sqrt } = Math
const turnOf = (a: number) => a - 2 * PI * Math.round(a / (2 * PI))
const ease = (from: number, to: number, rate: number, dt: number) => to + (from - to) * exp(-rate * dt)
// Two bones each: their lengths and how they lean at rest.
const thigh = 0.2298 * big,
  shank = 0.2515 * big,
  rest1 = -0.197,
  rest2 = 0.2286
const hipHigh = 0.5 * big,
  sole = 0.03 * big
// The height of the train above the ground, from its root to its tip.
const fall = Array.from(
  { length: links },
  (_, i) => ([0.75, 0.74, 0.665, 0.54, 0.39, 0.25, 0.145, 0.08, 0.045][i] ?? 0.03) * size,
)
const long = link * size
// How far each link can bend against the one before it.
const give = [0.75, 0.5, 0.42, 0.36, 0.34, 0.32]

interface Foot {
  hip: number
  side: number
  // Where it stands at rest, before or behind the hip.
  ahead: number
  at: T.Vector3
  from: T.Vector3
  // Runs from 0 to 1 while the foot is in the air.
  swing: number
  span: number
}
export function gait(bird: Peacock, step: () => void) {
  const { body, turns, spine, rump, bones, uniforms } = bird
  const feet: Foot[] = [4, 7].map((hip, i) => ({
    hip,
    side: i ? -0.078 * big : 0.078 * big,
    ahead: i ? -0.13 : 0.15,
    at: new T.Vector3(),
    from: new T.Vector3(),
    swing: 1,
    span: 0.2,
  }))
  const at = new T.Vector2(),
    pace = new T.Vector2()
  let y = 0,
    face = 0,
    beat = 0,
    speed = 0,
    hurry = 0,
    clock = 0
  // Where it looks, seen from its breast, and what it wants to look at.
  const gaze = new T.Vector2(-0.68, 0.02),
    wish = new T.Vector2(-0.68, 0.02)
  const own = { duck: 0, open: 0, rattle: 0, sink: 0 }
  // How high it is over the ground when it has flown up somewhere. The train
  // hears of it a little later, one feather after the other.
  const aloft = new Array<number>(links).fill(0)
  let wing = 0
  const p = new T.Vector3(),
    q = new T.Vector3()

  const forward = (out: T.Vector3, side: number, ahead: number) =>
    out.set(at.x + sin(face) * ahead + cos(face) * side, 0, at.y + cos(face) * ahead - sin(face) * side)
  // A foot can only be where the leg reaches.
  function leg(f: Foot, lean: number) {
    q.copy(f.at).sub(body.position)
    const side = q.x * cos(face) - q.z * sin(face) - f.side,
      ahead = q.x * sin(face) + q.z * cos(face)
    const down = sqrt((hipHigh - q.y - sole) ** 2 + side ** 2)
    // The hip leans with the body, and the leg starts from there.
    const d = clamp(hypot(down, ahead), 0.35, thigh + shank - 0.002)
    const base = atan2(ahead, down)
    const a1 = base - acos(clamp((thigh ** 2 + d ** 2 - shank ** 2) / (2 * thigh * d), -1, 1))
    const a2 = atan2(d * sin(base) - thigh * sin(a1), d * cos(base) - thigh * cos(a1))
    const up = f.swing < 1 ? sin(PI * f.swing) : 0
    const hip = rest1 - a1 - lean,
      hock = rest2 - a2 - lean - hip
    turns[f.hip]!.set(hip, 0, clamp(atan2(side, down), -0.4, 0.4))
    turns[f.hip + 1]!.set(hock, 0, 0)
    turns[f.hip + 2]!.set(1.05 * up * min(1, 0.3 + speed) - (hip + hock) - lean, 0, 0)
  }
  const base = (i: number, x: number, z: number) => (wing ? aloft[i]! : slope(x, z))
  function height(i: number, x: number, z: number, root: number) {
    return base(i, x, z) + fall[i]! + root * 0.72 ** i
  }
  // Every link follows the one before it and lies down on whatever is there.
  function drag(dt: number, settle: number) {
    p.set(0, fall[0]!, -0.17 * 1.3 * size)
      .applyMatrix4(bones[0]!)
      .applyMatrix4(body.matrixWorld)
    spine[0]!.copy(p)
    const lift = p.y - base(0, p.x, p.z) - fall[0]!
    let way = face + PI
    for (let i = 1; i < links; i++) {
      const a = spine[i - 1]!,
        s = spine[i]!
      let bend = turnOf(atan2(s.x - a.x, s.z - a.z) - way)
      const most = give[min(i - 1, give.length - 1)]!
      const calm = 0.05 * sin(i * 0.9)
      bend = ease(clamp(bend, -most, most), calm, settle, dt)
      way += bend
      s.y = height(i, s.x, s.z, lift)
      const flat = sqrt(max(0.3 * long * long, long * long - (s.y - a.y) ** 2))
      s.x = a.x + sin(way) * flat
      s.z = a.z + cos(way) * flat
      s.y = height(i, s.x, s.z, lift)
    }
  }
  function pose() {
    const run = min(1, speed / 2.2)
    const wave = 2 * PI * beat
    const breath = sin(clock * 1.7)
    const { duck, sink } = own
    // The body dips twice for every pair of steps, and lower for a low arch.
    body.position.set(
      at.x,
      y - 0.075 * run + 0.03 * run * cos(2 * wave) - 0.3 * duck - sink + 0.004 * breath,
      at.y,
    )
    body.rotation.y = face
    body.updateMatrixWorld(true)
    const lean = 0.05 * run - 0.1 * duck + 0.012 * breath
    turns[0]!.set(lean, 0, 0.035 * run * sin(wave))
    // The head stays behind for half a step and then shoots forward.
    const nod = run * 0.13 * sin(2 * wave + 0.8)
    const [side, up] = [gaze.x, gaze.y]
    turns[1]!.set(-0.06 + 1.05 * duck + nod + 0.1 * run - 0.2 * up + 0.01 * breath, 0.15 * side, 0)
    turns[2]!.set(0.05 + 0.45 * duck + 0.5 * nod - 0.3 * up, 0.27 * side, -0.03)
    turns[3]!.set(0.04 - 1.2 * duck - 1.6 * nod - 0.1 * run - 0.5 * up, 0.58 * side, 0)
    for (const f of feet) leg(f, lean)
    bird.bow()
    rump
      .makeTranslation(0, 0.61 * big, -0.2 * big)
      .premultiply(bones[0]!)
      .premultiply(body.matrixWorld)
    uniforms.open.value = own.open
    uniforms.rattle.value = own.rattle
  }
  return {
    at,
    own,
    get face() {
      return face
    },
    get speed() {
      return speed
    },
    get height() {
      return y
    },
    // Look over there, sharply. Without a place it looks where it goes.
    look(x: number, h: number, z: number) {
      const turn = turnOf(atan2(x - at.x, z - at.y) - face)
      wish.set(clamp(turn, -1.9, 1.9), clamp(atan2(h - y - 2, hypot(x - at.x, z - at.y)), -0.6, 0.7))
    },
    glance(side: number, up: number) {
      wish.set(side, up)
    },
    // Leave the ground: "h" is a height, and 0 means to be back on it.
    fly(h: number, dt: number) {
      if (!wing) aloft.fill(y)
      wing = h
      aloft.forEach((a, i) => (aloft[i] = dt ? ease(a, h, 30 / (1 + 0.5 * i), dt) : h))
    },
    // Stand here at once, the train laid out straight behind.
    stand(x: number, z: number, turn: number, high = 0) {
      at.set(x, z)
      pace.set(0, 0)
      face = turn
      speed = hurry = beat = clock = 0
      Object.assign(own, { duck: 0, open: 0, rattle: 0, sink: 0 })
      wing = high
      aloft.fill(high)
      y = high || slope(x, z, 0.5)
      gaze.copy(wish)
      for (const f of feet) {
        forward(f.at, f.side, f.ahead)
        f.at.y = high || ground(f.at.x, f.at.z)
        f.swing = 1
      }
      pose()
      let way = 0
      spine.forEach((s, i) => {
        way += i ? 0.05 * sin(i * 0.9) : 0
        const back = (0.17 * 1.3 + (i * link) / 1.2) * size
        s.set(at.x - sin(face + way) * back, y, at.y - cos(face + way) * back)
      })
      for (let i = 0; i < 3; i++) drag(1, 9)
    },
    tick(dt: number, x: number, z: number, wanted: number, settle: number) {
      clock += dt
      const px = at.x,
        pz = at.y
      at.set(x, z)
      const k = 1 - exp(-24 * dt)
      pace.x += ((x - px) / dt - pace.x) * k
      pace.y += ((z - pz) / dt - pace.y) * k
      speed = pace.length()
      const old = face
      const turn = turnOf(wanted - face)
      face = turnOf(face + sign(turn) * min(Math.abs(turn), Math.abs(turn) * (1 - exp(-9 * dt)), 7.5 * dt))
      const spin = Math.abs(turnOf(face - old)) / dt
      y = wing || ease(y, slope(x, z, 0.5), 18, dt)
      gaze.x = ease(gaze.x, wish.x, 17, dt)
      gaze.y = ease(gaze.y, wish.y, 17, dt)
      // Longer strides, not only quicker ones, the faster it goes.
      hurry = speed + 0.42 * spin
      const stride = clamp(0.85 + 0.3 * hurry, 0.9, 2.5)
      const walking = hurry > 0.12
      const rate = hurry / stride
      const stay = clamp(0.66 / stride, 0.27, 0.62)
      if (walking) beat = (beat + rate * dt) % 1
      feet.forEach((f, i) => {
        if (f.swing < 1) {
          f.swing = min(1, f.swing + dt / f.span)
          const left = (1 - f.swing) * f.span
          // Set it down where the body will be, and a bit beyond.
          forward(p, f.side, walking ? 0 : f.ahead)
          const lead = walking ? left + stay / rate / 2 : 0
          p.x += pace.x * lead
          p.z += pace.y * lead
          const reach = hypot(p.x - at.x, p.z - at.y)
          if (reach > 0.62)
            p.set(at.x + ((p.x - at.x) * 0.62) / reach, 0, at.y + ((p.z - at.y) * 0.62) / reach)
          p.y = wing || ground(p.x, p.z)
          const u = f.swing * f.swing * (3 - 2 * f.swing)
          f.at.lerpVectors(f.from, p, u)
          f.at.y += (0.12 + 0.1 * min(1, speed / 3)) * sin(PI * f.swing)
          if (f.swing === 1) step()
          return
        }
        forward(p, f.side, f.ahead)
        if (wing) {
          // In the air they hang, and on a wall they stand side by side.
          f.at.copy(p).setY(wing)
          return
        }
        const off = hypot(p.x - f.at.x, p.z - f.at.z)
        const due = (beat + i * 0.5) % 1 > stay
        const other = feet[1 - i]!
        if (walking ? due && (off > 0.1 || spin > 0.5) : off > 0.07 && other.swing === 1) {
          f.from.copy(f.at)
          f.swing = 0
          f.span = walking ? max(0.09, (1 - stay) / rate) : 0.24
        }
      })
      pose()
      drag(dt, settle)
    },
  }
}
export type Gait = ReturnType<typeof gait>
