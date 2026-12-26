import { levels } from '../game/atlas'
import { award, ranks } from '../game/honours'
import { lastLevel } from '../game/progress'
import { mask, medal } from './regalia'
import { spreads, sprigs } from './spreads'

// Photographs of the islands, taken by art/previews/capture.mjs, and small copies.
const files = import.meta.glob<string>('../assets/previews/*.webp', {
  query: '?url',
  import: 'default',
  eager: true,
})
export interface Preview {
  full: string
  small: string
}
export function preview(id: string): Preview | undefined {
  const full = files[`../assets/previews/${id}.webp`],
    small = files[`../assets/previews/${id}-small.webp`]
  return full && small ? { full, small } : undefined
}

export const frugal = () =>
  !!(navigator as Navigator & { connection?: { saveData: boolean } }).connection?.saveData

// Keep the islands before and after ready without downloading all of them.
const fetched = new Set<string>()
export function cachePreview(id: string) {
  const url = preview(id)?.full
  if (url && !frugal()) void fetchAhead(url)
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
const kept: unknown[] = []
const fetchAll = async (urls: string[]) => kept.push(...(await Promise.all(urls.map(fetchAhead))))
let shelf: Promise<unknown> | undefined
export function fetchPictures() {
  if (!frugal()) shelf ??= fillShelf()
  return shelf
}
async function fillShelf() {
  await fetchAll([...ranks.map((_, i) => mask(i + 1)), ...levels.map(medal), sprigs.bud, sprigs.flower])
  await fetchAll(levels.map(({ id }) => preview(id)!.small))
  cachePreview(lastLevel.value.id)
  await cacheSpread(award(lastLevel.value).rank)
}

// The drawings of the two pages of a difficulty.
export async function cacheSpread(rank: number) {
  const spread = spreads[rank - 1]
  if (spread && !frugal()) await fetchAll([spread.left, spread.right, ...spread.places.map(({ art }) => art)])
}
// The bookmarks lead anywhere, so have every page at hand, the nearest ones first.
export async function cacheSpreads(rank: number) {
  await fetchPictures()
  const others = spreads.map((_, i) => i + 1).sort((a, b) => Math.abs(a - rank) - Math.abs(b - rank))
  for (const other of others) await cacheSpread(other)
}

export function fetchPreviews(index: number) {
  for (const step of [-1, 1]) cachePreview(levels[(index + step + levels.length) % levels.length]!.id)
}
