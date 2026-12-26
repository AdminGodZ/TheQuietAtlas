import * as T from 'three'
import { beat, type Nights } from './rules'

const { smoothstep, clamp } = T.MathUtils
// The four ways in which the night can change, and what the hill shows in between.
export type Turn = 'hop' | 'back' | 'dawn' | 'recall'
export const turn = (from: Nights, to: Nights): Turn =>
  to.length > from.length
    ? 'dawn'
    : to.length < from.length || (beat(to) === 0 && beat(from) > 1)
      ? 'recall'
      : beat(to) < beat(from)
        ? 'back'
        : 'hop'
// Seconds. A night takes many tries, so nobody should have to wait for a hare.
export const spans: Record<Turn, (from: Nights) => number> = {
  hop: () => 0.86,
  back: () => 0.5,
  dawn: () => 2.3,
  recall: (from) => 0.8 + 0.08 * beat(from),
}
// The last part of the way back belongs to the hares at the burrow.
const home = (kind: Turn) => (kind === 'dawn' ? 0.68 : 0.6)

export interface Moment {
  s: Nights
  hour: number
  // Hours that have just rushed by, for the trails of the stars.
  rush: number
  // How far a hare is out of the burrow: 0 asleep in its nest, 1 on the hill.
  out: (hare: number) => number
  // Whether a hare runs as a ghost, 0, or in the flesh, 1.
  flesh: (hare: number) => number
  // The first hare that would be called back, or -1, and whether the ones that would go to
  // sleep show themselves in their nests right now.
  from: number
  blink: boolean
  // A ghost whose whole night is drawn on the hill, or -1.
  chosen: number
}

// Somewhere between two states of the night, from 0 to 1.
export function between(from: Nights, to: Nights, progress: number): Moment {
  const plain = { from: -1, blink: false, chosen: -1 }
  const kind = turn(from, to),
    f = smoothstep(progress, 0, 1)
  // Whenever time moves, the stars draw it.
  const flow = Math.sin(Math.PI * progress) ** 2
  const last = from.length - 1
  if (kind === 'hop' || kind === 'back') {
    const s = kind === 'hop' ? to : from
    return {
      ...plain,
      s,
      hour: kind === 'hop' ? beat(from) + progress : beat(from) + (beat(to) - beat(from)) * f,
      rush: 0.9 * flow * (kind === 'hop' ? 1 : -1),
      out: (i) => +(i < s.length),
      flesh: (i) => +(i === last),
    }
  }
  // Everything runs back to the evening, slowly at first, then in a rush.
  const part = home(kind),
    back_ = clamp(progress / part, 0, 1),
    climb = clamp((progress - part) / (1 - part), 0, 1)
  const awake = to.length - 1
  return {
    ...plain,
    s: from,
    hour: beat(from) * (1 - smoothstep(back_, 0, 1)),
    rush: -1.6 * Math.sin(Math.PI * back_) ** 2,
    out: (i) =>
      kind === 'dawn' ? (i === awake ? climb : +(i <= last)) : i > last ? 0 : i > awake ? 1 - climb : 1,
    flesh: (i) =>
      i === last && (kind === 'dawn' || awake < last)
        ? kind === 'dawn'
          ? 1 - smoothstep(progress, 0.02, 0.2)
          : 1
        : i === awake
          ? smoothstep(progress, part, 1)
          : +(i > awake && kind === 'recall' && climb > 0),
  }
}
