import * as T from 'three'
import type { Hare } from './hares'

const { sin, cos, PI, exp, floor } = Math
const { lerp } = T.MathUtils
const ease = (a: number, b: number, x: number) => T.MathUtils.smoothstep(x, a, b)
export const sides = [
  ['L', -1],
  ['R', 1],
] as const
// Every so often a hare that has nothing to do washes its long ears.
const every = 19,
  bath = 4.4

function ears(h: Hare, back: number, twist: (side: number) => number, fold = 0) {
  for (const [side, n] of sides) {
    h.ears.get('ear' + side)!.rotation.set(-back, twist(n), n * -0.06 * back)
    h.ears.get('tip' + side)!.rotation.set(-back * 0.55 + fold, 0, 0)
  }
}
export interface Mood {
  // It rises to look out, with its forepaws hanging down.
  alert: number
  // How far it lifts its head to the sky, and to which side.
  up?: number
  aside?: number
  washes?: boolean
}
export function sit(
  h: Hare,
  t: number,
  still: boolean,
  i: number,
  { alert, up = 0, aside = 0, washes }: Mood,
) {
  h.pose('Sit')
  const time = still ? 0.9 : t + i * 7.3
  const breath = still ? 0 : sin(time * 2.1)
  const b = h.bones()
  b.get('chest')!.scale.set(1 + 0.012 * breath, 1 + 0.006 * breath, 1 + 0.016 * breath)
  // It listens this way and that, in small quick turns.
  const slow = time * 0.31,
    step = floor(slow),
    f = ease(0, 0.12, slow - step)
  const look = (n: number) => sin(n * 12.9898 + i * 4.1) * 0.5
  const yaw = (still ? 0.14 * sin(i * 2.1) : lerp(look(step), look(step + 1), f)) * (1 - 0.7 * up) + aside
  const wet = still || !washes ? 0 : (time + 9) % every
  const w = ease(0, 0.45, wet) * ease(bath, bath - 0.5, wet)
  if (w > 0) return wash(h, wet, w, breath)
  b.get('chest')!.rotation.x = -0.42 * alert
  for (const [s, n] of sides) {
    b.get('arm' + s)!.rotation.set(-0.25 * alert, 0, 0)
    b.get('hand' + s)!.rotation.set((1.5 + 0.1 * n) * alert, 0, 0)
  }
  b.get('neck')!.rotation.set(0.02 + 0.03 * breath + 0.16 * alert - 0.2 * up, yaw * 0.45, 0)
  h.head.rotation.set(-0.03 + 0.05 * look(step + 9) + 0.22 * alert - 0.42 * up, yaw * 0.55, yaw * 0.12)
  ears(h, 0.04 * sin(time * 0.7) + 0.24 * up, (n) =>
    still ? 0.05 * n : 0.34 * exp(-(((slow - step - 0.3 - 0.2 * n) / 0.09) ** 2)) * n,
  )
  h.blink(still ? 1 : 1 - Math.max(0, cos(time * 1.27)) ** 90)
}
// One ear at a time is pulled down between the forepaws and combed from root to tip.
function wash(h: Hare, t: number, w: number, breath: number) {
  const b = h.bones()
  const side = t < bath / 2 ? -1 : 1
  const pull = ease(0.35, 0.8, t % (bath / 2)) * ease(bath / 2, bath / 2 - 0.35, t % (bath / 2))
  const comb = sin((t % (bath / 2)) * 9.2)
  b.get('chest')!.rotation.x = -0.24 * w
  b.get('neck')!.rotation.set((0.32 + 0.02 * breath) * w, -0.1 * side * w, 0.1 * side * w)
  h.head.rotation.set((0.36 + 0.05 * comb) * w, 0.12 * side * w, -0.3 * side * w * pull)
  for (const [s, n] of sides) {
    const near = n === side ? 1 : 0.75
    b.get('arm' + s)!.rotation.set((-1.35 - 0.16 * comb * near) * w, 0, 0.12 * n * w)
    b.get('hand' + s)!.rotation.set((-1.28 + 0.34 * comb * near) * w, 0, 0.2 * n * w)
    const mine = n === side ? pull : 0
    h.ears.get('ear' + s)!.rotation.set((1.15 * mine - 0.1) * w, 0.5 * n * mine * w, 0.2 * n * mine * w)
    h.ears.get('tip' + s)!.rotation.set((0.5 + 0.12 * comb) * mine * w, 0, 0)
  }
  h.blink(1 - 0.8 * w * pull)
}
// One bound: the back uncoils, the hare flies stretched, and folds up to land.
export function run(h: Hare, bound: number, air: number) {
  h.pose('Stand')
  const reach = sin((bound - 0.02) * 2 * PI) * 0.5 + 0.5,
    fold = 1 - reach
  const near = Math.min(1, air * 6)
  const b = h.bones()
  const set = (name: string, x: number, y = 0, z = 0) => b.get(name)!.rotation.set(x, y, z)
  set('loin', -0.05 + 0.12 * cos(bound * 2 * PI))
  set('hips', lerp(0.62, -0.2, reach))
  set('chest', lerp(0.34, -0.12, reach))
  set('neck', lerp(-0.1, 0.34, reach))
  h.head.rotation.set(lerp(-0.3, -0.36, reach), 0, 0)
  set('scut', 0.3 * fold)
  for (const [s, n] of sides) {
    const lag = 0.1 * n
    set('arm' + s, lerp(0.75, -1.12, reach) + lag)
    set('hand' + s, lerp(0.7, -0.18, reach))
    set('thigh' + s, lerp(-0.95, 0.72, reach) + lag * 0.7)
    set('shank' + s, lerp(0.25, -0.62, reach))
    set('foot' + s, lerp(-0.4, 1.12, reach) * (0.5 + 0.5 * near))
  }
  ears(h, 0.72 + 0.16 * fold, () => 0)
  h.blink(1)
}
// Asleep. "stir" is how far something has woken it, from 0 to 1.
export function sleep(h: Hare, i: number, t: number, still: boolean, stir = 0) {
  h.pose('Sleep')
  const breath = still ? 0 : sin(t * 1.25 + i * 1.9)
  // Now and then one of them dreams, and its ears run.
  const dream = still ? 0 : ease(0.9, 1, sin(t * 0.21 + i * 2.6)) * sin(t * 23)
  const b = h.bones()
  b.get('chest')!.scale.set(1 + 0.012 * breath, 1 + 0.026 * breath, 1 + 0.01 * breath)
  b.get('neck')!.rotation.set(0.05 - 0.16 * stir, 0, 0)
  h.head.rotation.set(0.02 + 0.012 * breath - 0.12 * stir, 0, 0.05 * (i % 2 ? 1 : -1))
  ears(
    h,
    (1.3 + 0.1 * (i % 3)) * (1 - 0.8 * stir) + 0.05 * dream,
    (n) => -0.3 * n * (1 - stir) + 0.05 * dream,
  )
  h.blink(0.85 * ease(0.3, 0.9, stir))
}
