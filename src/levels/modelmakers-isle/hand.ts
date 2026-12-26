import * as T from 'three'
import { deeper } from './heart'
import { footprint, placed } from './poses'
import type { Props } from './props'
import { candle, glass, things as names, type Desk } from './rules'
import { shadow, stir } from './stir'
import layout from './layout.json'

const { sin, cos, exp, min, max, hypot, atan2 } = Math
/** How high above its place a giant has left the picture. */
export const sky = 17
export const up = new T.Vector3(0, 1, 0)

// A thing as one sees it: its small self on the table or in the workshop, and
// how high above its place the giant hangs. From "sky" on there is no giant.
export type Seen = {
  at: T.Vector3
  turn: T.Quaternion
  rise: number
  shiver: number
  // It rocks once more after it has been put down.
  rock: number
  since: number
}
export type Seat = { at: T.Vector3; turn: T.Quaternion; giant: boolean }
export const seat = (s: Desk, thing: number): Seat => {
  const { at, turn, levels } = placed(s, thing)
  return { at, turn, giant: levels[0] === -1 }
}
const sizes = layout.things
export const height = [
  sizes.glass.height,
  0.08,
  sizes.teapot.height,
  sizes.candle.height,
  sizes.biscuit.height,
  sizes.ruler.size[1]!,
]
/** How hard a giant hits the ground. */
export const weight = [0.9, 0.95, 1.1, 0.95, 0.7, 0.85]

/** The place of the island that belongs to a spot of the model on the table. */
export const outside = (p: T.Vector3) => deeper(p.clone(), -1)

// The part of the model where giants may hang over the island. Farther to the
// front they would fly into the camera, so there they stay up in the sky.
const [low, high] = [
  [0.2, -8.2],
  [17.2, 1.2],
] as const
/** How far a small thing is inside the air of the model: 1 over the island, 0 beyond its edge. */
export function above(p: T.Vector3) {
  const g = outside(p)
  const off = hypot(max(low[0] - g.x, 0, g.x - high[0]), max(low[1] - g.z, 0, g.z - high[1]))
  const tall = T.MathUtils.smoothstep(p.y, 3.36, 3.62)
  return (1 - T.MathUtils.smoothstep(off, 0.2, 3.4)) * tall
}

const wobble = new T.Quaternion(),
  axis = new T.Vector3(),
  lean = new T.Vector3()

export function hand(p: Props) {
  const seen: Seen[] = names.map(() => ({
    at: new T.Vector3(),
    turn: new T.Quaternion(),
    rise: sky,
    shiver: 0,
    rock: 0,
    since: 9,
  }))
  // The glass over the candle goes wherever the candle goes.
  let pair = false
  // What hangs in the air: which thing, how fast it moves, and the shadow below it.
  const drift = names.map(() => new T.Vector3())
  let loomed = -1
  const under = new T.Vector3()
  let dark = 0,
    wish = 0,
    windy = 0,
    blow = 0

  function show(i: number, time: number) {
    const s = seen[i]!,
      { root, list } = p.things[i]!
    const from = i === glass && pair ? seen[candle]! : s
    root.position.copy(from.at)
    root.quaternion.copy(from.turn)
    // A thing that hangs swings behind the hand that carries it.
    const d = drift[i === glass && pair ? candle : i]!
    const speed = d.length()
    if (speed > 0.02) {
      axis.set(d.z, 0, -d.x).normalize()
      root.quaternion.premultiply(wobble.setFromAxisAngle(axis, -min(0.34, speed * 0.13)))
    }
    if (from.rock > 0 && from.since < 1.6) {
      const a = from.rock * 0.075 * exp(-4.2 * from.since) * sin(from.since * 19)
      axis.set(cos(i * 2.1), 0, sin(i * 2.1))
      root.quaternion.premultiply(wobble.setFromAxisAngle(axis, a))
      root.position.y += Math.abs(a) * 0.12
    }
    if (from.shiver > 0.01) {
      const k = 0.014 * from.shiver
      root.position.x += k * sin(time * 61 + i)
      root.position.z += k * 0.7 * sin(time * 53 + 2 * i)
      root.quaternion.premultiply(wobble.setFromAxisAngle(up, 0.05 * from.shiver * sin(time * 47)))
    }
    const there = from.rise < sky
    const levels = there ? [-1, ...p.deep] : p.deep
    for (const n of list) n.levels(levels, levels[0], there ? from.rise : 0)
  }

  return {
    seen,
    drift,
    get pair() {
      return pair
    },
    set pair(on: boolean) {
      if (pair && !on) {
        const [a, b] = [seen[glass]!, seen[candle]!]
        a.at.copy(b.at)
        a.turn.copy(b.turn)
        a.rise = b.rise
      }
      pair = on
    },
    /** Put a thing where it belongs, or all of them. */
    rest(s: Desk, only?: number) {
      seen.forEach((one, i) => {
        if (only !== undefined && i !== only) return
        const { at, turn, giant } = seat(s, i)
        one.at.copy(at)
        one.turn.copy(turn)
        one.rise = giant ? 0 : sky
        one.shiver = 0
        drift[i]!.set(0, 0, 0)
      })
      if (only === undefined) {
        pair = s.covered
        for (const one of seen) one.rock = 0
        dark = wish = windy = blow = 0
        loomed = -1
        stir.loom.value.w = stir.squall.value = 0
      }
    },
    rock(i: number, amount = 1) {
      seen[i]!.rock = amount
      seen[i]!.since = 0
    },
    shiver(i: number, amount = 1) {
      seen[i]!.shiver = max(seen[i]!.shiver, amount)
    },
    /**
     * The shadow of a thing that hangs over the island or is about to. It lies
     * on the ground before the giant itself can be seen.
     */
    loom(i: number, amount: number, at?: T.Vector3, wind = 0) {
      loomed = i
      wish = amount
      blow = wind
      under.copy(at ?? outside(seen[i]!.at))
    },
    tick(dt: number) {
      for (const one of seen) {
        one.shiver *= exp(-dt * 3.4)
        one.since += dt
      }
      const f = 1 - exp(-dt * 6)
      dark += (wish - dark) * f
      windy += (blow - windy) * f
      wish = max(0, wish - dt * 5)
      blow = max(0, blow - dt * 5)
      if (dark < 0.004) loomed = -1
    },
    draw(time: number) {
      seen.forEach((_, i) => show(i, time))
      if (loomed < 0) {
        stir.loom.value.w = stir.squall.value = 0
        return
      }
      const s = seen[loomed]!
      const there = s.rise < sky
      const g = outside(s.at)
      const over = there ? g.y + s.rise : under.y + sky
      const tall = max(0, over - under.y)
      const [x, z] = there ? [g.x, g.z] : [under.x, under.z]
      lean.set(1, 0, 0).applyQuaternion(s.turn)
      // It grows out of a wide and pale spot into the shape of the thing. On the
      // ground the shadow of the sun takes over.
      const size = footprint[loomed]!.map((r) => r * (1 - 0.3 * min(1, tall / sky))) as [
        number,
        number,
        number,
      ]
      const near = T.MathUtils.smoothstep(tall, 0.05, 1.5)
      shadow(
        x,
        z,
        there ? over - 0.06 : under.y + 6,
        0.94 * dark * near * (1 - 0.3 * min(1, tall / sky)),
        size,
        atan2(-lean.z, lean.x),
        min(9, tall),
      )
      stir.squall.value = windy
    },
  }
}
export type Hand = ReturnType<typeof hand>
