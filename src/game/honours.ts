import collection from './honours.json' with { type: 'json' }
import type { Level } from './types'

export const ranks = collection.ranks
type Award = (typeof collection.badges)[keyof typeof collection.badges]

export function award(level: Pick<Level, 'id'>): Award {
  const badge = collection.badges[level.id as keyof typeof collection.badges]
  if (!badge) throw new Error('Unknown badge for ' + level.id)
  return badge
}
export function grade(level: Pick<Level, 'id'>) {
  return ranks[award(level).rank - 1]!
}
export const difficulty = (level: Pick<Level, 'id'>) => grade(level).name
