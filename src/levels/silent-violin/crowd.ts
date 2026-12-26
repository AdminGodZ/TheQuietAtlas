import { sequence } from '../../world/random.ts'

// Finds a place for every grain in every figure. Most lie on the ridges, some
// at their foot, and a few have strayed. A grain should keep close to where it
// lay before, so that a new note moves the sand and does not redraw it. That is
// why each crowd is halved again and again along the same lines, and whoever
// ends up in the same corner carries the same number.
export function strew(
  count: number,
  size: { wide: number; long: number },
  // Height of the sand, how far the wood swings there, and whether it is wood at all.
  heaped: (i: number) => number,
  swinging: (i: number) => number,
  open: (i: number) => boolean,
  seed: number,
) {
  const { wide, long } = size,
    cells = wide * long
  const r = sequence(seed)
  const height = new Float32Array(cells),
    foot = new Float32Array(cells),
    spare = new Float32Array(cells)
  for (let i = 0; i < cells; i++) foot[i] = height[i] = heaped(i)
  for (let n = 0; n < 3; n++) {
    blur(foot, spare, wide, long, 1)
    blur(spare, foot, long, wide, 1)
  }
  let ridges = 0,
    sides = 0,
    strays = 0
  const chance = new Float64Array(cells)
  for (let i = 0; i < cells; i++) {
    height[i] = height[i]! ** 0.75
    foot[i] = open(i) ? foot[i]! ** 0.8 : 0
    spare[i] = open(i) ? 0.25 + Math.abs(swinging(i)) : 0
    ridges += height[i]!
    sides += foot[i]!
    strays += spare[i]!
  }
  let all = 0
  for (let i = 0; i < cells; i++) {
    all +=
      (0.82 * height[i]!) / (ridges || 1) +
      (0.15 * foot[i]!) / (sides || 1) +
      (0.03 * spare[i]!) / (strays || 1)
    chance[i] = all
  }
  const at = [new Float32Array(count), new Float32Array(count)] as const
  for (let i = 0, cell = 0; i < count; i++) {
    const want = ((i + r()) / count) * all
    while (cell < cells - 1 && chance[cell]! < want) cell++
    at[0][i] = Math.min(1, Math.max(0, ((cell % wide) + r() - 0.5) / (wide - 1)))
    at[1][i] = Math.min(1, Math.max(0, (Math.floor(cell / wide) + r() - 0.5) / (long - 1)))
  }
  const order = Uint32Array.from({ length: count }, (_, i) => i)
  const open_: [number, number, number][] = [[0, count, 1]]
  while (open_.length) {
    const [from, to, axis] = open_.pop()!
    if (to - from < 2) continue
    const middle = (from + to) >> 1
    part(order, at[axis]!, from, to - 1, middle)
    open_.push([from, middle, 1 - axis], [middle, to, 1 - axis])
  }
  const out = new Uint16Array(count * 2)
  for (let i = 0; i < count; i++) {
    out[2 * i] = at[0][order[i]!]! * 65535
    out[2 * i + 1] = at[1][order[i]!]! * 65535
  }
  return out
}

// Averages along the rows and writes the result with rows and columns swapped.
function blur(from: Float32Array, to: Float32Array, wide: number, long: number, reach: number) {
  const k = 1 / (2 * reach + 1)
  for (let j = 0; j < long; j++)
    for (let i = 0; i < wide; i++) {
      let sum = 0
      for (let d = -reach; d <= reach; d++) sum += from[j * wide + Math.min(wide - 1, Math.max(0, i + d))]!
      to[i * long + j] = sum * k
    }
}

// Sorts just enough that everything before the middle is smaller than it, and
// everything after it is larger.
function part(order: Uint32Array, by: Float32Array, low: number, high: number, middle: number) {
  while (high > low) {
    const pivot = by[order[(low + high) >> 1]!]!
    let i = low,
      j = high
    while (i <= j) {
      while (by[order[i]!]! < pivot) i++
      while (by[order[j]!]! > pivot) j--
      if (i <= j) {
        const o = order[i]!
        order[i++] = order[j]!
        order[j--] = o
      }
    }
    if (middle <= j) high = j
    else if (middle >= i) low = i
    else return
  }
}
