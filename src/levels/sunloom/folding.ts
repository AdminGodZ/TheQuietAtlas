import { Vector3 } from 'three'
import { clamp } from '../../world/motion.ts'
import { cells, crease, over, type Region } from './rules.ts'
import site from './layout.json' with { type: 'json' }

const { sin, cos, PI } = Math
const { cell, layer, table, edge } = site.silk
export const home = new Vector3(site.silk.at[0], table, site.silk.at[1])

// The silk is one sheet. Each line between two squares holds a few extra rows
// of points without any width. They lie on top of each other until the silk is
// folded there, and then turn into the round edge of the fold.
const turns = 5
type Line = { u: number; s: number }
export const lines: Line[] = []
for (let i = 0; i < cells; i++) {
  if (i) for (let k = 0; k < turns; k++) lines.push({ u: i, s: k / (turns - 1) })
  // An outer hem belongs to the square beside it.
  else lines.push({ u: 0, s: 1 })
  for (const f of [0.05, 0.22, 0.41, 0.59, 0.78, 0.95]) lines.push({ u: i + f, s: 0.5 })
}
lines.push({ u: cells, s: 0 })
export const wide = lines.length

export function weave() {
  const uv: number[] = [],
    index: number[] = []
  lines.forEach((z, j) =>
    lines.forEach((x, i) => {
      uv.push(x.u / cells, z.u / cells)
      if (!i || !j) return
      const k = j * wide + i
      // Nothing to draw where two rows coincide in the pattern of the silk.
      index.push(k - wide - 1, k - 1, k, k, k - wide, k - wide - 1)
    }),
  )
  return { uv, index }
}

// Where a point of the silk lies, measured from the back left corner of the
// open square. Each crease after the first bends everything that is below it.
export function bend(
  { u, s }: Line,
  { u: w, s: q }: Line,
  folds: readonly number[],
  angles: readonly number[],
  out: Vector3,
) {
  const p = [u * cell, w * cell],
    share = [s, q],
    way = [1, 1]
  const r: Region = [0, 0, cells, cells]
  let y = 0,
    top = 0
  for (let k = 0; k < folds.length; k++) {
    const f = folds[k]!,
      angle = angles[k]!
    const { axis, line } = crease(f)
    const first = over(r, f)
    const side = first ? -1 : 1
    const pivot = top + layer / 2
    const at = line * cell
    let d = (p[axis]! - at) * side,
      a = 0
    if (Math.abs(d) < 1e-7) {
      // This point is part of the crease itself, or of a hem lying on it.
      a = way[axis]! > 0 === first ? 1 - share[axis]! : share[axis]!
      d = 0
    } else if (d > 0) a = 1
    if (a > 0) {
      const t = a * angle,
        reach = pivot - y
      p[axis] = at + side * (reach * sin(t) + d * cos(t))
      y = pivot - reach * cos(t) + d * sin(t)
      if (a === 1) way[axis] = -way[axis]!
    }
    top = 2 * pivot
    r[first ? axis : axis + 2] = line
  }
  return out.set(p[0]!, y, p[1]!)
}

// Silk that reaches past the sewing bed hangs down over its rounded edge.
const lip = edge.round
function drop(over: number, height: number) {
  const bow = (lip * PI) / 2
  const t = clamp(over / lip, 0, PI / 2)
  const rest = Math.max(0, over - bow)
  return { out: (lip + height) * sin(t), down: lip + height - (lip + height) * cos(t) + rest }
}
export function drape(p: Vector3) {
  const h = p.y - table
  const corner = p.x < edge.left
  if (corner) {
    const { out, down } = drop(edge.left - p.x, h)
    // There are rocks below. A long end turns up again before it gets there.
    const spare = Math.max(0, down - 1.5)
    p.x = edge.left - out - 0.06 * clamp(spare * 9, 0, 1)
    p.y -= down - 2 * spare
  }
  if (p.z > edge.front) {
    const { out, down } = drop(p.z - edge.front, h)
    p.z = edge.front + out * 2.1
    p.y -= down
  } else if (p.z < edge.back) {
    const { out, down } = drop(edge.back - p.z, h)
    p.z = edge.back - out
    p.y -= down
  }
  if (corner && p.y < 2.35) p.y = 2.35 + 0.4 * (2.35 - p.y)
  return p
}
// How far the folded silk has to slide to bring a square under the needle.
export function slide(at: number, out: Vector3) {
  if (at < 0) return out.set(0, 0, 0)
  const [x, z] = site.silk.needle as [number, number]
  return out.set(
    x - home.x - ((at % cells) + 0.5) * cell,
    0,
    z - home.z - (Math.floor(at / cells) + 0.5) * cell,
  )
}
