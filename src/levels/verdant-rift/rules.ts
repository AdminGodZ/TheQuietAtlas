import { records, objects } from '../../world/isles/state.ts'
import map from './layout.json' with { type: 'json' }

export type Cell = [number, number, number]
export type Fragment = { stone: number; pose: number; x: number; z: number }
export type Cast = Fragment & { y: number }
export type Court = { stack: Cast[]; wisp: Fragment | null }
export const names = ['Serpent', 'Torch', 'Chalice', 'Rose', 'Bell', 'Thistle', 'Oak']
export const initial = (): Court => ({ stack: [], wisp: null })
const min = (p: Cell[], i: number) => Math.min(...p.map((c) => c[i]!))
const span = (p: Cell[], i: number) => Math.max(...p.map((c) => c[i]!))
function shape(p: Cell[]) {
  const u = min(p, 0),
    v = min(p, 1),
    w = min(p, 2)
  return p
    .map(([x, y, z]): Cell => [x - u, y - v, z - w])
    .sort(([x, y, z], [a, b, c]) => y - b || z - c || x - a)
}
export const key = (s: Cell[]) => s.map((p) => p.join('')).join('/')
// A turn and a tip generate the rotational symmetries of the cube. Keep
// handed pieces distinct. In particular there is no reflection operator.
function die(points: Cell[]) {
  const forms = [shape(points)],
    seen = new Map([[key(forms[0]!), 0]])
  const changes: number[][] = []
  for (const form of forms) {
    const next = [
      form.map(([x, y, z]): Cell => [z, y, -x]),
      form.map(([x, y, z]): Cell => [x, z, -y]),
    ]
    changes.push(
      next.map((g) => {
        const s = shape(g),
          h = key(s)
        if (!seen.has(h)) {
          seen.set(h, forms.length)
          forms.push(s)
        }
        return seen.get(h)!
      }),
    )
  }
  return forms.map((cells, i) => ({
    cells,
    width: 1 + span(cells, 0),
    height: 1 + span(cells, 1),
    depth: 1 + span(cells, 2),
    turn: changes[i]![0]!,
    tip: changes[i]![1]!,
  }))
}
export const faces = map.pieces.map((p) => die(p as Cell[]))
export const form = (p: Fragment) => faces[p.stone]![p.pose]!
export const complete = (s: Court) => s.stack.length === faces.length
export function skyline(stack: Cast[]) {
  const roof = map.floor.slice()
  for (const p of stack)
    for (const [x, y, z] of form(p).cells) {
      const j = x + p.x + 3 * (z + p.z)
      roof[j] = Math.max(roof[j]!, p.y + y + 1)
    }
  return roof
}
// Sweep each lower face down to first contact. A blocked throat cannot
// be passed through and the light cannot reach a sealed air pocket.
export function landing(roof: number[], p: Fragment) {
  const piece = form(p)
  let y = -Infinity
  for (const [u, h, w] of piece.cells) y = Math.max(y, roof[u + p.x + 3 * (w + p.z)]! - h)
  const top = roof.slice()
  let flush = true
  for (const [u, h, w] of piece.cells) {
    const j = u + p.x + 3 * (w + p.z)
    if (top[j] !== y + h) flush = false
    top[j] = y + h + 1
  }
  const fits = flush && y + piece.height <= 4
  return { y, fits, flush, top }
}
export function translate(p: Fragment, dx: number, dz: number) {
  const clip = (a: number, n: number) => Math.max(0, Math.min(3 - n, Math.round(a)))
  const f = form(p),
    x = clip(p.x + dx, f.width),
    z = clip(p.z + dz, f.depth)
  return x === p.x && z === p.z ? p : { ...p, x, z }
}
const inside = (p: Fragment) => faces[p.stone]?.[p.pose] !== undefined && translate(p, 0, 0) === p
const canPick = (stack: Cast[], i: number) =>
  faces[i] !== undefined && !stack.some((q) => q.stone === i)
export function invoke(s: Court, k: string): Court {
  if (complete(s)) return s
  const { stack, wisp } = s
  if (k === 'release') return wisp ? { stack, wisp: null } : s
  if (k === 'rewind') {
    const last = stack.at(-1)
    if (!last) return s
    const { x, z, stone, pose } = last
    return { stack: stack.slice(0, -1), wisp: { x, z, stone, pose } }
  }
  if (/^seal-[0-6]$/.test(k)) {
    const i = Number(k[5])
    if (!canPick(stack, i)) return s
    return { stack, wisp: wisp?.stone === i ? null : { stone: i, pose: 0, x: 0, z: 0 } }
  }
  if (!wisp) return s
  if (k === 'bind') {
    const { fits, y } = landing(skyline(stack), wisp)
    return fits ? { stack: [...stack, { ...wisp, y }], wisp: null } : s
  }
  if (k === 'turn' || k === 'tip')
    return { stack, wisp: translate({ ...wisp, pose: form(wisp)[k] }, 0, 0) }
  const dx = k === 'west' ? -1 : k === 'east' ? 1 : 0,
    dz = k === 'north' ? -1 : k === 'south' ? 1 : 0
  const p = translate(wisp, dx, dz)
  return wisp === p ? s : { stack, wisp: p }
}
const letter = (p: Fragment) => [p.stone, p.pose, p.x, p.z].map((i) => i.toString(36)).join('')
export const { pack, unpack, valid, solved } = records(
  'vr',
  initial,
  (s) => s.stack.map(letter).join('') + (s.wisp ? '+' + letter(s.wisp) : ''),
  (code) => {
    if (!/^(?:[0-9a-n]{4}){0,7}(?:\+[0-9a-n]{4})?$/.test(code)) return null
    const s = initial()
    for (let i = 0; i < code.length;) {
      const held = code[i] === '+'
      if (held) i++
      const [stone, pose, x, z] = Array.from(code.slice(i, i + 4), (c) => parseInt(c, 36)) as [
        number,
        number,
        number,
        number,
      ]
      i += 4
      const p = { stone, pose, x, z }
      if (!canPick(s.stack, stone) || !inside(p)) return null
      if (held) {
        s.wisp = p
        break
      }
      const { fits, y } = landing(skyline(s.stack), p)
      if (!fits) return null
      s.stack.push({ ...p, y })
    }
    return s
  },
  complete,
)
export const ornaments = {
  turn: 'Turning hand',
  tip: 'Tipping hand',
  west: 'West arrow',
  east: 'East arrow',
  north: 'North arrow',
  south: 'South arrow',
  bind: 'Apparition',
  release: 'Split ring',
  rewind: 'Hourglass',
}
const sights = objects({
  keep: 'High keep',
  vortex: 'The crossing',
  hart: 'Moonlit hart',
  lookout: 'Raven lookout',
  crypt: 'Catacombs',
  claws: 'Raven court',
  tower: 'West spire',
  chapel: 'Sanctuary',
  beast: 'Spirit of the hart',
  wings: 'Ravens',
  ward: 'Outer ward',
  candles: 'Candlelight',
  rush: 'Wild ivy',
})
function shapeLabel(p: Fragment) {
  const f = form(p)
  return Array.from({ length: f.height }, (_, h) =>
    f.cells
      .filter(([, y]) => h === y)
      .map(([x, , z]) => String.fromCharCode(65 + x + p.x) + (1 + z + p.z))
      .join(' '),
  ).join(' / ')
}
export function controls(text: string) {
  const s = unpack(text),
    p = s.wisp
  const surface = skyline(s.stack)
  const mood = p ? landing(surface, p) : null
  return [
    ...sights,
    ...names.map((name, i) => ({
      id: 'seal-' + i,
      label: name + ' sigil',
      pressed: p?.stone === i,
      description: s.stack.some((q) => q.stone === i)
        ? 'Set in stone.'
        : shapeLabel({ stone: i, pose: 0, x: 0, z: 0 }),
    })),
    ...objects(ornaments).map((o) =>
      o.id === 'bind'
        ? {
            ...o,
            description:
              'Heights by row, north first. ' +
              [0, 3, 6].map((j) => surface.slice(j, j + 3).join(' ')).join(' / ') +
              (p && mood
                ? '. ' +
                  names[p.stone] +
                  ', ' +
                  (mood.fits ? 'green' : 'red') +
                  ', base ' +
                  (mood.y + 1) +
                  '. ' +
                  shapeLabel(p)
                : ''),
          }
        : o,
    ),
  ]
}
