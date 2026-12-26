import type { Score } from '../../audio/scores.ts'

// A waltz that has lost its way: three beats, of which one is often missing,
// and harmonies that turn a corner and come out somewhere else.
const bars: Score['bars'] = [
  ['Am', 69, -1, -1, -1, 71, 72],
  ['Am9', 76, -1, -1, -1, 0, 0],
  ['Fm', 75, -1, 72, -1, 68, -1],
  ['Am', 72, -1, -1, 71, 69, 0],
  ['Dm', 74, -1, -1, -1, 77, 76],
  ['Bb', 74, -1, 70, -1, 65, -1],
  ['B7', 66, -1, -1, 69, 71, -1],
  ['E5', 71, 0, 0, 0, 0, 0],
  ['Cism', 73, -1, -1, -1, 76, 75],
  ['Am', 72, -1, 69, -1, 64, -1],
  ['Phrygian', 63, -1, -1, -1, 62, -1],
  ['Gm', 67, -1, 70, -1, 0, 0],
  ['Edim', 67, -1, 0, 70, 68, -1],
  ['Am', 69, 0, 0, 0, 0, 0],
]
export const score: Score = {
  seconds: 2.42,
  beats: 3,
  entry: 0.8,
  space: 0.52,
  field: [
    ['wind', 0.74, 0.02],
    ['boat', 0.83, 0.017, 0.4],
  ],
  bars,
  form: ['square', 'shadow', 'square', 'clock', 'journey'],
  arrange({ bar, section, root, low, mid, high, play, line, lead, hit }) {
    // Twice in every round nobody plays, and a clock without hands goes on.
    if (bar === 7 || bar === 13) {
      for (const beat of [0, 1, 2]) hit('click', beat, 0.052, beat ? 0.92 : 0.78, 0.3)
      if (section === 'shadow') lead('cello', 0.19, 1, -12)
      else if (section === 'clock') lead('piano', 0.15, 1.6, 12)
      else lead('clarinet', 0.21, 2.2)
      return
    }
    if (section === 'square') {
      play('piano', root, 0, 1.6, 0.21)
      play('piano', low, 1, 0.8, 0.104)
      play('piano', mid, 1, 0.8, 0.098)
      // The third beat comes only now and then.
      if (bar % 3 !== 1) play('piano', high, 2, 0.8, 0.1)
      lead('clarinet', 0.236, 1.05)
      if (bar > 7) play('cello', low, 0, 2.9, 0.1, undefined, true)
    } else if (section === 'shadow') {
      lead('cello', 0.25, 1.06, -12)
      if (bar % 2) play('piano', high + 12, 2, 1.4, 0.115)
      else play('piano', root, 0, 2.6, 0.15)
      if (bar % 4 === 2) play('clarinet', mid, 0, 2.8, 0.115, undefined, true)
    } else if (section === 'clock') {
      lead('piano', 0.196, 1.2, 12)
      play('piano', root, 0, 2.7, 0.16)
      if (bar % 2 === 0) play('cello', mid - 12, 1, 1.8, 0.14, undefined, true)
    } else {
      // The same tune twice, one following the other and never catching up.
      line('piano', [root, low, mid, high, mid, low], 0.118, 1.3)
      lead('clarinet', 0.216, 1.04)
      const [, ...before] = bars[(bar + bars.length - 1) % bars.length]!
      line(
        'cello',
        before.map((n) => (n > 0 ? n - 12 : n)),
        0.17,
        1.02,
      )
    }
  },
  // Five doors, one behind the other, and at last the major chord.
  coda: [
    ['cello', 45, 0, 1.5, 0.3],
    ['piano', 57, 0, 0.6, 0.24],
    ['piano', 65, 0.42, 0.6, 0.23],
    ['clarinet', 68, 0.42, 0.9, 0.24],
    ['piano', 61, 0.84, 0.6, 0.24],
    ['clarinet', 70, 1.26, 0.5, 0.25],
    ['piano', 66, 1.26, 0.6, 0.25],
    ['cello', 40, 1.68, 0.9, 0.31],
    ['clarinet', 71, 1.68, 0.8, 0.26],
    ['piano', 68, 1.68, 0.8, 0.26],
    ['cello', 45, 2.55, 3.8, 0.33],
    ['piano', 33, 2.55, 3.8, 0.31],
    ['piano', 64, 2.63, 3.4, 0.24],
    ['piano', 69, 2.71, 3.4, 0.25],
    ['piano', 73, 2.79, 3.4, 0.26],
    ['clarinet', 76, 2.55, 3.2, 0.29],
    ['piano', 88, 3.6, 2.6, 0.17],
  ],
}
