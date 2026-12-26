import type { Score } from '../../audio/scores.ts'

// The tune is its own mirror image: its second half is the first one read
// backwards, note by note, and the harmonies go the same way home. Each note is
// a pitch and how many of the six beats it lasts.
type Bar = [Score['bars'][number][0], ...[pitch: number, beats: number][]]
const out: Bar[] = [
  ['C9', [76, 2], [74, 1], [71, 3]],
  ['Em9', [67, 1], [71, 2], [78, 3]],
  ['Am9', [76, 3], [72, 1], [71, 2]],
  ['D9', [69, 4], [66, 2]],
  ['G9', [67, 1], [69, 1], [71, 1], [74, 3]],
  ['Bm', [73, 2], [69, 1], [66, 3]],
]
const home = [...out].reverse().map(([chord, ...notes]): Bar => [chord, ...notes.reverse()])
const written = (notes: [number, number][]) =>
  notes.flatMap(([pitch, beats]) => [pitch, ...Array<number>(beats - 1).fill(-1)])

export const score: Score = {
  seconds: 6.4,
  beats: 6,
  entry: 0.5,
  space: 0.62,
  field: [
    ['wind', 0.52, 0.021],
    ['stream', 0.58, 0.012, 0.31],
  ],
  bars: [...out, ...home].map(([chord, ...notes]) => [chord, ...written(notes)]),
  form: ['veil', 'garden', 'mirror', 'veil', 'garden', 'far'],
  arrange({ section, bar, root, low, mid, high, play, lead }) {
    // In the middle of every bar two voices change places. The chord stays the
    // same and sounds from the other side.
    const calm = section === 'far' ? 0.76 : 1
    play('organ', low, 0, 3.3, 0.125 * calm, -0.34, true)
    play('swell', mid, 0, 3.3, 0.15 * calm, 0.34, true)
    play('organ', mid, 3, 3.3, 0.105 * calm, 0.34, true)
    play('swell', low, 3, 3.3, 0.16 * calm, -0.34, true)
    if (section !== 'far') play('organ', root + 12, 0, 6.2, 0.1, 0, true)
    // The harp opens the chord outwards and closes it again.
    if (section === 'veil' || section === 'far') {
      const wave = bar % 2 ? [mid, high, high + 7 - 12, high] : [low, mid, high, mid]
      for (const [i, n] of [...wave, wave[1]!].entries())
        play(
          'harp',
          n + (i === 2 ? 12 : 0),
          0.5 + i * (section === 'far' ? 1.1 : 0.9),
          3,
          0.1,
          0.5 - i * 0.25,
        )
    }
    if (section === 'garden' || section === 'mirror') {
      lead('harp', 0.165, 1.9)
      play('harp', root, 0, 5, 0.13, 0.2)
    }
    // The same bar a second time, played from its end to its beginning.
    if (section === 'mirror') {
      const [, ...notes] = [...out, ...home][bar]!
      let at = 0
      for (const [pitch, beats] of notes.reverse()) {
        play('flute', pitch, at, beats * 0.98, 0.1, -0.42, true)
        at += beats
      }
    }
  },
  coda: [
    ['organ', 48, 0, 5.4, 0.2],
    ['organ', 55, 0, 2.7, 0.16],
    ['swell', 71, 0, 2.7, 0.2],
    ['swell', 55, 2.4, 3.2, 0.22],
    ['organ', 71, 2.4, 3.2, 0.13],
    ['harp', 64, 0.1, 3, 0.26],
    ['harp', 71, 0.42, 3, 0.24],
    ['harp', 74, 0.74, 3, 0.24],
    ['harp', 79, 1.06, 3.4, 0.25],
    ['harp', 74, 1.38, 3, 0.22],
    ['harp', 71, 1.7, 3, 0.2],
    ['harp', 64, 2.02, 3.6, 0.2],
  ],
}
