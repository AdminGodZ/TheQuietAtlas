import { gates } from './rules.ts'
import site from './layout.json' with { type: 'json' }

// Where the pools and channels lie, and how high their water stands.
// The rock in the model is cut from the same numbers.
const { low, step } = site.sea
export const { trough } = site.reef
export const height = (tide: number) => low + step * tide
// The top of a gate lies halfway between two marks of the tide.
export const brim = (rim: number) => height(rim + 0.5)

export const basins = site.reef.pools.map(([x, z, r], place) => ({
  x: x!,
  z: z!,
  r: r!,
  // At low water a pool keeps what its lowest rim holds back.
  rest: Math.min(...gates.filter((g) => g.sea === place || g.shore === place).map((g) => brim(g.rim))),
}))
export const channels = gates.map(({ sea, shore, rim }) => {
  const a = basins[sea]!,
    b = basins[shore]!
  const length = Math.hypot(b.x - a.x, b.z - a.z)
  const way = [(b.x - a.x) / length, (b.z - a.z) / length] as const
  const middle = (a.r + length - b.r) / 2
  return {
    sea,
    shore,
    way,
    length,
    middle,
    top: brim(rim),
    x: a.x + way[0] * middle,
    z: a.z + way[1] * middle,
  }
})
// The water of a pool reaches into its channels as far as the gates. Seen from
// the middle of the pool nothing hides anything, so one distance per angle will do.
export function reach(place: number, angle: number) {
  let far = basins[place]!.r + 0.05
  for (const { sea, shore, way, length, middle } of channels) {
    if (sea !== place && shore !== place) continue
    const s = sea === place ? 1 : -1
    const along = s * (way[0] * Math.cos(angle) + way[1] * Math.sin(angle))
    if (along <= 0) continue
    const across = Math.abs(way[1] * Math.cos(angle) - way[0] * Math.sin(angle))
    const end = sea === place ? middle : length - middle
    far = Math.max(far, Math.min(end / along, across > 1e-6 ? (trough + 0.04) / across : Infinity))
  }
  return far
}
