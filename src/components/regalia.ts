import type { Level } from '../game/types'

// The pictures are rendered by art/badges, each with a full size and a small copy.
// A rank drawn as an SVG needs only one file.
const medals = import.meta.glob<string>('../assets/badges/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
const masks = import.meta.glob<string>('../assets/ranks/*.{svg,webp}', {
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
  const drawn = masks[path + '.svg']
  if (drawn) return { full: drawn, small: drawn }
  return { full: masks[path + '.webp']!, small: masks[path + '-small.webp']! }
}
