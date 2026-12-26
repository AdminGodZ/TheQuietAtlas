import { between, waiting, type Stance } from './mantis'
import { glide } from '../../world/isles/travel'
import { clamp } from '../../world/motion'

// The good manners of the mantis, as poses it passes through at given times.
const { sin, PI } = Math
const pose = (change: Partial<Stance>): Stance => ({ ...waiting, ...change })
const folded = waiting.left
const swept = [0.9, -0.35, 0.35, 0.85, 0.15, -0.35, 0.6, 0.25, -0.7, 0.5, 0.1, -0.8],
  heart = [0.3, -0.62, 0.7, -0.72, 0.42, 0.5, -0.75, -0.3, 0.45, -0.6, -0.5, 0.4],
  cocked = [0.34, -0.3, 0.9, 0.2, 0.95, 0.12, 0.02, -0.4, 0.92, 0, -0.5, 0.85],
  ahead = [0.02, 0.06, 1, -0.02, 0.16, 1, 0, -0.06, 1, 0, -0.55, 0.85],
  behind = [0.62, -0.42, 0.4, 0.8, 0.35, -0.5, 0.4, -0.2, -0.9, 0.3, -0.5, -0.8]
const bow = pose({
  height: 0.74,
  body: 0.02,
  chest: 0.06,
  curl: 0.16,
  nod: 0.62,
  wings: 0.12,
  left: swept,
  right: heart,
})
const deep = pose({
  height: 0.56,
  body: -0.1,
  chest: -0.16,
  curl: 0.1,
  nod: 0.85,
  wings: 0.85,
  left: swept,
  right: swept,
})
const crouch = pose({
  height: 0.6,
  body: 0.3,
  chest: 0.72,
  curl: 0.5,
  wings: 0.3,
  left: cocked,
  right: cocked,
})
export const flying = pose({
  height: 1.0,
  body: 0.3,
  chest: 0.5,
  curl: 0.14,
  tuck: 1,
  wings: 1,
  left: cocked,
  right: cocked,
})
export const striking = pose({
  height: 1.0,
  body: 0.12,
  chest: 0.42,
  curl: 0.08,
  tuck: 1,
  wings: 1,
  left: behind,
  right: ahead,
})
const landed = pose({
  height: 0.62,
  body: 0.22,
  chest: 0.8,
  wings: 0.4,
  nod: 0.1,
  left: cocked,
  right: folded,
})
// One foreleg at the chin, the head on one side.
const chin = [0.22, -0.52, 0.8, -0.16, 0.95, 0.28, -0.42, 0.3, 0.85, -0.5, 0.75, 0.4]
const musing = pose({ tilt: 0.36, nod: 0.05, lean: -0.05, chest: 0.98, right: chin })
const amused = pose({ tilt: -0.42, nod: -0.08, lean: 0.05, wings: 0.16, chest: 1.0 })
const weighing = pose({ tilt: 0.2, nod: 0.12, lean: 0.07, chest: 0.82, left: chin })
// The blade is drawn through the mouth from its root to its point.
const mouth = (f: number) => [
  0.12,
  -0.42,
  0.9,
  -0.34 + 0.12 * f,
  0.9,
  0.34,
  -0.62,
  0.1 - 0.6 * f,
  0.62,
  -0.6,
  -0.2,
  0.7,
]
const wipe = (f: number) => pose({ nod: 0.2 - 0.14 * f, tilt: -0.14 + 0.1 * f, chest: 0.96, right: mouth(f) })
const raised = (wag: number) => [0.34, 0.02, 0.95, 0.16, 0.92, 0.36, wag, 1, 0.12, wag * 1.4, 0.9, 0.35]
const tut = (wag: number) => pose({ nod: 0.04, tilt: 0.1, turn: -0.5 * wag, chest: 1.0, right: raised(wag) })
const spread = pose({ height: 1.0, wings: 0.9, chest: 1.06, nod: -0.12, curl: 0.42 })
const upwards = pose({ nod: -0.34, tilt: 0.12, chest: 1.0 })
const offered = [0.26, -0.3, 0.95, 0.05, 0.06, 1, -0.2, 0.02, 1, -0.3, 0.45, 0.85],
  lowered = [0.8, 0.3, 0.15, 0, -0.95, 0.4, -0.75, -0.5, 0.2, -0.1, -0.2, 1]
const offering = pose({ height: 0.86, chest: 0.62, nod: 0.24, wings: 0.3, left: offered, right: offered })
const laying = pose({
  height: 0.62,
  body: -0.04,
  chest: 0.05,
  nod: 0.4,
  wings: 0.5,
  left: lowered,
  right: lowered,
})

type Act = [time: number, stance: Stance][]
const acts = {
  greet: [
    [0.42, bow],
    [0.86, bow],
    [1.4, waiting],
  ],
  // The same bow, short, for the many times a court is lost.
  condole: [
    [0.26, bow],
    [0.46, bow],
    [0.8, waiting],
  ],
  yield: [
    [0.24, amused],
    [0.5, amused],
    [1.02, deep],
    [1.55, deep],
    [1.95, waiting],
  ],
  muse: [
    [0.3, musing],
    [2.4, musing],
    [2.8, waiting],
  ],
  weigh: [
    [0.3, weighing],
    [2.4, weighing],
    [2.8, waiting],
  ],
  admire: [
    [0.22, amused],
    [0.75, amused],
    [1.1, waiting],
  ],
  crouch: [
    [0.12, crouch],
    [2, crouch],
  ],
  fly: [
    [0.14, flying],
    [3, flying],
  ],
  strike: [
    [0.055, striking],
    [0.16, striking],
    [0.32, flying],
    [3, flying],
  ],
  land: [
    [0.09, landed],
    [0.17, landed],
    [0.52, waiting],
  ],
  wipe: [
    [0.32, wipe(0)],
    [0.85, wipe(1)],
    [1.05, wipe(0)],
    [1.6, wipe(1)],
    [2.05, waiting],
  ],
  tut: [
    [0.16, tut(-0.4)],
    [0.3, tut(0.42)],
    [0.44, tut(-0.42)],
    [0.58, tut(0.36)],
    [0.98, waiting],
  ],
  preen: [
    [0.5, spread],
    [1.4, spread],
    [2.1, waiting],
  ],
  gaze: [
    [0.6, upwards],
    [2.2, upwards],
    [2.9, waiting],
  ],
  offer: [
    [0.45, offering],
    [1.0, offering],
    [1.75, laying],
    [2.1, laying],
    [2.85, bow],
    [3.4, bow],
    [4.2, waiting],
  ],
} satisfies Record<string, Act>
export type Manner = keyof typeof acts
export const span = (name: Manner) => acts[name].at(-1)![0] as number
// What it does while it waits, never twice the same in a row.
export const idle: Manner[] = ['wipe', 'preen', 'gaze', 'wipe', 'muse', 'admire']

export function stanceAt(name: Manner, from: Stance, t: number): Stance {
  let before: [number, Stance] = [0, from]
  for (const key of acts[name] as Act) {
    if (t < key[0])
      return between(before[1], key[1], glide(clamp((t - before[0]) / (key[0] - before[0]), 0, 1)))
    before = key
  }
  return before[1]
}
export const posed = { bow, waiting, laid: bow }
// A small quiver of the blade while it is being cleaned.
export const quiver = (t: number) => 0.012 * sin(2 * PI * 5 * t)
