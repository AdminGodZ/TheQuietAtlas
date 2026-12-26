import type { Clip, Instrument, Players } from './players'
import { harmony, type Score } from './scores.ts'

// Playable range, relative gain and seat. These are the only defaults shared
// by the island scores. An instrument has to be written into a part to sound.
const desks: Record<Instrument, [number, number, number, number]> = {
  piano: [27, 93, 1, -0.13],
  harp: [36, 91, 1.07, 0.39],
  pizz: [53, 84, 0.86, -0.37],
  pluck: [34, 67, 0.94, 0.24],
  violin: [55, 86, 0.65, -0.38],
  cello: [34, 66, 0.81, 0.31],
  bass: [26, 46, 0.82, 0.06],
  flute: [60, 85, 0.66, -0.21],
  clarinet: [50, 78, 0.69, 0.11],
  oboe: [56, 78, 0.58, 0.18],
  horn: [35, 65, 0.73, -0.28],
  marimba: [42, 82, 0.86, 0.21],
  glock: [70, 98, 0.39, 0.41],
  bassoon: [40, 65, 0.72, 0.23],
  solo: [55, 82, 0.61, -0.22],
  spiccato: [46, 78, 0.79, -0.19],
  tremolo: [38, 67, 0.68, 0.32],
  mutedHorn: [44, 66, 0.64, -0.25],
  xylo: [60, 93, 0.45, 0.19],
  organ: [35, 75, 0.66, 0.04],
  swell: [41, 82, 0.86, -0.31],
}

function voice(
  players: Players,
  instrument: Instrument,
  pitch: number,
  at: number,
  duration: number,
  level: number,
  pan?: number,
  soft = false,
) {
  const [low, high, gain, seat] = desks[instrument]
  while (pitch > high) pitch -= 12
  while (pitch < low) pitch += 12
  // Ease down the upper register from F♯4 to C6, then hold at about -6 dB.
  const treble = Math.max(0, Math.min(1, (pitch - 66) / 18))
  players.play(instrument, pitch, at, duration, gain * level * 2 ** -treble, pan ?? seat, soft)
}

// The conductor handles timing and articulation. Each score supplies its own
// meter, orchestration, harmony, counterpoint, rests and order of sections.
function part(players: Players, score: Score, index: number, at: number, mood: readonly number[]) {
  const bar = index % score.bars.length
  const pass = Math.floor(index / score.bars.length) % score.form.length
  const section = score.form[pass]!
  const beat = score.seconds / score.beats
  const [root, low, mid, high] = harmony(score, bar)
  const [, ...melody] = score.bars[bar]!
  const play = (
    name: Instrument,
    pitch: number,
    start: number,
    beats: number,
    level: number,
    pan?: number,
    soft = false,
  ) => voice(players, name, pitch, at + start * beat, beats * beat, level, pan, soft)

  // Equal subdivisions, with 0 for a rest and -1 for a tie. Separate
  // controls for note length and offset allow staccato, echoes and canons.
  function line(
    name: Instrument,
    notes: number[],
    level: number,
    gate = 1,
    offset = 0,
    pan?: number,
  ) {
    const step = (score.beats - offset) / notes.length
    notes.forEach((pitch, i) => {
      if (pitch <= 0) return
      let count = 1
      while (notes[i + count] === -1) count++
      const touch = 1 + 0.07 * Math.sin((bar + 1) * 3.8 + i * 1.9 + pass * 0.91)
      play(name, pitch, offset + i * step, step * (count - 1 + gate), level * touch, pan)
    })
  }
  function lead(name: Instrument, level: number, gate = 1.04, transpose = 0) {
    line(
      name,
      melody.map((n) => (n > 0 ? n + transpose : n)),
      level,
      gate,
    )
  }
  function hit(name: Clip, start: number, level: number, rate = 1, pan = 0) {
    players.clip(name, at + start * beat, level, pan, rate)
  }
  return { bar, section, root, low, mid, high, mood, play, line, lead, hit }
}

export type Part = ReturnType<typeof part>

// The mood is a list of numbers that an island may set while it is played. Its
// own score alone knows what they mean, and has to do without them as well.
export function measure(
  players: Players,
  score: Score,
  index: number,
  at: number,
  mood: readonly number[] = [],
) {
  score.arrange(part(players, score, index, at, mood))
}

// A solution is heard over a ducked score. Its closing voicing and timing
// belong to the island, independent of where the player finished in the bar.
export function resolution(players: Players, score: Score, t: number) {
  for (const [name, note, delay, duration, level] of score.coda)
    voice(players, name, note, t + delay, duration, level)
}

// The bells and calls of the puzzles and menus. They can sound in any place.
export const callers: Instrument[] = ['harp', 'glock', 'horn']

// Read a score through in silence, to find out who has to play in it.
export function ensemble(score: Score) {
  const cast = new Set<Instrument>()
  const reader = { play: (name: Instrument) => cast.add(name), clip() {} } as unknown as Players
  const length = score.bars.length * score.form.length
  for (let i = 0; i < length; i++) measure(reader, score, i, 0)
  resolution(reader, score, 0)
  return [...cast]
}
