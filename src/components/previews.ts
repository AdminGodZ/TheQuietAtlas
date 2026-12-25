import { levels } from '../game/atlas'
import { ranks } from '../game/honours'
import { lastLevel } from '../game/progress'
import { mask, medal } from './regalia'

// Photographs of the islands, taken by art/previews/capture.mjs, and small copies.
const files = import.meta.glob<string>('../assets/previews/*.webp', {
  query: '?url',
  import: 'default',
  eager: true,
})
interface Shapes {
  wide: string
  tall: string
}
export interface Preview extends Shapes {
  small: Shapes
}
function shapes(name: string): Shapes | undefined {
  const wide = files[`../assets/previews/${name}-wide.webp`],
    tall = files[`../assets/previews/${name}-tall.webp`]
  return wide && tall ? { wide, tall } : undefined
}
export function preview(id: string): Preview | undefined {
  const full = shapes(id),
    small = shapes(id + '-small')
  return full && small ? { ...full, small } : undefined
}
export const tallBook = '(max-aspect-ratio: 1/1)'
const layout = () => (matchMedia(tallBook).matches ? 'tall' : 'wide')

export const frugal = () =>
  !!(navigator as Navigator & { connection?: { saveData: boolean } }).connection?.saveData

// Keep the previous and next page ready without downloading the whole book.
const fetched = new Set<string>()
export function cachePreview(id: string) {
  if (frugal()) return
  const url = preview(id)?.[layout()]
  if (url) void fetchAhead(url)
}

function fetchAhead(url: string) {
  if (fetched.has(url)) return
  fetched.add(url)
  const image = new Image()
  image.fetchPriority = 'low'
  return new Promise<HTMLImageElement | void>((done) => {
    image.onload = () => done(image)
    image.onerror = () => {
      fetched.delete(url)
      done()
    }
    image.src = url
  })
}

// The pictures behind the menus. Fetch them once the first screen is up and
// nobody is waiting, so that a panel opens complete. The browser only has a
// picture at hand for as long as something refers to it, so hold on to them.
let shelf: unknown[] | undefined
export async function fetchPictures() {
  if (shelf || frugal()) return
  const kept: unknown[] = (shelf = [])
  const fetchAll = async (urls: string[]) => kept.push(...(await Promise.all(urls.map(fetchAhead))))
  await fetchAll([...ranks.map((_, i) => mask(i + 1)), ...levels.map(medal)])
  const small = levels.map(({ id }) => preview(id)!.small)
  // The overview shows the wide ones on every screen.
  await fetchAll(small.map(({ wide }) => wide))
  if (layout() === 'tall') await fetchAll(small.map(({ tall }) => tall))
  cachePreview(lastLevel.value.id)
}

export function fetchPreviews(index: number) {
  for (const step of [-1, 1]) cachePreview(levels[(index + step + levels.length) % levels.length]!.id)
}
