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

// Fetch the photographs one after another, nearest first, while the atlas is
// open. Together they are smaller than a single island.
const fetched = new Set<string>()
let turn = 0
export async function fetchPreviews(near: number) {
  const mine = ++turn
  const layout = matchMedia(tallBook).matches ? 'tall' : 'wide'
  const order = levels
    .map((level, i) => ({ url: preview(level.id)?.[layout], distance: Math.abs(i - near) }))
    .sort((a, b) => a.distance - b.distance)
  for (const { url } of order) {
    if (!url || fetched.has(url)) continue
    const image = new Image()
    image.src = url
    await image.decode().then(
      () => fetched.add(url),
      () => {},
    )
    if (mine !== turn) return
  }
}
export function stopFetching() {
  turn++
}
