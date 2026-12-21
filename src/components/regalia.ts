import type { Level } from '../game/types'

// The level medals are drawn by art/badges, and the rank masks by hand.
const medals = import.meta.glob<string>('../assets/badges/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
})
const masks = import.meta.glob<string>('../assets/ranks/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
})
export function medal(level: Pick<Level, 'id'>) {
  return medals['../assets/badges/' + level.id + '.svg']!
}
export function mask(rank: number) {
  return masks['../assets/ranks/rank-' + rank + '.svg']!
}
