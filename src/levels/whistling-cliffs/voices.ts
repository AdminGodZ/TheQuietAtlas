import type { Clip, Players } from '../../audio/players'

const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)

// Six stones, six voices. They differ in pitch, in colour and in rhythm, so
// that nobody needs a trained ear to tell them apart, and all of them belong to
// the scale of the music. No voice says what the call means. From 6 on it is
// the echo of a stone out of the cave, from 12 on a call that still waits.
function whistle(p: Players, value: number, t: number, x: number) {
  const stone = value % 6,
    echo = value >= 6 && value < 12,
    waits = value >= 12
  const loud = waits ? 0.32 : echo ? 0.5 : 1
  const blow = (at: number, note: number, level: number, life: number, parts: number[], bends?: number[]) => {
    const f = hz(note)
    parts.forEach((weight, i) => {
      if (weight) p.tone(at, f * (i + 1), level * weight * loud, life, x, Math.min(0.12, life * 0.3), bends)
    })
    // The breath that goes with every whistle.
    p.air(at, f * 2.4, f * 1.7, life * 0.8, 0.05 * loud * (level / 0.1), x, 0.05)
  }
  const sing = (at: number) => {
    const long = waits ? 2.6 : 1
    switch (stone) {
      case 0:
        // The great ring: a round, hollow hoot.
        blow(at, 62, 0.15, 0.95 * long, [1, 0, 0.16])
        break
      case 1:
        // The needle: high, thin and trembling.
        blow(at, 81, 0.062, 0.85 * long, [1, 0.2], [1, 1.012, 0.99, 1.012, 0.99, 1.012, 0.99, 1.008, 1])
        break
      case 2:
        // Two holes that quarrel: a quick warble.
        for (let i = 0; i < (waits ? 9 : 4); i++)
          blow(at + i * (waits ? 0.26 : 0.135), i % 2 ? 69 : 67, 0.1, waits ? 0.3 : 0.16, [1, 0.32])
        break
      case 3:
        // The snail: reedy, and it always says it twice.
        blow(at, 76, 0.07, 0.3 * long, [1, 0, 0.5, 0, 0.3])
        blow(at + 0.36 * long, 76, 0.078, 0.62 * long, [1, 0, 0.5, 0, 0.3])
        break
      case 4:
        // The pipes: one after the other, like a breath along a row of reeds.
        for (const [i, note] of [71, 74, 78].entries())
          blow(at + 0.1 * i * long, note, 0.062, (1 - 0.12 * i) * long, [1, 0.42, 0.12])
        break
      default:
        // The mushroom: so deep that one feels it before one hears it.
        blow(at, 45, 0.2, 1.1 * long, [1, 0.62, 0.4, 0.18])
        if (!waits) p.clip('felt', at, 0.2 * loud, x, 0.6)
    }
  }
  sing(t)
  if (echo) {
    // The cave answers itself.
    for (const [delay, share] of [
      [0.19, 0.4],
      [0.41, 0.18],
    ] as const)
      blow(t + delay, [62, 81, 69, 76, 74, 45][stone]!, 0.08 * share, 0.6, [1, 0.2])
  }
}

// A bleat shakes, and it is never quite in tune.
function bleat(p: Players, f: number, t: number, x: number) {
  const shake = [0.88, 1.03, 0.95, 1.05, 0.96, 1.05, 0.95, 1.03, 0.93, 0.98, 0.82]
  const life = 0.72 - f / 1400
  for (const [i, weight] of [0.5, 1, 0.75, 0.5, 0.24, 0.12].entries())
    p.tone(t, f * (i + 1), 0.036 * weight, life, x, 0.03, shake)
  p.air(t, f * 4.5, f * 3, life * 0.7, 0.03, x, 0.02)
}

type Hit = (name: Clip, level: number, rate?: number, delay?: number, span?: number) => void
// Small hard hooves on limestone, and the bell at the neck.
function hoof(p: Players, hit: Hit, goat: number, t: number, x: number) {
  hit('rock', 0.13, 1.7, 0, 0.12)
  hit('block', 0.1, 1.5, 0.035, 0.1)
  const f = [1230, 980, 1610][goat] ?? 1230
  for (const [i, r] of [1, 2.63].entries()) p.tone(t + 0.03, f * r, 0.011 / (1 + i), 0.36, x, 0.002)
}
// One that means it.
function stamp(hit: Hit) {
  hit('rock', 0.24, 1.05, 0, 0.2)
  hit('felt', 0.2, 1.2, 0.004)
}

// The sounds that are different on this island. All others stay as they are.
export function cliffs(p: Players, kind: string, value: number, t: number, x: number, hit: Hit) {
  if (kind === 'whistle') whistle(p, value, t, x)
  else if (kind === 'voice') bleat(p, value, t, x)
  else if (kind === 'foot') hoof(p, hit, value - 1, t, x)
  else if (kind === 'strike') stamp(hit)
  else return false
  return true
}
