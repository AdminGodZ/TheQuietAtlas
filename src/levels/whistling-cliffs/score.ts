import type { Score } from '../../audio/scores.ts'

// Seven beats, dry and sunny: an oboe over plucked strings and marimba, with
// two hands on a drum. The six whistle stones are tuned to the same scale.
export const score: Score = {
  seconds: 2.94,
  beats: 7,
  entry: 0.46,
  space: 0.27,
  field: [
    ['boat', 0.83, 0.027],
    ['wind', 0.72, 0.015],
    ['birds', 1.12, 0.004, 0.3],
  ],
  bars: [
    ['D9', 74, -1, 72, 69, -1, 71, 69],
    ['C9', 67, -1, 64, 67, 69, -1, -1],
    ['G9', 71, -1, 69, 67, -1, 69, 71],
    ['D9', 69, -1, -1, -1, 0, 0, 0],
    ['Em', 71, -1, 74, 76, -1, 74, 71],
    ['Am', 72, -1, 71, 69, -1, 67, 64],
    ['G9', 67, 69, 71, 74, -1, 71, 69],
    ['Ds', 69, -1, -1, -1, -1, 0, 0],
    ['D9', 78, -1, 76, 74, -1, 72, 74],
    ['C9', 76, -1, 72, 67, -1, -1, 0],
    ['G', 71, 72, 71, 69, 67, -1, 64],
    ['D5', 62, -1, -1, -1, -1, -1, 0],
  ],
  form: ['sun', 'goats', 'sun', 'shade', 'climb', 'sea'],
  arrange({ bar, section, root, low, mid, high, line, lead, play, hit }) {
    const still = section === 'sea'
    // Two and two and three.
    line('pluck', [root, 0, low, mid - 12, 0, low, high - 12], still ? 0.09 : 0.165, 0.9)
    if (section !== 'goats' && !still) lead('oboe', section === 'shade' ? 0.13 : 0.176, 1.02)
    if (section === 'goats') {
      lead('marimba', 0.2, 0.7)
      line('pizz', [0, mid, 0, high, 0, mid + 12, high], 0.1, 0.5)
    } else if (still) {
      play('oboe', mid, 0, 6.6, 0.075, 0.2, true)
      line('marimba', [low, 0, 0, high, 0, 0, 0], 0.09, 1.4)
    } else line('marimba', [low, high, mid, 0, high, 0, mid, low + 12, 0, high, mid, 0, high, 0], 0.084, 0.8)
    if (section === 'climb') {
      lead('marimba', 0.09, 0.6, 12)
      line('pizz', [root + 12, 0, mid, 0, high, 0, mid], 0.1, 0.5)
    }
    if (still) return
    hit('hand', 0, 0.2, 0.82, -0.2)
    hit('hand', 2, 0.105, 1.22, 0.14)
    hit('hand', 4, 0.15, 0.95, -0.12)
    hit('hand', 5.5, 0.075, 1.4, 0.2)
    if (bar % 4 === 3) hit('hand', 6, 0.12, 1.1, 0.05)
    // The shaker is a guest. It stays away in the shade and in every other pair of bars.
    if (section !== 'shade' && bar % 4 < 2)
      for (const beat of [1, 3, 6]) hit('shaker', beat, 0.026, 0.94, 0.33)
  },
  // The whole cliff breathes in and becomes an organ.
  coda: [
    ['organ', 38, 0, 5.4, 0.2],
    ['organ', 57, 0.35, 5.0, 0.15],
    ['organ', 62, 0.7, 4.7, 0.14],
    ['organ', 66, 1.05, 4.4, 0.12],
    ['organ', 74, 1.45, 4.0, 0.1],
    ['oboe', 69, 1.9, 0.7, 0.15],
    ['oboe', 72, 2.5, 0.5, 0.14],
    ['oboe', 74, 2.95, 2.6, 0.17],
    ['pluck', 50, 3.0, 2.4, 0.2],
    ['marimba', 62, 3.18, 1.8, 0.16],
    ['marimba', 69, 3.36, 1.8, 0.15],
  ],
}
