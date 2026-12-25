import { levels } from '../game/atlas'

// Photographs of the islands, taken by art/previews/capture.mjs.
const files = import.meta.glob<string>('../assets/previews/*.webp', {
  query: '?url',
  import: 'default',
  eager: true,
})
export interface Preview {
  wide: string
  tall: string
}
export function preview(id: string): Preview | undefined {
  const wide = files[`../assets/previews/${id}-wide.webp`],
    tall = files[`../assets/previews/${id}-tall.webp`]
  return wide && tall ? { wide, tall } : undefined
}
export const tallBook = '(max-aspect-ratio: 1/1)'

export const frugal = () =>
  !!(navigator as Navigator & { connection?: { saveData: boolean } }).connection?.saveData

// Keep the previous and next page ready without downloading the whole book.
const fetched = new Set<string>()
export function cachePreview(id: string) {
  if (frugal()) return
  const url = preview(id)?.[matchMedia(tallBook).matches ? 'tall' : 'wide']
  if (!url || fetched.has(url)) return
  fetched.add(url)
  const image = new Image()
  image.fetchPriority = 'low'
  image.onerror = () => fetched.delete(url)
  image.src = url
}

export function fetchPreviews(index: number) {
  for (const step of [-1, 1]) cachePreview(levels[(index + step + levels.length) % levels.length]!.id)
}
