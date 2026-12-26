import type { Score } from '../../audio/scores.ts'

// A walk in four for somebody with short legs, in quavers. Twice it stops in the
// middle of a step, because something has come down outside.
const bars: Score['bars'] = [
  ['F', 53, 0, 57, 60, 62, 0, 60, 0],
  ['Bb', 58, 0, 62, 65, 60, -1, 0, 57],
  ['C9', 55, 0, 60, 62, 64, 0, 60, 0],
  ['F', 57, -1, -1, 0, 0, 0, 0, 0],
  ['Dm', 62, 0, 65, 62, 57, 0, 60, 0],
  ['Gm', 58, 0, 62, 58, 55, 0, 57, 0],
  ['C9', 60, 0, 0, 60, 64, 62, 60, 58],
  ['F', 53, -1, 0, 0, 0, 0, 0, 0],
  ['Bb', 58, 60, 62, 65, 62, -1, 60, 0],
  ['C9', 60, 0, 0, 0, 0, 0, 55, 0],
]
const pauses = [3, 7]
export const score: Score = {
  seconds: 2.46,
  beats: 4,
  entry: 0.8,
  space: 0.31,
  field: [
    ['boat', 0.93, 0.02],
    ['birds', 0.86, 0.009, 0.62],
  ],
  bars,
  form: ['walk', 'small', 'walk', 'giant', 'nest'],
  arrange({ bar, section, root, low, mid, high, play, line, lead, hit }) {
    const [, ...tune] = bars[bar]!
    // The same tune a seventh of the size would be over before one hears it, so
    // the small one runs at twice the pace.
    const small = (level: number) =>
      line(
        'marimba',
        [...tune, ...tune].map((n) => (n > 0 ? n + 12 : n)),
        level,
        0.8,
      )
    // The large one needs two bars for every bar, and the ground shakes with it.
    const large = (level: number) => {
      const [, ...slow] = bars[Math.floor(bar / 2)]!
      line('mutedHorn', bar % 2 ? slow.slice(4) : slow.slice(0, 4), level, 1.02, 0, -0.42)
      if (bar % 2 === 0) {
        hit('felt', 0, 0.3, 0.42, 0.22)
        play('bass', root, 0, 3.4, 0.2)
      }
    }
    if (pauses.includes(bar) && section !== 'giant') {
      lead('mutedHorn', 0.25)
      play('marimba', low, 0, 1.2, 0.2)
      hit('felt', 1.5, 0.24, 0.5, 0.3)
      hit('rock', 2.2, 0.04, 1.2, 0.36)
      // Then somebody goes on tiptoe to have a look.
      if (bar === 7) line('pizz', [0, 0, 0, 0, 0, high + 12, mid + 12, high + 12], 0.13, 0.5)
      else line('pizz', [0, 0, 0, 0, 0, 0, mid + 12, 0], 0.15, 0.5)
      return
    }
    if (section === 'giant') {
      large(0.29)
      line('pizz', [0, mid + 12, 0, high + 12], 0.12, 0.5)
      if (bar % 4 === 2) small(0.11)
      return
    }
    // Left, right. The heel is lower than the toe.
    play('marimba', root + 12, 0, 0.9, 0.23, 0.1)
    play('pizz', mid, 1, 0.5, 0.15)
    play('marimba', low, 2, 0.9, 0.18, 0.1)
    play('pizz', high, 3, 0.5, 0.14, 0.12)
    if (section === 'walk') lead('mutedHorn', 0.3, 0.92)
    else if (section === 'small') small(0.19)
    else {
      large(0.22)
      small(0.13)
      line(
        'pizz',
        tune.map((n) => (n > 0 ? n + 12 : n)),
        0.19,
        0.7,
      )
    }
  },
  // The lamp is lit three times, each time seven times smaller.
  coda: [
    ['mutedHorn', 53, 0, 1.1, 0.3],
    ['mutedHorn', 57, 0.9, 1.1, 0.31],
    ['mutedHorn', 60, 1.8, 1.1, 0.33],
    ['bass', 29, 2.7, 3.2, 0.26],
    ['mutedHorn', 65, 2.7, 3.4, 0.35],
    ['marimba', 53, 2.7, 1.2, 0.27],
    ['marimba', 65, 3.15, 0.8, 0.26],
    ['marimba', 69, 3.55, 0.8, 0.26],
    ['marimba', 72, 3.95, 0.8, 0.27],
    ['marimba', 77, 4.35, 1.6, 0.29],
    ['pizz', 77, 4.6, 0.5, 0.2],
    ['pizz', 81, 4.8, 0.5, 0.2],
    ['pizz', 84, 5.0, 0.9, 0.22],
  ],
}
