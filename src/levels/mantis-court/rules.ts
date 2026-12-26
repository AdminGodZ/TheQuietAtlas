import { objects, records, type Control } from '../../world/isles/state.ts'
import site from './layout.json' with { type: 'json' }

// Plants hang from the ribs of a glasshouse. Two gardeners take turns cutting
// one stem each. Golden stems are ours, crimson ones belong to the mantis, and
// green ones to whoever wants them. What no longer hangs from a rib falls into
// the water. Whoever finds nothing left to cut has lost the court.
export const ours = 0
export const theirs = 1
export const anybody = 2
export type Stem = [number, number, number]
export const courts = site.courts.map(({ columns, stems }) => ({ columns, stems: stems as Stem[] }))
export const whole = (court: number) => (1 << courts[court]!.stems.length) - 1
export type Duel = { court: number; stems: number }
export const initial = (): Duel => ({ court: 0, stems: whole(0) })
export const complete = (s: Duel) => s.court === courts.length

export function count(bits: number) {
  let n = 0
  for (; bits; bits &= bits - 1) n++
  return n
}
// Below this many stems anybody can see how a court will end.
const obvious = [4, 4, 7]

// Everything about one court. `hanging` drops what has lost its hold, `value`
// is the chance of a player who cuts at random until the end is obvious. The
// mantis always knows it, wins if it can, and otherwise makes life hard.
function gardener(court: number) {
  const { columns, stems } = courts[court]!
  const touching = new Map<number, number>()
  for (const [i, [a, b]] of stems.entries())
    for (const at of [a, b]) touching.set(at, (touching.get(at) ?? 0) | (1 << i))
  const cuttable = [ours, theirs].map((who) =>
    stems.reduce((m, [, , colour], i) => (colour === who || colour === anybody ? m | (1 << i) : m), 0),
  )
  const held = new Map<number, number>()
  function hanging(left: number) {
    let keep = held.get(left)
    if (keep !== undefined) return keep
    keep = 0
    const seen = new Set(Array.from({ length: columns }, (_, i) => i))
    for (const at of seen) {
      const here = (touching.get(at) ?? 0) & left
      keep |= here
      for (let k = here; k; k &= k - 1) {
        const [a, b] = stems[31 - Math.clz32(k & -k)]!
        seen.add(a === at ? b : a)
      }
    }
    held.set(left, keep)
    return keep
  }
  const cuts = (left: number, who: number) => {
    const out = []
    for (let k = left & cuttable[who]!; k; k &= k - 1) out.push(31 - Math.clz32(k & -k))
    return out
  }
  const known = [new Map<number, number>(), new Map<number, number>()]
  function value(left: number, who: number): number {
    const before = known[who]!.get(left)
    if (before !== undefined) return before
    const ways = cuts(left, who).map((i) => value(hanging(left & ~(1 << i)), 1 - who))
    let result
    if (!ways.length) result = who === ours ? 0 : 1
    else if (who === theirs) result = Math.min(...ways)
    else if (count(left) <= obvious[court]! && ways.some((v) => v > 0)) result = 1
    else result = ways.reduce((a, b) => a + b, 0) / ways.length
    known[who]!.set(left, result)
    return result
  }
  return { hanging, cuts, value }
}
const gardeners: ReturnType<typeof gardener>[] = []
export const garden = (court: number) => (gardeners[court] ??= gardener(court))

// The stem the mantis cuts next, or -1 when it has to bow out.
export function answer({ court, stems }: Duel) {
  const g = garden(court)
  let best = -1,
    worst = Infinity,
    most = -1
  for (const i of g.cuts(stems, theirs)) {
    const left = g.hanging(stems & ~(1 << i))
    const v = g.value(left, ours),
      n = count(left)
    if (v < worst || (v === worst && v === 0 && n > most)) [best, worst, most] = [i, v, n]
  }
  return best
}
export const lost = (s: Duel) => !complete(s) && !garden(s.court).cuts(s.stems, ours).length
export type Exchange = { cut: number; between: number; reply: number; next: Duel }
// Our cut, and everything that follows from it.
export function exchange(s: Duel, cut: number): Exchange | null {
  if (complete(s) || !garden(s.court).cuts(s.stems, ours).includes(cut)) return null
  const g = garden(s.court)
  const between = g.hanging(s.stems & ~(1 << cut))
  const reply = answer({ court: s.court, stems: between })
  if (reply < 0) {
    const court = s.court + 1
    return { cut, between, reply, next: { court, stems: court < courts.length ? whole(court) : 0 } }
  }
  return { cut, between, reply, next: { court: s.court, stems: g.hanging(between & ~(1 << reply)) } }
}
export const cut = (s: Duel, stem: number) => exchange(s, stem)?.next ?? s
export const again = (s: Duel): Duel => (complete(s) ? s : { court: s.court, stems: whole(s.court) })

export const { pack, unpack, valid, solved } = records<Duel>(
  'mc',
  initial,
  (s) => s.court + s.stems.toString(36),
  (code) => {
    if (!/^[0-3][0-9a-z]+$/.test(code)) return null
    const court = Number(code[0]),
      stems = parseInt(code.slice(1), 36)
    if (court === courts.length) return stems === 0 ? { court, stems } : null
    return stems <= whole(court) && garden(court).hanging(stems) === stems ? { court, stems } : null
  },
  complete,
)
// A court that has been won stays won.
export const restart = (text: string) => pack(again(unpack(text)))

const details = objects({})
export const colours = ['Golden', 'Crimson', 'Green']
export function controls(text: string): Control[] {
  const s = unpack(text)
  if (complete(s)) return details
  const { columns, stems } = courts[s.court]!
  const at = (i: number) => (i < columns ? `rib ${i + 1}` : `knot ${i - columns + 1}`)
  return [
    ...details,
    ...stems.flatMap(([a, b, colour], i) =>
      s.stems & (1 << i)
        ? [
            {
              id: 'stem-' + i,
              label: `${colours[colour]} stem`,
              description: `From ${at(a)} to ${at(b)}.${colour === theirs ? ' Only the mantis may cut it.' : ''}`,
            },
          ]
        : [],
    ),
    {
      id: 'again',
      label: 'Plant the court again',
      description: `Court ${s.court + 1} of ${courts.length}.${lost(s) ? ' The mantis has won this one.' : ''}`,
    },
  ]
}
