import type { Score } from '../../audio/scores.ts'
import { music, scale } from './melody.ts'

// The note the belly has been tuned to. The island keeps it up to date, and the
// long tones follow it.
export const sounding = { pitch: scale[0]! }

// A violin that is not itself. Over two open strings hangs a single long tone,
// always the one the player has found, and now and then somebody plucks a few
// notes of a tune that has lost its middle.
export const score: Score = {
  seconds: 7.2,
  beats: 6,
  entry: 0.9,
  space: 0.44,
  field: [['wind', 0.62, 0.02]],
  bars: [
    ['D5', 69, -1, -1, 74, 0, 0],
    ['A5', 0, 0, 71, -1, 0, 0],
    ['D5', 0, 67, 0, 69, 0, 0],
    ['Ds', 73, -1, 0, 0, 0, 0],
    ['Bm', 0, 0, 0, 74, 78, 0],
    ['A5', 76, -1, 0, 0, 74, 0],
    ['D9', 0, 66, 0, 0, 0, 0],
    ['As', 0, 0, 64, 0, 62, -1],
    ['D5', 0, 0, 0, 0, 0, 0],
  ],
  form: ['calm', 'memory', 'calm', 'wind', 'memory'],
  arrange({ bar, section, mid, high, lead, play }) {
    // The drone breathes, and is never there for a whole bar.
    if (section !== 'memory' || bar % 2 === 0) play('violin', 62, 0.4, 4.4, 0.145, -0.5, true)
    if (section !== 'wind') play('violin', 69, 1.5, 3.9, 0.115, 0.42, true)
    if (bar % 2 === 1 || section === 'wind') play('solo', sounding.pitch, 0.8, 3.6, 0.23, -0.12, true)
    if (section === 'memory') lead('pizz', 0.29, 1.6)
    else if (bar % 3 === 0) play('pizz', bar % 2 ? high : mid, 4.5, 1.3, 0.21, 0.3)
  },
  coda: music,
}
