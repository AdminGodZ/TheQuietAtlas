import type { Score } from '../../audio/scores.ts'

// Still to be written.
export const score: Score = {
  seconds: 4,
  beats: 4,
  entry: 0.4,
  space: 0.4,
  field: [['wind', 0.6, 0.02]],
  bars: Array.from({ length: 8 }, () => ['C', 60]),
  form: ['only'],
  arrange({ lead }) {
    lead('harp', 0.1)
  },
  coda: [['harp', 60, 0, 2, 0.2]],
}
