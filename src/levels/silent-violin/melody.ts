// The nine notes of the island are the nine steps of a scale. While the violin
// is broken they only sound one at a time. At the end they are a melody.
export const scale = [62, 64, 66, 67, 69, 71, 73, 74, 76]
export const open = [55, 62, 69, 76]
export const hz = (pitch: number) => 440 * 2 ** ((pitch - 69) / 12)

// When things happen in the finale, in seconds.
export const bridge = [0.35, 2.05] as const,
  post = [0.95, 2.75] as const,
  raft = [1.1, 3.35] as const,
  rosin = [4.7, 6.9] as const
export const drawn = [2.95, 3.4, 3.85, 4.3],
  pull = 1.2
// When the camera goes somewhere else.
export const shots = [0, 4.45, 7.2, 12.1]
const fifths = [5.75, 6.3, 6.85]
export const begin = 7.9,
  beat = 0.56
// Every second beat the sand runs into another figure.
export const figures = [4, 5, 3, 6, 7, 8, 2, 1, 0].map((note, i) => ({ note, at: begin + 2 * i * beat }))
export const last = figures.at(-1)!.at
export const duration = last + 2.9

// Pitch, first beat and length.
type Line = [pitch: number, at: number, beats: number][]
export const tune: Line = [
  [69, 0, 1.5],
  [74, 1.5, 0.5],
  [71, 2, 1.5],
  [69, 3.5, 0.5],
  [67, 4, 1],
  [69, 5, 0.5],
  [71, 5.5, 0.5],
  [73, 6, 1.5],
  [71, 7.5, 0.25],
  [73, 7.75, 0.25],
  [74, 8, 1],
  [78, 9, 0.5],
  [74, 9.5, 0.5],
  [76, 10, 1.5],
  [74, 11.5, 0.25],
  [73, 11.75, 0.25],
  [78, 12, 1.5],
  [74, 13.5, 0.5],
  [76, 14, 1],
  [73, 15, 1],
  [74, 16, 5],
]
const chords = [
  [62, 66],
  [59, 62, 67],
  [59, 64, 67],
  [57, 64],
  [59, 62, 66],
  [57, 61, 64],
  [62, 66, 69],
  [55, 57, 64],
  [57, 62, 66, 69],
]
const steps = [
  [62, 69],
  [55, 62],
  [59, 64],
  [57, 64],
  [59, 66],
  [57, 64],
  [62, 66],
  [57, 61],
  [62, 69],
]

type Voice = 'solo' | 'violin' | 'pizz'
export const music: [Voice, number, number, number, number][] = [
  // A low hum when the soundpost touches the belly.
  ['violin', 55, post[1] - 0.05, 2.4, 0.2],
  // Each string is tuned as it comes tight, then the fiddler tries them in pairs.
  ...open.map(
    (p, i) => ['solo', p, drawn[i]! + pull - 0.12, 1.5, 0.27] as [Voice, number, number, number, number],
  ),
  ...fifths.flatMap((at, i) => [
    ['solo', open[i]!, at, 0.72, 0.2] as [Voice, number, number, number, number],
    ['solo', open[i + 1]!, at, 0.72, 0.2] as [Voice, number, number, number, number],
  ]),
  ...tune.map(
    ([p, at, n]) =>
      ['solo', p, begin + at * beat, n * beat * 1.06, 0.33] as [Voice, number, number, number, number],
  ),
  ...chords.flatMap((c, i) =>
    c.map(
      (p) =>
        ['violin', p, begin + 2 * i * beat, i === 8 ? 3 : 2.1 * beat, 0.105] as [
          Voice,
          number,
          number,
          number,
          number,
        ],
    ),
  ),
  ...steps.flatMap((s, i) =>
    s.map(
      (p, k) => ['pizz', p, begin + (2 * i + k) * beat, 0.9, 0.17] as [Voice, number, number, number, number],
    ),
  ),
  ['pizz', 74, last + 0.32, 1.4, 0.15],
  ['pizz', 78, last + 0.5, 1.6, 0.13],
]
// Which of the four strings a pitch is played on.
export const on = (pitch: number) => (pitch < 62 ? 0 : pitch < 69 ? 1 : pitch < 76 ? 2 : 3)
