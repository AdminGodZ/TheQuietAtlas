import type { Score } from '../../audio/scores.ts'

// The long horns of the summit breathe once in a measure of seven slow steps.
// Bells hang above them and count in fives, so the two hardly ever meet.
const bells = [86, 81, 91, 88, 93, 79]
export const score: Score = {
  seconds: 8.4,
  beats: 7,
  entry: 0.9,
  space: 0.72,
  field: [
    ['wind', 0.62, 0.024],
    ['fireplace', 0.81, 0.005, 0.4],
  ],
  bars: [
    ['D5', 62, -1, -1, 57, -1, 0, 0],
    ['D5', 0, 62, -1, 64, -1, 57, -1],
    ['C5', 60, -1, -1, -1, 55, -1, 0],
    ['G6', 59, -1, 62, -1, -1, -1, 0],
    ['A5', 64, -1, -1, 57, -1, -1, 0],
    ['F5', 60, -1, -1, 57, -1, 53, -1],
    ['C5', 55, -1, -1, -1, 57, 60, -1],
    ['G6', 62, -1, -1, -1, -1, -1, 0],
    ['D5', 0, 0, 0, 0, 0, 0, 0],
  ],
  form: ['valley', 'steps', 'lamps', 'answer', 'valley', 'sky'],
  arrange({ bar, section, root, low, mid, play, line, lead, hit }) {
    // The last measure of every verse belongs to the gong alone.
    if (bar === 8) {
      hit('gong', 0, 0.19, 0.47, -0.2)
      play('bass', root, 0, 6, 0.2)
      play('glock', 93, 4.5, 2, 0.1, 0.5)
      return
    }
    const ring = (level: number) => {
      for (let k = 0; k < 7; k++) {
        const n = 7 * bar + k
        if (n % 5 === 0)
          play('glock', bells[(n / 5) % 6]!, k + 0.5 * (n % 2), 2.6, level, 0.62 - 0.21 * (n % 7))
      }
    }
    play('bass', root, 0, 6.8, 0.23, 0.1, true)
    if (section === 'lamps') {
      // Hardly more than small flames in a dark room.
      ring(0.16)
      if (bar % 2) line('glock', [0, 0, 74, 0, 81, 0, 0], 0.1, 1.6, 0, -0.4)
      if (bar % 4 === 0) play('horn', low, 1, 5.4, 0.12, -0.5, true)
      return
    }
    // Two horns, one a little behind the other, as the players take turns to breathe.
    play('horn', root < 35 ? root + 12 : root, 0, 4.6, 0.24, -0.45, true)
    play('horn', low, 2.5, 4.3, 0.17, 0.3, true)
    ring(section === 'sky' ? 0.17 : 0.11)
    if (section === 'steps' || section === 'answer') {
      hit('felt', 0, 0.19, 0.44)
      hit('felt', 3, 0.11, 0.5, 0.15)
      if (bar % 2) hit('felt', 5, 0.13, 0.47, -0.1)
    }
    if (section === 'steps') lead('horn', 0.22, 0.96)
    if (section === 'answer') {
      lead('horn', 0.21, 0.9)
      // The other side of the valley sends it back.
      line('horn', [0, 0, mid - 12, -1, -1, 0, 0], 0.1, 1.1, 0.5, 0.7)
    }
    if (section === 'sky') lead('glock', 0.15, 2, 24)
  },
  // A thousand lamps, then the horns of the summit, then the stars.
  coda: [
    ['bass', 26, 0, 8, 0.26],
    ['horn', 38, 0.1, 5.2, 0.27],
    ['horn', 45, 0.7, 5, 0.23],
    ['glock', 74, 0.5, 2, 0.2],
    ['glock', 79, 1.1, 2, 0.21],
    ['horn', 50, 1.4, 4.8, 0.22],
    ['glock', 81, 1.7, 2, 0.22],
    ['glock', 86, 2.3, 2.2, 0.23],
    ['horn', 57, 2.4, 4.6, 0.22],
    ['glock', 88, 2.9, 2.4, 0.22],
    ['glock', 91, 3.4, 2.4, 0.22],
    ['horn', 62, 3.6, 4.6, 0.26],
    ['glock', 93, 3.9, 3, 0.24],
    ['glock', 81, 5.2, 3, 0.16],
    ['glock', 86, 6.4, 3.4, 0.14],
  ],
}
