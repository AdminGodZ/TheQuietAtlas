import type { Level } from '../game/types'

// The medals are rendered by art/badges, each with a full size and a small copy.
// The rank masks are drawn as SVG.
const medals = import.meta.glob<string>('../assets/badges/*.webp', {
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
  const path = '../assets/badges/' + level.id
  return { full: medals[path + '.webp']!, small: medals[path + '-small.webp']! }
}
export function mask(rank: number) {
  return masks['../assets/ranks/rank-' + rank + '.svg']!
}
