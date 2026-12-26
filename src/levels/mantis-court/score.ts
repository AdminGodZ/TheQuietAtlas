import type { Score } from '../../audio/scores.ts'

// A minuet for two who mean each other no good and are perfectly polite about it. Every
// fourth bar is a bow. One note in the seventh bar is wrong, and nobody mentions it.
const bars: Score['bars'] = [
  ['Gm', 74, -1, 70, 72, 74, 75],
  ['D7', 74, -1, 72, -1, 69, 0],
  ['Gm', 70, -1, 67, 69, 70, 72],
  ['D7', 69, -1, -1, 62, 0, 0],
  ['Eb', 75, -1, 70, 72, 74, 75],
  ['Cm', 75, -1, 72, -1, 67, 0],
  ['D7', 72, 70, 73, 69, 66, -1],
  ['Gm', 67, -1, -1, 62, 0, 0],
  ['Bb', 74, -1, 77, -1, 74, -1],
  ['F', 72, -1, 69, 72, 77, 0],
  ['Eb', 79, 77, 75, 74, 72, 70],
  ['F9', 72, -1, -1, 65, 0, 0],
  ['Ab', 72, -1, 75, -1, 68, -1],
  ['Gm', 70, -1, 74, -1, 67, 0],
  // Here it comes back, and this time it leads home.
  ['D7', 66, 69, 72, 73, 74, 0],
  ['Gm', 67, -1, -1, 55, 0, 0],
]
export const score: Score = {
  seconds: 1.92,
  beats: 3,
  entry: 0.62,
  space: 0.45,
  field: [
    ['summer-night', 0.93, 0.017],
    ['stream', 0.67, 0.008, 0.4],
  ],
  bars,
  form: ['court', 'reply', 'blades', 'aside', 'court', 'blades'],
  arrange({ bar, section, root, low, mid, high, play, line, lead, hit }) {
    const [, ...tune] = bars[bar]!
    if (bar % 4 === 3) {
      // The bow: down on one knee, a breath, and the heels together.
      play('bassoon', tune[0]! - 12, 0, 1.7, 0.214)
      play('pizz', tune[0]!, 0, 0.9, 0.226)
      play('pizz', tune[3]!, 1.5, 0.8, 0.146)
      play('pluck', root + 12, 1.5, 1.2, 0.187)
      if (section === 'blades') play('spiccato', high, 2.5, 0.25, 0.112)
      else hit('felt', 2, 0.034, 1.42, 0.2)
      return
    }
    if (section === 'court') {
      lead('pizz', 0.253, 0.92)
      play('bassoon', root + 12, 0, 0.86, 0.182)
      play('spiccato', mid, 1, 0.36, 0.109, -0.34)
      play('spiccato', high, 2, 0.36, 0.093, -0.08)
      return
    }
    if (section === 'reply') {
      // The mantis has a lower voice.
      lead('bassoon', 0.238, 0.94, -12)
      play('pizz', high, 1, 0.5, 0.133)
      play('pizz', mid + 12, 2, 0.5, 0.119)
      if (bar % 2 === 0) play('pluck', root + 12, 0, 2.4, 0.202)
      return
    }
    if (section === 'blades') {
      // Thrust and parry, bar by bar.
      if (bar % 2) {
        lead('bassoon', 0.224, 0.7, -12)
        line('spiccato', [0, high, 0, mid, 0, high], 0.122, 0.5)
      } else {
        lead('spiccato', 0.252, 0.62)
        line('bassoon', [0, low, 0], 0.147, 0.4)
      }
      play('pizz', root + 24, 0, 0.7, 0.218, 0.06)
      return
    }
    // A word aside: nearly nothing, and the frogs.
    line('pluck', [root + 12, low, mid, 0, high, 0], 0.187, 1.6)
    if (bar % 4 === 2) lead('pizz', 0.184, 0.9)
    else if (bar % 4 === 0) play('bassoon', mid, 0.5, 2.1, 0.121, 0.32, true)
  },
  // The wrong note once more, very proud of itself, and then the last bow in major.
  coda: [
    ['pizz', 62, 0, 0.5, 0.29],
    ['pizz', 67, 0.2, 0.5, 0.3],
    ['pizz', 70, 0.4, 0.5, 0.31],
    ['spiccato', 73, 0.66, 0.4, 0.292],
    ['spiccato', 74, 1.02, 0.4, 0.312],
    ['bassoon', 50, 1.02, 0.9, 0.262],
    ['pluck', 43, 1.96, 2.6, 0.325],
    ['bassoon', 55, 1.96, 2.7, 0.272],
    ['pluck', 59, 2.04, 2.4, 0.244],
    ['pizz', 71, 2.12, 1.6, 0.28],
    ['pizz', 74, 2.2, 1.6, 0.262],
    ['pizz', 79, 2.28, 1.8, 0.25],
  ],
}
