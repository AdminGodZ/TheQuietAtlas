import type { Song } from '../../world/isles/sound'
import { hz } from '../../world/isles/sound'
import { beat, beats, held, run, stones, type Nights } from './rules'
import { placeAt } from './stride'

// Every sign has a note of the dance, and every hour one that climbs to midnight and falls
// again, so that a player can hear how late it is.
const tones = [62, 65, 67, 69, 72]
const hours = [50, 53, 55, 57, 60, 62, 62, 60, 57, 55, 53, 50]

export function voice(song: Song) {
  const later: [number, () => void][] = []
  const after = (seconds: number, what: () => void) => later.push([seconds, what])
  const sign = (i: number) => song.play('spark', hz(tones[i]!))
  const hour = (h: number) => song.play('tap', hz(hours[Math.max(0, Math.min(beats, h))]!))
  return {
    tick(dt: number) {
      for (let i = later.length - 1; i >= 0; i--) {
        const event = later[i]!
        event[0] -= dt
        if (event[0] > 0) continue
        later.splice(i, 1)
        event[1]()
      }
    },
    hush: () => (later.length = 0),
    after,
    sign,
    hour,
    // When time runs faster, everything is heard sooner, and fewer steps of it.
    move(kind: 'hop' | 'back' | 'dawn' | 'recall', from: Nights, to: Nights, pace = 1) {
      if (kind === 'dawn' || kind === 'recall') {
        song.play('shuttle')
        after((kind === 'dawn' ? 1.8 : 0.9) / pace, () => song.play('foot'))
        return
      }
      const soon = (seconds: number, what: () => void) => after(seconds / pace, what)
      const at = run(to).at(-1)!
      if (kind === 'hop' && placeAt(run(to), beat(to) - 1) !== at)
        for (const t of pace > 2 ? [0.05, 0.6] : [0.05, 0.31, 0.56, 0.8]) soon(t, () => song.play('foot'))
      soon(kind === 'hop' ? 0.62 : 0.3, () => hour(beat(to)))
      const before = held(from, beat(from)),
        now = held(to, beat(to))
      stones.forEach((_, i) => {
        if (now[i] && !before[i]) soon(0.66 + 0.09 * i, () => sign(i))
        if (!now[i] && before[i]) soon(0.7, () => song.play('wood'))
      })
    },
    shut: () => song.play('leaf'),
    lost: () => song.play('cloth'),
    mark: () => song.play('answer', hz(57)),
    owl: () => song.play('voice'),
    water: () => song.play('water'),
    wind: () => song.play('leaf'),
    // The boat knocks against the chalk, and once more as it swings back.
    boat() {
      song.play('water')
      for (const t of [0.12, 1.55]) after(t, () => song.play('wood'))
    },
    stone: () => song.play('tap', hz(38)),
    leap: () => song.play('flap'),
    star: (i: number) => song.play('spark', hz([74, 78, 81, 86, 90][i]!)),
  }
}
export type Voice = ReturnType<typeof voice>
