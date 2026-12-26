import type { Score } from '../../audio/scores.ts'

// A tune in five, three steps and a hop, written in quavers.
const bars: Score['bars'] = [
  ['D9', 69, -1, 74, -1, 78, -1, 76, 74, 76, 0],
  ['G', 71, -1, 74, -1, 79, -1, 78, 76, 74, 0],
  ['Em', 67, -1, 71, -1, 76, -1, 74, 71, 74, 0],
  ['A', 73, -1, 76, 73, 71, -1, 69, -1, 0, 0],
  ['D9', 69, -1, 74, -1, 78, -1, 81, -1, 78, 0],
  ['G', 79, -1, 78, 76, 74, -1, 71, 74, 79, 0],
  ['Bm', 78, -1, 74, -1, 71, 0, 66, 71, 74, 0],
  ['Em', 76, -1, 74, 71, 67, -1, 71, -1, 0, 0],
  ['C', 72, -1, 76, -1, 79, -1, 76, 72, 74, 0],
  ['A', 76, -1, 73, -1, 69, 0, 0, 73, 76, 0],
]
export const score: Score = {
  seconds: 2.45,
  beats: 5,
  entry: 0.7,
  space: 0.27,
  field: [
    ['boat', 1.06, 0.021],
    ['birds', 1.13, 0.008, 0.31],
  ],
  bars,
  form: ['page', 'hop', 'page', 'fold', 'calm'],
  arrange({ bar, section, root, low, mid, high, play, line, lead }) {
    // One foot after the other underneath, never on every beat.
    if (section === 'calm') {
      play('pizz', low, 0, 1, 0.185)
      if (bar % 2) play('pizz', high, 3, 0.9, 0.131, 0.3)
      if (bar % 2 === 0) play('flute', mid + 12, 0.5, 4.2, 0.168, -0.3, true)
      if (bar % 4 === 3) line('xylo', [0, 0, 0, 0, 0, 0, mid + 12, high + 12, 0, 0], 0.159, 0.8)
      return
    }
    play('pizz', root + 24, 0, 0.9, 0.222)
    play('pizz', mid, 1.5, 0.6, 0.133, -0.12)
    play('pizz', low, 3, 0.9, 0.187, -0.5)
    if (bar % 2) play('pizz', high, 4, 0.6, 0.125, 0.16)
    if (section === 'hop') {
      lead('xylo', 0.264, 0.7, 12)
      if (bar % 4 === 3) line('flute', [0, 0, 0, 0, 0, 0, high, mid + 12, high, -1], 0.185, 0.9)
      return
    }
    lead('flute', 0.258, 1.02)
    // The facing page has the same notes the other way round.
    if (section === 'fold') {
      const [, ...tune] = bars[bar]!
      line(
        'xylo',
        tune
          .filter((n) => n !== -1)
          .reverse()
          .map((n) => (n ? n + 12 : 0)),
        0.17,
        0.6,
        0,
        0.44,
      )
    } else if (bar % 2 === 0) line('xylo', [0, 0, 0, mid + 12, 0, 0, 0, 0, high + 12, low + 24], 0.133, 0.6)
  },
  // Up the stairs of the tower, and the lamp.
  coda: [
    ['pizz', 62, 0, 0.7, 0.345],
    ['xylo', 74, 0.18, 0.6, 0.218],
    ['xylo', 78, 0.36, 0.6, 0.23],
    ['pizz', 69, 0.54, 0.7, 0.299],
    ['xylo', 81, 0.72, 0.7, 0.241],
    ['flute', 74, 0.9, 0.5, 0.253],
    ['flute', 78, 1.35, 0.5, 0.265],
    ['flute', 81, 1.8, 2.7, 0.31],
    ['xylo', 86, 1.84, 0.9, 0.265],
    ['pizz', 62, 1.86, 1.1, 0.345],
    ['xylo', 90, 2.9, 0.9, 0.196],
  ],
}
