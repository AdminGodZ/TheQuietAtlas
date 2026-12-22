import type { Instrument, Players } from './players'
import { harmony, type Score } from './scores'

// Gain and seating for a chamber ensemble. Woodwinds have different useful
// registers. Fold an answering line back into the instrument's natural range.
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
}

function voice(
  players: Players,
  instrument: Instrument,
  n: number,
  t: number,
  duration: number,
  volume: number,
  legato = false,
) {
  const [low, high, gain, pan] = desks[instrument]
  while (n > high) n -= 12
  while (n < low) n += 12
  players.play(instrument, n, t, duration, gain * volume, pan, legato)
}

// Six passes through a theme: statement, answer, instrumental break,
// development, tutti, and a quiet return. Schedule in audio time, never on
// an animation frame. The lead drops out altogether in the two interludes.
export function measure(players: Players, score: Score, index: number, at: number) {
  const n = score.bars.length
  const bar = index % n
  const section = Math.floor(index / n) % 6
  const [solo, answer, figure] = score.voices
  const [bass, low, mid, high] = harmony(score, bar)
  const length = score.seconds
  const rise = 0.88 + 0.12 * Math.sin((Math.PI * (bar + 0.6)) / n)
  const swell = rise * [0.8, 0.94, 0.69, 0.9, 1.06, 0.6][section]!
  const play = (
    name: Instrument,
    pitch: number,
    offset: number,
    life: number,
    amount: number,
    soft = false,
  ) => voice(players, name, pitch, at + length * offset, life * length, amount * swell, soft)
  const broad = section === 1 || section === 4
  if (section !== 5 || bar % 2 === 0) {
    play('cello', bass, 0, 1.09, 0.184, true)
    if (broad || score.space > 0.42) play('bass', bass - 12, 0.018, 1.01, 0.141, true)
  }
  if (section !== 2 && section !== 5) {
    play('violin', mid, 0.034, 1.06, 0.116, true)
    if (broad || bar % 4 === 0) play('cello', low, 0.051, 0.96, 0.102, true)
    if (section === 4 || (section === 3 && bar % 2)) play('violin', high, 0.16, 0.94, 0.094, true)
  }
  const notes = [bass, low, mid, high, bass + 12, low + 12, mid + 12, high + 12]
  const pattern = score.figure
  pattern.forEach((slot, i) => {
    if (slot < 0 || (section === 5 && i % 3) || (section === 1 && i % 2 && bar % 2)) return
    const pos = section === 2 ? 1 - (i + 1) / pattern.length : i / pattern.length
    const delay = 0.003 * Math.sin((index * 7 + i) * 3.819)
    play(
      section === 3 ? 'harp' : figure,
      notes[slot]! + (section === 2 ? 12 : 0),
      Math.max(0, pos + delay),
      0.62,
      (i % 3 === 0 ? 0.126 : 0.091) * (1 + 0.11 * Math.cos(i + bar * 3)),
    )
  })
  if (section !== 2 && section !== 5) {
    const [, ...line] = score.bars[bar]!
    line.forEach((pitch, i) => {
      if (!pitch) return
      const start = (i + 0.034 + 0.016 * Math.cos(bar * 7 + i * 2)) / line.length
      const length = 1.04 / line.length
      const lead = section === 1 || section === 3 ? answer : solo
      const space = lead === 'piano' || lead === 'harp' || lead === 'glock' ? 0.31 : 0.046
      play(
        lead,
        pitch,
        start,
        length + space,
        (i === 0 ? 0.221 : 0.179) * (1 + 0.09 * Math.cos(index + i * 3)),
      )
      if (section === 4 && i === 0) play(answer, pitch - 12, 0.02, 0.64, 0.137, true)
    })
  } else if (bar % 2 === 0 || section === 2) {
    play(answer, section === 2 ? high : low, 0.16, 0.86, 0.174, true)
    if (bar % 2 === 0) play('harp', mid, 0.67, 0.62, 0.131)
  }
  if (score.drum && section !== 5 && section !== 2) {
    const [hit, ...beats] = score.drum
    if (hit !== 'roll' || bar % 4 === 0)
      beats.forEach((b, i) =>
        players.clip(
          hit,
          at + length * b,
          (i ? 0.069 : 0.113) * swell * (hit === 'shaker' ? 0.48 : 1),
          i % 2 ? 0.23 : -0.23,
          i % 2 ? 1.08 : 0.87,
        ),
      )
  }
  if ((section === 3 || section === 0) && bar === n - 1)
    players.clip('roll', at + length * 0.51, 0.089, 0.31, 0.72)
}

export function resolution(players: Players, score: Score, t: number) {
  const [bass, low, mid, top] = harmony(score, 0)
  const [solo, reply] = score.voices
  players.clip('felt', t, 0.244, 0, 0.83)
  players.clip('roll', t + 0.11, 0.203, -0.38, 0.8)
  voice(players, 'bass', bass - 12, t, 4.4, 0.23, true)
  voice(players, 'cello', bass, t, 3.8, 0.29, true)
  voice(players, 'violin', mid, t + 0.23, 3.48, 0.22, true)
  voice(players, reply, top, t + 0.5, 3, 0.23, true)
  for (const [i, n] of [bass, low, mid, top, mid + 12].entries()) {
    const at = t + i * score.seconds * 0.045
    voice(players, 'harp', n, at, 2.8, 0.263)
    if (i >= 2) voice(players, solo, n, at + 0.08, 2.2, 0.21)
  }
}
