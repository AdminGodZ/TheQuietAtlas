import type { Level } from '../game/types'

// Rendered by art/badges. Each picture has a full size and a small copy.
const medals = import.meta.glob<string>('../assets/badges/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
const masks = import.meta.glob<string>('../assets/ranks/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
export function medal(level: Pick<Level, 'id'>) {
  const path = '../assets/badges/' + level.id
  return { full: medals[path + '.webp']!, small: medals[path + '-small.webp']! }
}
export function mask(rank: number) {
  const path = '../assets/ranks/rank-' + rank
  return { full: masks[path + '.webp']!, small: masks[path + '-small.webp']! }
}
