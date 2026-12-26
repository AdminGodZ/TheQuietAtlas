import type { Score } from '../../audio/scores.ts'

// An old round dance in eleven, three threes and a two, so that every bar is one
// night. It begins with a flute, a plucked string and a bass. Each time the dance comes
// round, one more voice has joined, as one more hare runs over the hill. The last section
// falls back to the three who began.
const steps = [0, 3, 6, 9]
export const score: Score = {
  seconds: 3.41,
  beats: 11,
  entry: 0.9,
  space: 0.46,
  field: [
    ['summer-night', 0.72, 0.013],
    ['wind', 0.57, 0.021],
  ],
  bars: [
    ['Dm', 74, -1, 76, 77, -1, 76, 74, 72, 69, 74, -1],
    ['Dm', 74, -1, 76, 77, 79, 81, 79, 77, 76, 74, -1],
    ['C', 76, -1, 77, 79, -1, 77, 76, 74, 72, 76, -1],
    ['Am', 72, 71, 69, 76, -1, 74, 72, 71, 67, 69, -1],
    ['F', 81, -1, 79, 77, -1, 79, 81, -1, 84, 79, -1],
    ['C', 79, -1, 76, 72, -1, 76, 79, 77, 76, 74, -1],
    ['G', 71, -1, 74, 79, -1, 74, 71, 72, 74, 76, -1],
    ['D5', 74, -1, -1, -1, -1, 0, 69, 72, 69, 74, -1],
    ['Dm', 69, 0, 69, 74, 0, 72, 69, 67, 65, 69, 0],
    ['G', 67, 0, 67, 71, 0, 69, 67, 65, 64, 62, 0],
    ['Am', 64, 65, 67, 69, -1, 72, 76, 74, 72, 71, 69],
    ['D5', 74, -1, -1, 69, -1, -1, 62, -1, -1, 0, 0],
  ],
  form: ['one', 'two', 'three', 'four', 'five', 'last'],
  arrange({ bar, section, root, low, mid, high, play, line, lead, hit }) {
    const voices = { one: 1, two: 2, three: 3, four: 4, five: 5 }[section] ?? 1
    // The ground: the long beats in the bass, the short ones plucked.
    play('bass', root, 0, 5.4, 0.2)
    play('bass', bar % 4 === 3 ? low - 12 : root, 6, 2.6, 0.15)
    play('bass', low - 12, 9, 1.7, 0.16)
    line('pluck', [root + 12, 0, mid, low, 0, mid, root + 12, low, mid, low, mid], 0.125, 1.7)
    // The flute rests for the answer in the middle of the dance, once others can give it.
    const answer = bar === 8 || bar === 9
    // The last round leaves the hill to the low strings and the night for a while.
    const listens = section === 'last' && bar < 8
    if (!listens && (!answer || voices === 1)) lead('flute', 0.17, 0.96)
    // Every beat of the round is a foot on the turf.
    for (const at of steps) hit('felt', at, at ? 0.05 : 0.085, at === 9 ? 0.92 : 0.7, -0.12)
    if (voices > 1) {
      // The second voice follows the first at the distance of one step, on the same notes.
      line('pizz', [mid, 0, high, mid, 0, high, mid, low + 12, mid, high, 0], 0.105, 0.8, 0, 0.4)
      if (answer) lead('pizz', 0.16, 1.1)
      hit('shaker', 5, 0.03, 1.1, 0.4)
      hit('shaker', 10, 0.034, 1.1, 0.4)
    }
    if (voices > 2) {
      play('clarinet', bar % 2 ? mid : high, 0, 5.8, 0.075, 0.35, true)
      play('clarinet', bar % 2 ? high : mid, 6, 4.6, 0.07, 0.35, true)
      if (answer) lead('clarinet', 0.12, 1)
    }
    if (voices > 3) {
      line('spiccato', [low, 0, low, mid, 0, low, low, 0, mid, low, mid], 0.082, 0.7, 0, -0.45)
      for (const at of steps) hit('hand', at + 2, 0.042, 1.2, 0.18)
    }
    if (voices > 4) {
      // All five together: the tune once more an octave below, under the flute.
      lead('cello', 0.1, 1.05, -12)
      play('harp', root + 24, 0, 4, 0.1, 0.3)
      play('harp', high, 6, 3, 0.08, 0.3)
    }
  },
  // The dance closes on an open fifth and leaps once more, into the morning.
  coda: [
    ['bass', 38, 0, 3.4, 0.3],
    ['pluck', 50, 0.06, 2.4, 0.24],
    ['pluck', 57, 0.36, 2.2, 0.22],
    ['flute', 69, 0.68, 0.34, 0.24],
    ['flute', 74, 1.0, 0.34, 0.26],
    ['flute', 76, 1.32, 0.34, 0.26],
    ['flute', 81, 1.64, 2.6, 0.3],
    ['pluck', 62, 1.64, 2.6, 0.24],
    ['harp', 66, 2.3, 2.8, 0.22],
    ['harp', 74, 2.62, 3.2, 0.24],
    ['harp', 78, 2.94, 3.4, 0.2],
  ],
}
