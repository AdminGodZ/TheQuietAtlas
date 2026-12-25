import { objects, records } from '../../world/isles/state.ts'
import art from './layout.json' with { type: 'json' }

// A bird is one number: its coat times three, plus the plumes beyond the first.
// The royal chick wears a coat of its own. An empty nest holds nothing.
export const nobody = -1
export const royal = 3
export const coatOf = (bird: number) => Math.floor(bird / 3)
export const plumesOf = (bird: number) => (bird % 3) + 1

export type Flock = {
  act: number
  base: number[]
  line: number[]
  cursor: number
  held: number
  // Whether the held bird has been leading since it was picked up.
  leading: boolean
}
export type Lead = { wreath: number; steps: number }

export const { cradle, homes, nests } = art
export const acts = 3
const [gate, beyond] = art.hoop as [number, number]
const memory = 58
const reach = 10
const home = 3 * 2 * reach

// The egg keeps its nest to itself, and the wreath passes over it.
const circles = art.wreaths.map((ring) => ring.filter((i) => i !== cradle))
export const wreaths = (act: number) => (act < 2 ? circles : art.wreaths)

const first = [...art.birth.map((coat) => coat * 3), nobody]
export function dawn(act: number) {
  if (act === 0) return first
  const flock: number[] = homes.map((coat) => coat * 3 + (act === 1 ? 0 : 2))
  return [...flock, act < 2 ? nobody : royal * 3 + (act === 2 ? 0 : 2)]
}
const start = (act: number, held = -1): Flock => ({
  act,
  base: dawn(act),
  line: [],
  cursor: 0,
  held,
  leading: false,
})
export const initial = () => start(0)
export const complete = (s: Flock) => s.act === acts

function step(birds: number[], act: number, ring: number[], way: 1 | -1) {
  const next = birds.slice()
  for (const [i, from] of ring.entries()) {
    const to = ring[(i + way + ring.length) % ring.length]!
    let bird = birds[from]!
    if (act > 0 && ((from === gate && to === beyond) || (from === beyond && to === gate)))
      bird = coatOf(bird) * 3 + ((bird + way + 3) % 3)
    next[to] = bird
  }
  return next
}
export function turn(birds: number[], act: number, { wreath, steps }: Lead) {
  const ring = wreaths(act)[wreath]!
  for (let i = 0; i < Math.abs(steps); i++) birds = step(birds, act, ring, steps > 0 ? 1 : -1)
  return birds
}

const encodeLead = ({ wreath, steps }: Lead) =>
  wreath * 2 * reach + steps + (steps < 0 ? reach : reach - 1)
const decodeLead = (n: number): Lead => {
  const steps = (n % (2 * reach)) - reach
  return {
    wreath: Math.floor(n / (2 * reach)),
    steps: steps < 0 ? steps : steps + 1,
  }
}
const follow = (birds: number[], act: number, n: number) =>
  n === home ? dawn(act) : turn(birds, act, decodeLead(n))

const seen = new WeakMap<Flock, number[]>()
export function read(s: Flock) {
  let birds = seen.get(s)
  if (!birds) {
    birds = s.line.slice(0, s.cursor).reduce((flock, n) => follow(flock, s.act, n), s.base)
    seen.set(s, birds)
  }
  return birds
}

// At home, by coat alone. Whether a bird has nothing left to wish for
// also depends on how far the island has woken.
export const settled = (birds: number[], i: number) =>
  birds[i] !== nobody && coatOf(birds[i]!) === (i === cradle ? royal : homes[i])
export const content = (act: number, birds: number[], i: number) =>
  settled(birds, i) && (act === 0 || plumesOf(birds[i]!) === 3)
const fulfilled = (act: number, birds: number[]) =>
  birds.every((bird, i) => (bird === nobody ? i === cradle : content(act, birds, i)))

export function wayTo(act: number, from: number, to: number): Lead | undefined {
  for (const [wreath, ring] of wreaths(act).entries()) {
    const i = ring.indexOf(from)
    if (i < 0) continue
    if (ring[(i + 1) % ring.length] === to) return { wreath, steps: 1 }
    if (ring.at(i - 1) === to) return { wreath, steps: -1 }
  }
}
export const destinations = (s: Flock) =>
  s.held < 0 ? [] : nests.flatMap((_, i) => (wayTo(s.act, s.held, i) ? i : []))

function commit(s: Flock, line: number[], held: number): Flock {
  let { base } = s
  // Very old leads are folded away. The feather remembers the rest.
  while (line.length > memory) base = follow(base, s.act, line.shift()!)
  const next = {
    ...s,
    base,
    line,
    cursor: line.length,
    held,
    leading: held >= 0,
  }
  return fulfilled(s.act, read(next)) ? start(s.act + 1) : next
}
// One bird sets out and the rest of its wreath comes along. Keep hold of it,
// so that a longer journey is a single memory for the returning feather.
export function lead(s: Flock, to: number): Flock {
  const way = complete(s) ? undefined : wayTo(s.act, s.held, to)
  if (!way) return s
  const line = s.line.slice(0, s.cursor)
  const last = line.at(-1)
  if (s.leading && last !== undefined && last !== home) {
    const { wreath, steps } = decodeLead(last)
    const total = steps + way.steps
    if (wreath === way.wreath && Math.abs(total) <= reach) {
      line.pop()
      if (total) line.push(encodeLead({ wreath, steps: total }))
      return commit(s, line, to)
    }
  }
  return commit(s, [...line, encodeLead(way)], to)
}
export function hold(s: Flock, i: number): Flock {
  if (complete(s) || s.held === i || (i >= 0 && (read(s)[i] ?? nobody) === nobody)) return s
  return { ...s, held: i, leading: false }
}
export function choose(s: Flock, i: number): Flock {
  if (!nests[i]) return s
  if (s.held === i) return hold(s, -1)
  return wayTo(s.act, s.held, i) ? lead(s, i) : hold(s, i)
}
export function recall(s: Flock, dir: 1 | -1): Flock {
  const cursor = s.cursor + dir
  if (cursor < 0 || cursor > s.line.length) return hold(s, -1)
  return { ...s, cursor, held: -1, leading: false }
}
// Starting over is one more thing the returning feather can take back.
export function afresh(s: Flock): Flock {
  if (complete(s)) return initial()
  const morning = dawn(s.act)
  if (read(s).every((bird, i) => bird === morning[i])) return hold(s, -1)
  return commit(s, [...s.line.slice(0, s.cursor), home], -1)
}

// How the flock got from one state to the next, for the wings to follow.
// Nothing means that every bird found its own way.
export function between(a: Flock, b: Flock): Lead | undefined {
  const from = read(a),
    to = read(b)
  const same = (birds: number[]) =>
    birds.every((bird, i) =>
      a.act === b.act ? bird === to[i] : bird === nobody || coatOf(bird) === coatOf(to[i]!),
    )
  for (let n = 1; n <= reach; n++)
    for (let wreath = 0; wreath < 3; wreath++)
      for (const steps of [n, -n])
        if (same(turn(from, a.act, { wreath, steps }))) return { wreath, steps }
}

const alphabet = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
const width = 15
function write(birds: number[]) {
  let n = birds.reduce((sum, bird) => sum * 12n + BigInt(Math.max(0, bird)), 0n)
  let text = ''
  for (let i = 0; i < width; i++, n /= 64n) text = alphabet[Number(n % 64n)] + text
  return text
}
function parse(text: string, act: number) {
  let n = [...text].reduce((sum, c) => sum * 64n + BigInt(alphabet.indexOf(c)), 0n)
  const birds: number[] = []
  for (let i = 0; i < nests.length; i++, n /= 12n) birds.unshift(Number(n % 12n))
  if (n || (act < 2 && birds[cradle])) return null
  if (act < 2) birds[cradle] = nobody
  const count = [0, 0, 0, 0]
  for (const bird of birds) if (bird !== nobody) count[coatOf(bird)]!++
  if (count.join() !== (act < 2 ? '8,8,8,0' : '8,8,8,1')) return null
  if (act === 0 && birds.some((bird) => bird !== nobody && plumesOf(bird) > 1)) return null
  return birds
}
export const { pack, valid, solved, unpack } = records<Flock>(
  'dw',
  initial,
  (s) =>
    complete(s)
      ? String(acts)
      : s.act +
        alphabet[(s.held + 1) * 2 + Number(s.leading)]! +
        alphabet[s.cursor] +
        write(s.base) +
        s.line.map((n) => alphabet[n]).join(''),
  (code) => {
    if (code === String(acts)) return start(acts)
    if (!/^[0-2][\w-]+$/.test(code) || code.length < 3 + width || code.length > 3 + width + memory)
      return null
    const act = Number(code[0]),
      grip = alphabet.indexOf(code[1]!),
      held = (grip >> 1) - 1,
      leading = grip % 2 === 1,
      cursor = alphabet.indexOf(code[2]!)
    const base = parse(code.slice(3, 3 + width), act)
    const line = [...code.slice(3 + width)].map((c) => alphabet.indexOf(c))
    if (!base || cursor > line.length || line.some((n) => n > home)) return null
    if (leading && (held < 0 || !line.length || cursor !== line.length)) return null
    // Whatever wakes the island is never left lying in its memory.
    let birds = base
    if (fulfilled(act, birds)) return null
    for (const n of line) if (fulfilled(act, (birds = follow(birds, act, n)))) return null
    const state = { act, base, line, cursor, held, leading }
    return held >= 0 && (read(state)[held] ?? nobody) === nobody ? null : state
  },
  complete,
)
// The nests once held a different riddle. A finished flight keeps its seal,
// and an unfinished one begins again.
export const upgrade = (text: string) =>
  text.startsWith('dp') ? (/^dpm0\w{44}[~!]$/.test(text) ? pack(start(acts), true) : '') : text
export const restart = (text: string) => pack(afresh(unpack(text)))

const landmarks = objects({
  peak: 'Phoenix in flight',
  wings: 'Raised wings',
  aerie: 'The eyrie',
  falls: 'Opal falls',
  crown: 'The crest',
  shrine: 'Inner shrine',
  cradle: 'Crystal cradle',
  call: 'Diamond phoenix',
  quill: 'Crystal plumage',
  bells: 'Wind chime',
  wheel: 'Sun wheel',
  air: 'Snow petals',
  water: 'Waterfall',
  undo: 'Returning feather',
  redo: 'Rising feather',
})
const coats = ['orange', 'blue', 'rose', 'diamond']
const amounts = ['', 'one plume', 'two plumes', 'three plumes']
export const label = (i: number) => (i === cradle ? 'Royal nest' : 'Nest ' + (i + 1))
export function controls(text: string) {
  const s = unpack(text),
    birds = read(s),
    open = destinations(s)
  return [
    ...landmarks,
    ...nests.map((_, i) => {
      const bird = birds[i]!
      const nest = i === cradle ? 'Diamond nest' : `${coats[homes[i]!]} nest`
      const guest =
        bird === nobody ? 'an egg' : `${coats[coatOf(bird)]} chick, ${amounts[plumesOf(bird)]}`
      const text = [nest, guest, settled(birds, i) && 'at home', open.includes(i) && 'shining']
        .filter(Boolean)
        .join(', ')
      return {
        id: 'nest-' + i,
        label: label(i),
        pressed: s.held === i,
        description: text[0]!.toUpperCase() + text.slice(1) + '.',
      }
    }),
  ]
}
