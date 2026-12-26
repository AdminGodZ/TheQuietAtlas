import type { Score } from '../../audio/scores.ts'

// A morning air for a village nobody can see. At first there is only an oboe,
// a few notes of a harp and strings that hardly breathe. With every lamp that
// burns one more neighbour takes up an instrument, and the weather colours how
// they play. The mood is: lamps alight, then sun, rain, snow and fog.
export const score: Score = {
  seconds: 4.38,
  beats: 6,
  entry: 0.86,
  space: 0.58,
  field: [
    ['wind', 0.71, 0.034, 0.2],
    ['stream', 1.34, 0.05, 0.4],
    ['birds', 0.92, 0.021],
  ],
  bars: [
    ['D9', 0, 0, 74, -1, 73, 69],
    ['Em9', 71, -1, -1, -1, 0, 0],
    ['D9', 0, 0, 69, -1, 71, 73],
    ['A6', 66, -1, -1, -1, 0, 0],
    ['G', 0, 0, 71, -1, 69, 67],
    ['Fism', 69, -1, 66, -1, 64, 0],
    ['Em9', 0, 64, 66, 67, -1, 71],
    ['As', 69, -1, -1, -1, -1, 0],
    ['D9', 74, -1, 73, 69, -1, 66],
    ['Bm', 71, -1, -1, 69, 66, -1],
    ['G', 67, -1, 71, 74, -1, 73],
    ['A6', 73, -1, -1, 71, 69, -1],
    ['Bm', 66, -1, 69, 71, -1, 73],
    ['Em9', 74, -1, -1, 76, 74, 71],
    ['As', 69, -1, 71, -1, 73, -1],
    ['D9', 74, -1, -1, -1, -1, 0],
  ],
  form: ['alone', 'answered'],
  arrange({ bar, section, root, low, mid, high, mood, play, line, lead }) {
    const [lamps = 4, , rain = 0, snow = 0, fog = 0] = mood
    const even = bar % 2 === 0
    // With everybody awake the band is large, so each of them plays a little softer.
    const ease = lamps >= 4 ? 0.74 : lamps >= 3 ? 0.87 : 1
    // Strings like breath on a window, lower and closer in the fog.
    play('tremolo', fog > 0.5 ? low : mid, 0, 6, ease * (0.13 + 0.05 * fog))
    if (!even) play('tremolo', high, 2, 4, 0.08 * ease)
    // The harp is the weather: single drops, steady rain, or high and frosty.
    if (rain > 0.5) line('harp', [low, mid, high, mid, high, mid + 12], 0.17 * ease, 1.6)
    else {
      const up = snow > 0.5 ? 12 : 0
      line(
        'harp',
        even ? [low + up, 0, mid + up, 0, 0, high + up] : [0, mid + up, 0, high + up, 0, 0],
        0.21 * ease,
        2.4,
      )
    }
    // The second time round the oboe leaves gaps for the others to answer.
    if (section === 'alone' || bar < 8 || lamps < 1) lead('oboe', ease * (0.25 - 0.08 * fog))
    else if (even) lead('oboe', 0.27 * ease)
    if (lamps >= 1)
      line(
        'pizz',
        even ? [root + 24, 0, 0, low + 12, 0, mid] : [root + 24, 0, mid, 0, low + 12, 0],
        0.2 * ease,
        0.7,
      )
    if (lamps >= 2) {
      if (section === 'answered' && bar >= 8 && !even) lead('clarinet', 0.27 * ease)
      else line('clarinet', [mid, -1, -1, low + 12, -1, -1], 0.13 * ease)
    }
    if (lamps >= 3) line('cello', [root + 12, -1, -1, -1, low, -1], 0.23 * ease)
    if (lamps >= 4) {
      line('glock', [0, high + 12, 0, 0, mid + 24, 0], 0.11 * ease, 1.8)
      if (section === 'answered') lead('cello', 0.12 * ease, 1, -12)
    }
  },
  coda: [
    ['tremolo', 57, 0, 3.6, 0.147],
    ['tremolo', 66, 0.1, 3.5, 0.112],
    ['harp', 50, 0, 2.6, 0.266],
    ['harp', 57, 0.16, 2.5, 0.231],
    ['harp', 62, 0.31, 2.4, 0.231],
    ['harp', 66, 0.45, 2.3, 0.231],
    ['harp', 69, 0.58, 2.2, 0.231],
    ['cello', 38, 0.05, 3.7, 0.252],
    ['oboe', 69, 0.72, 0.5, 0.231],
    ['oboe', 71, 1.18, 0.34, 0.231],
    ['oboe', 73, 1.5, 0.34, 0.238],
    ['oboe', 74, 1.84, 2.3, 0.252],
    ['clarinet', 66, 1.84, 2.2, 0.189],
    ['pizz', 62, 1.84, 0.5, 0.245],
    ['glock', 86, 1.86, 1.9, 0.133],
    ['glock', 90, 2.3, 1.7, 0.105],
    ['harp', 86, 2.62, 1.9, 0.161],
  ],
}
