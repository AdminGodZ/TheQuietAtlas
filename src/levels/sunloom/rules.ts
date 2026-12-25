import { objects, records, type Control } from '../../world/isles/state.ts'

// A square of silk is folded, laid under the needle and sewn through every
// layer at once. A crease is a line of the square, 1 to 5 across or along.
export const cells = 6
export const creases = 3
export const threads = ['Golden', 'Ivory', 'Mint'] as const
// The old sail in the harbour shows what the new one has to look like.
export const sail = ['##..##', '##..##', '#....#', '#....#', '######', '######']

// 0 to 4 are lines across the silk, 5 to 9 lines along it. The smaller side
// folds over. A fold in the middle can go either way: 10 more means backwards.
export type Seam = { folds: number[]; at: number }
export type Silk = Seam & { seams: (Seam | null)[] }
export type Region = [number, number, number, number]

export const crease = (fold: number) => ({
  axis: Math.floor((fold % 10) / 5) as 0 | 1,
  line: (fold % 5) + 1,
  back: fold >= 10,
})
// What is left of the square, as [left, back, right, front].
export function region(folds: readonly number[]): Region {
  const r: Region = [0, 0, cells, cells]
  for (const f of folds) {
    const { axis, line } = crease(f)
    if (over(r, f)) r[axis] = line
    else r[axis + 2] = line
  }
  return r
}
// Whether the side before the line is the one that folds.
export function over(r: Region, fold: number) {
  const { axis, line, back } = crease(fold)
  const before = line - r[axis]!,
    after = r[axis + 2]! - line
  return before === after ? !back : before < after
}
export function foldable(folds: readonly number[], fold: number) {
  if (folds.length >= creases || !Number.isInteger(fold) || fold < 0 || fold > 19) return false
  const r = region(folds)
  const { axis, line, back } = crease(fold)
  if (line <= r[axis]! || line >= r[axis + 2]!) return false
  return !back || line - r[axis]! === r[axis + 2]! - line
}
// Every layer that lies on one square of the folded silk.
export function layers({ folds, at }: Seam) {
  const found: number[] = []
  for (let i = 0; i < cells * cells; i++) {
    const p = [i % cells, Math.floor(i / cells)]
    const r: Region = [0, 0, cells, cells]
    for (const f of folds) {
      const { axis, line } = crease(f)
      const first = over(r, f)
      if (p[axis]! < line === first) p[axis] = 2 * line - 1 - p[axis]!
      r[first ? axis : axis + 2] = line
    }
    if (p[0]! + p[1]! * cells === at) found.push(i)
  }
  return found
}
// The thread in each square, or -1. A later seam covers an earlier one.
export function sewn(s: Silk) {
  const out = Array<number>(cells * cells).fill(-1)
  s.seams.forEach((seam, i) => {
    if (seam) for (const k of layers(seam)) out[k] = i
  })
  return out
}
export const goal = Array.from(
  { length: cells * cells },
  (_, i) => sail[Math.floor(i / cells)]![i % cells] === '#',
)
export const complete = (s: Silk) => sewn(s).every((n, i) => n >= 0 === goal[i])

export const initial = (): Silk => ({ folds: [], at: -1, seams: threads.map(() => null) })

export function fold(s: Silk, f: number): Silk {
  if (complete(s)) return s
  // A crease that is already there opens again, and so does everything after it.
  const i = s.folds.findIndex((n) => n % 10 === f % 10)
  if (i >= 0) return { ...s, folds: s.folds.slice(0, i), at: -1 }
  return foldable(s.folds, f) ? { ...s, folds: [...s.folds, f], at: -1 } : s
}
export function place(s: Silk, at: number): Silk {
  if (complete(s)) return s
  const [x0, y0, x1, y1] = region(s.folds)
  const x = at % cells,
    y = Math.floor(at / cells)
  if (!Number.isInteger(at) || at < 0 || x < x0 || x >= x1 || y < y0 || y >= y1) return s
  return { ...s, at: s.at === at ? -1 : at }
}
export function sew(s: Silk): Silk {
  const free = s.seams.indexOf(null)
  if (s.at < 0 || free < 0 || complete(s)) return s
  return { ...s, seams: s.seams.map((n, i) => (i === free ? { folds: s.folds, at: s.at } : n)) }
}
export function unpick(s: Silk, i: number): Silk {
  if (!s.seams[i] || complete(s)) return s
  return { ...s, seams: s.seams.map((n, k) => (k === i ? null : n)) }
}

const code = ({ folds, at }: Seam) =>
  folds
    .map((f) => f.toString(36))
    .join('')
    .padEnd(creases, '-') + (at < 0 ? '-' : at.toString(36))
function read(text: string): Seam | null {
  if (!/^[0-9a-j]{0,3}-{0,3}[0-9a-z-]$/.test(text) || text.length !== creases + 1) return null
  const folds: number[] = []
  for (const c of text.slice(0, creases).replace(/-+$/, '')) {
    const f = parseInt(c, 36)
    if (!foldable(folds, f)) return null
    folds.push(f)
  }
  const at = text.at(-1) === '-' ? -1 : parseInt(text.at(-1)!, 36)
  const blank = { folds, at: -1, seams: threads.map(() => null) }
  return at < 0 || place(blank, at).at === at ? { folds, at } : null
}
export const { pack, unpack, valid, solved } = records(
  'su',
  initial,
  (s) => code(s) + s.seams.map((n) => (n ? code(n) : '_')).join(''),
  (key) => {
    const now = read(key.slice(0, creases + 1))
    if (!now) return null
    const seams: (Seam | null)[] = []
    let rest = key.slice(creases + 1)
    while (rest) {
      const blank = rest[0] === '_'
      const seam = blank ? null : read(rest.slice(0, creases + 1))
      if (!blank && (!seam || seam.at < 0)) return null
      seams.push(seam)
      rest = rest.slice(blank ? 1 : creases + 1)
    }
    return seams.length === threads.length ? { ...now, seams } : null
  },
  complete,
)
// The textile mill closed. Its rows of thread say nothing about folded silk.
export const upgrade = (state: string) => (/^sl[\w-]+[~!]?$/.test(state) ? '' : state)

const details = objects({
  quay: 'Old quay',
  studio: 'Fitting room',
  needle: 'Sewing bed',
  terrace: 'Tailors’ terrace',
  loft: 'Sail loft',
  roof: 'Spool garden',
  fountain: 'Courtyard fountain',
  cat: 'Harbour cats',
  ball: 'Ball of wool',
  wheel: 'Handwheel',
  thread: 'Upper thread',
  blind: 'Awnings',
  lantern: 'Lanterns',
  lemon: 'Lemon tree',
  drawer: 'Sewing drawer',
  dress: 'Dress form',
  scissors: 'Tailor scissors',
  bell: 'Town bell',
  gulls: 'Sea birds',
  pedal: 'Sewing treadle',
  faucet: 'Brass tap',
})
export const post = (f: number) => (f < 5 ? 'Front peg ' : 'Side peg ') + ((f % 5) + 1)
export const square = (i: number) =>
  'Silk, column ' + ((i % cells) + 1) + ', row ' + (Math.floor(i / cells) + 1)
const rows = (on: (i: number) => boolean) =>
  sail
    .map((_, y) => {
      const list = sail.flatMap((_, x) => (on(y * cells + x) ? [x + 1] : []))
      return 'row ' + (y + 1) + ': ' + (list.join(', ') || 'no suns')
    })
    .join('; ')
export function controls(saved: string): Control[] {
  const s = unpack(saved)
  const [x0, y0, x1, y1] = region(s.folds)
  const marks = sewn(s)
  return [
    ...details,
    ...Array.from({ length: 10 }, (_, f) => {
      const bent = s.folds.some((n) => n % 10 === f)
      return {
        id: 'peg-' + f,
        label: post(f),
        pressed: bent,
        description: bent
          ? 'The silk is folded here'
          : foldable(s.folds, f)
            ? 'The silk lies flat here'
            : 'No silk here',
      }
    }),
    ...goal.flatMap((_, i) => {
      const x = i % cells,
        y = Math.floor(i / cells)
      if (x < x0 || x >= x1 || y < y0 || y >= y1) return []
      const n = layers({ folds: s.folds, at: i }).length
      return [
        {
          id: 'cell-' + i,
          label: square(i),
          pressed: s.at === i,
          description: (n === 1 ? 'One layer' : n + ' layers') + (s.at === i ? ', under the needle' : ''),
        },
      ]
    }),
    { id: 'sew', label: 'Needle', description: 'Silk, ' + rows((i) => marks[i]! >= 0) },
    ...threads.map((name, i) => ({
      id: 'spool-' + i,
      label: name + ' thread',
      description: s.seams[i] ? 'Sewn. Pulls the seam out again' : 'A full spool',
    })),
    { id: 'sail', label: 'Old sail', description: 'Faded suns, ' + rows((i) => goal[i]!) },
  ]
}
