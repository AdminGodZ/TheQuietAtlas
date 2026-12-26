import type { Song } from '../../world/isles/sound'
import { cues } from './finale'
import { crossing, push, type Move } from './play'
import { acts } from './rules'

// What one hears of every move. A move taken back only breathes once.
export function sounds(audio: Song) {
  let last = 0
  const seal = (m: Move) => acts[m.from.act]!.seals.indexOf(m.over ?? -1)
  // The same note as the seal's place in the court, so two lanterns make a chord.
  const notes = [392, 493.88, 587.33, 739.99, 880]
  const home = (m: Move) => {
    const i = seal(m)
    if (i >= 0) audio.play('lantern', notes[i % notes.length])
  }
  return {
    starts(m: Move, still: boolean) {
      if (m.back) return audio.play(m.kind === 'turn' ? 'turn' : 'page', m.kind === 'turn' ? -1 : 0)
      if (m.kind === 'turn') return audio.play('turn', m.lead ?? 0)
      if (!still) return
      if (m.kind === 'walk') audio.play('foot')
      else if (m.kind === 'bump') audio.play('strike')
      else audio.play('gear')
      home(m)
      if (m.kind === 'cross') audio.play('answer')
    },
    passes(m: Move, from: number, to: number) {
      if (m.back) return
      const at = (k: number) => from < k && to >= k
      if (m.kind === 'walk') {
        const steps = m.path!.length - 1
        for (let i = 0; i < steps * 2; i++) if (at((i + 0.7) / (steps * 2))) audio.play('foot', i % 2)
      } else if (m.kind === 'bump') {
        if (at(0.17)) audio.play('strike')
        if (at(0.86)) audio.play('voice', 640)
      } else if (m.kind !== 'turn') {
        const share = m.kind === 'cross' ? crossing.push / crossing.whole : 1
        if (at(push.meets * share)) audio.play('gear')
        if (at(0.95 * share)) home(m)
        if (m.kind !== 'cross') return
        const t = (s: number) => at(s / crossing.whole)
        if (t(crossing.push + 0.15)) audio.play('answer')
        if (t(crossing.bloom)) audio.play('leaf')
        if (t(crossing.sink)) audio.play('globe')
        if (t(crossing.roll)) audio.play('leaf')
      }
    },
    ending(at: (t: number) => boolean) {
      if (at(cues.open)) audio.play('leaf')
      if (at(cues.turn)) audio.play('turn', 0)
      if (at((cues.turn + cues.turned) / 2)) audio.play('turn', 0)
      if (at(cues.clear)) audio.play('leaf')
      for (let i = 0; i < 5; i++) if (at(cues.stones + 0.24 * i + 0.2)) audio.play('lantern', notes[i])
      if (at(cues.door)) audio.play('globe')
      for (let i = 0; i < 18; i++) if (at(cues.leave + 0.1 + i * 0.22)) audio.play('foot', i % 2)
      if (at(cues.through)) audio.play('spark', 1174.7)
    },
    // Under a hand the turn rings like the rim of a glass, once every few degrees.
    glass(angle: number) {
      const step = Math.round(angle / 0.12)
      if (step === last) return
      last = step
      audio.play('glass', angle / (Math.PI / 2))
    },
  }
}
