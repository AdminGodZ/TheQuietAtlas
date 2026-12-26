import * as T from 'three'
import { blend, stance, type Pose } from './goat'

const { sin, PI, abs } = Math
const { lerp, smoothstep } = T.MathUtils

// Where a goat is and how it holds itself at one moment.
export interface Moment {
  at: T.Vector3
  yaw: number
  pose: Pose
  // How fast the air streams past it, for coat, ears and beard.
  rush: T.Vector3
}
type Feet = Pose['feet']
const feet = (a: number[], b: number[], c: number[], d: number[]) => [a, b, c, d] as Feet

// The gather: weight back, head low, hind legs folded like springs.
const gather = stance({
  rise: -0.115,
  slope: -0.1,
  curl: 0.1,
  neck: 0.98,
  nod: 0.42,
  ears: [0.7, 0.7],
  tail: 0.7,
  feet: feet([0, 0, 0.05], [0, 0, -0.03], [0.01, 0, 0.1], [-0.01, 0, 0.05]),
})
// The hind legs are straight, the front is already gone.
const push = stance({
  rise: 0.06,
  slope: -0.42,
  curl: -0.1,
  neck: 0.55,
  nod: 0.3,
  ears: [0.2, 0.2],
  tail: 1.2,
  feet: feet([0, 0.24, 0.02], [0, 0.2, 0.09], [0, 0, -0.17], [0, 0, -0.22]),
})
const glide = stance({
  rise: 0.0,
  slope: -0.08,
  curl: 0.08,
  neck: 0.8,
  nod: 0.45,
  ears: [-0.9, -0.9],
  tail: 1.5,
  feet: feet([0, 0.21, 0.12], [0, 0.17, 0.2], [0, 0.13, -0.3], [0, 0.17, -0.24]),
})
// Forefeet first, stiff and close together. That is how goats land on nothing.
const touch = stance({
  rise: 0.03,
  slope: 0.34,
  curl: 0.1,
  neck: 0.5,
  nod: 0.62,
  ears: [-0.3, -0.3],
  tail: 1.1,
  feet: feet([0.02, 0, 0.12], [-0.02, 0, 0.05], [0, 0.17, 0.04], [0, 0.21, 0.08]),
})
const absorb = stance({
  rise: -0.125,
  slope: 0.08,
  curl: 0.12,
  neck: 0.96,
  nod: 0.72,
  ears: [-0.1, 0.3],
  tail: 0.9,
  feet: feet([0.02, 0, 0.1], [-0.01, 0, 0.0], [0, 0, 0.06], [0, 0, -0.02]),
})

function film(keys: [number, Pose][], f: number): Pose {
  let i = 0
  while (i < keys.length - 2 && f > keys[i + 1]![0]) i++
  const [t0, a] = keys[i]!,
    [t1, b] = keys[i + 1]!
  return blend(a, b, smoothstep(f, t0, t1))
}
export const turnTo = (from: number, to: number, f: number) => {
  const d = Math.atan2(sin(to - from), Math.cos(to - from))
  return from + d * f
}

// When it leaves the ground and when it is back, as shares of the whole act.
export const off = 0.27,
  down = 0.7

// One leap from ledge to ledge. It swings out around the lip of the next ledge
// on the way up, and falls clear of its own on the way down.
export function leap(
  f: number,
  a: { at: T.Vector3; yaw: number; pose: Pose },
  b: { at: T.Vector3; yaw: number; pose: Pose },
): Moment {
  const rises = b.at.y - a.at.y,
    along = abs(b.at.x - a.at.x) > 1.2
  const side = Math.sign(b.at.x - a.at.x) || Math.sign(a.yaw) || 1
  // Up it goes with its face to the rock, down with its face to the sea.
  const course = along ? side * 1.42 : rises > 0 ? side * 2.25 : side * 0.62
  const g = T.MathUtils.clamp((f - off) / (down - off), 0, 1)
  const at = a.at.clone()
  let climb: number, deep: number
  if (along) {
    climb = g
    deep = g
  } else if (rises > 0) {
    climb = 1 - (1 - g) ** 2.1
    deep = g ** 2.2
  } else {
    climb = g ** 2.1
    deep = 1 - (1 - g) ** 2
  }
  const arc = 4 * g * (1 - g)
  at.x = lerp(a.at.x, b.at.x, g)
  at.y = lerp(a.at.y, b.at.y, climb) + arc * (along ? 0.62 + 0.25 * abs(rises) : 0.34)
  at.z = lerp(a.at.z, b.at.z, deep) + sin(PI * g) * (along ? 0.18 : 0.5)
  const steep = along ? 0 : rises > 0 ? -0.5 : 0.42
  const flying = { ...glide, slope: glide.slope + steep }
  const pose = film(
    [
      [0, a.pose],
      [0.17, gather],
      [off, push],
      [0.47, flying],
      [down, touch],
      [0.8, absorb],
      [1, b.pose],
    ],
    f,
  )
  const yaw =
    f < 0.5
      ? turnTo(a.yaw, course, smoothstep(f, 0, 0.2))
      : turnTo(course, b.yaw, smoothstep(f, down + 0.04, 1))
  const fast = g > 0 && g < 1 ? 1 : 0
  const rush = new T.Vector3(
    (b.at.x - a.at.x) * fast,
    (rises + (along ? 2.5 : 1.4) * (1 - 2 * g)) * fast,
    0,
  ).multiplyScalar(-0.3)
  return { at, yaw, pose, rush }
}

// A short hop over open ground, straight ahead.
export function bound(
  f: number,
  a: { at: T.Vector3; yaw: number; pose: Pose },
  b: { at: T.Vector3; yaw: number; pose: Pose },
  high = 0.5,
): Moment {
  const g = T.MathUtils.clamp((f - 0.14) / 0.64, 0, 1)
  const at = a.at.clone().lerp(b.at, g)
  at.y += 4 * high * g * (1 - g)
  const course = Math.atan2(b.at.x - a.at.x, b.at.z - a.at.z)
  const pose = film(
    [
      [0, a.pose],
      [0.1, gather],
      [0.2, push],
      [0.45, glide],
      [0.76, touch],
      [0.86, absorb],
      [1, b.pose],
    ],
    f,
  )
  const yaw =
    f < 0.5 ? turnTo(a.yaw, course, smoothstep(f, 0, 0.16)) : turnTo(course, b.yaw, smoothstep(f, 0.8, 1))
  return { at, yaw, pose, rush: new T.Vector3() }
}

// It has heard, it is willing, and then it sees what is in its way. "way" is
// where it wanted to go: along, up or down.
export function balk(
  f: number,
  a: { at: T.Vector3; yaw: number; pose: Pose },
  way: { x: number; y: number },
): Moment {
  const side = way.x || Math.sign(a.yaw) || 1
  const course = way.x ? side * 1.42 : way.y > 0 ? side * 2.0 : side * 0.3
  const at = a.at.clone()
  // Two quick steps and a skid with all four feet.
  const run = smoothstep(f, 0.13, 0.27),
    back = smoothstep(f, 0.56, 0.7)
  const reach = way.x ? 0.44 : 0.32
  const gone = run * (1 - back)
  if (way.x) at.x += side * reach * gone
  else if (way.y < 0) at.z += reach * gone
  else at.y += 0.62 * Math.max(0, sin(PI * T.MathUtils.clamp((f - 0.15) / 0.2, 0, 1)))
  const step =
    sin(f * 60) *
    (smoothstep(f, 0.12, 0.15) -
      smoothstep(f, 0.25, 0.28) +
      smoothstep(f, 0.56, 0.59) -
      smoothstep(f, 0.67, 0.7))
  const skid = stance({
    rise: -0.1,
    slope: way.y > 0 ? -0.2 : -0.22,
    curl: 0.1,
    // Up at the rock, or down over the edge: what it looks at is the reason.
    neck: way.y > 0 ? 0.25 : 1.35,
    nod: way.y > 0 ? -0.35 : 1.12,
    ears: [1, 1],
    tail: 1.4,
    feet: feet([0.02, 0, 0.2], [-0.02, 0, 0.16], [0, 0, 0.13], [0, 0, 0.09]),
  })
  const stare = {
    ...skid,
    rise: -0.05,
    slope: skid.slope * 0.6,
    tilt: 0.22 * side,
    ears: [1, 0.4] as [number, number],
  }
  // Then it steps back, tosses its horns and stamps. Twice.
  const beat = (t: number) => Math.max(0, sin(PI * T.MathUtils.clamp((f - t) / 0.085, 0, 1)))
  const lift = beat(0.72) + beat(0.835)
  const cross = stance({
    rise: 0.012 + 0.05 * lift,
    slope: -0.05 - 0.12 * lift,
    neck: 0.62 + 0.16 * lift,
    nod: 0.95 - 0.3 * lift,
    turn: 0.55 * sin(f * 44) * smoothstep(f, 0.68, 0.72) * (1 - smoothstep(f, 0.88, 0.95)),
    ears: [-1, -1],
    tail: 1.3,
    lids: 0.7,
    feet: feet([0, 0.24 * lift, 0.14 * lift + 0.02], [0, 0, 0], [0, 0, -0.03], [0, 0, 0.03]),
  })
  const pose = film(
    [
      [0, a.pose],
      [0.12, gather],
      ...(way.y > 0 ? ([[0.2, push]] as [number, Pose][]) : []),
      [way.y > 0 ? 0.35 : 0.28, skid],
      [0.42, stare],
      [0.54, stare],
      [0.7, cross],
      [0.93, cross],
      [1, a.pose],
    ],
    f,
  )
  for (const [i, p] of pose.feet.entries()) p[1] += 0.09 * Math.max(0, step * (i % 3 ? 1 : -1))
  const yaw =
    f < 0.6 ? turnTo(a.yaw, course, smoothstep(f, 0, 0.16)) : turnTo(course, a.yaw, smoothstep(f, 0.86, 1))
  return { at, yaw, pose, rush: new T.Vector3() }
}
// The moments at which a hoof comes down hard, for dust and sound.
export const stamps = [0.795, 0.91]
