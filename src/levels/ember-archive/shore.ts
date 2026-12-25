import layout from './layout.json' with { type: 'json' }
export const s = layout.steps
const row = Math.sqrt(0.75)
// Basalt columns in staggered rows, from the sluices down to the sea.
export const cells = s.rows.flatMap((n, j) =>
  Array.from({ length: n }, (_, i) => ({ x: i - (n - 1) / 2, row: j })),
)
export const highest = Math.max(...s.heights)
// Listed in the order that decides between equally high neighbours. The whole
// shore leans towards the sea and a little to the right, so the first of them
// really is the lower one.
export const around = cells.map((a) =>
  cells
    .flatMap((b, i) => (a !== b && Math.hypot(b.x - a.x, (b.row - a.row) * row) < 1.1 ? [i] : []))
    .sort((i, j) => cells[j]!.row - cells[i]!.row || cells[j]!.x - cells[i]!.x),
)
export function top(i: number, height: number): [number, number, number] {
  const c = cells[i]!
  return [
    s.at[0]! + c.x * s.pitch,
    s.at[1]! + height * s.step - c.x * s.lean[0]! - c.row * s.lean[1]!,
    s.at[2]! + c.row * s.pitch * row,
  ]
}
// Lava runs to the lowest column beside it and needs a full step to do so.
// It comes to rest where nothing beside it is lower.
export function course(heights: readonly number[], sluice: number) {
  const path = [s.sluices[sluice]!]
  for (;;) {
    const here = path.at(-1)!
    let next = here
    for (const i of around[here]!) if (heights[i]! < heights[next]!) next = i
    if (next === here) return path
    path.push(next)
  }
}
export type Pour = { path: number[]; bowl: number }
export type Land = { heights: number[]; lit: boolean[]; pours: Pour[] }
export const untouched = (): Land => ({
  heights: s.heights.slice(),
  lit: s.bowls.map(() => false),
  pours: [],
})
// Every column the lava ran over keeps a crust one step thick. The column under
// the sluice stays clear, because the stream strikes it too hard to settle.
export function pour(land: Land, sluice: number): Land | undefined {
  const path = course(land.heights, sluice)
  if (path.length < 2) return
  const heights = land.heights.slice()
  for (const i of path.slice(1)) heights[i]!++
  const bowl = s.bowls.indexOf(path.at(-1)!)
  return {
    heights,
    lit: land.lit.map((on, i) => on || i === bowl),
    pours: [...land.pours, { path, bowl }],
  }
}
