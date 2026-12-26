import * as rules from './rules.ts'
import { afresh, stepping, turned, walking, type Move } from './play.ts'

// A court can take many evenings, and a wrong push may only show much later. So
// the way back stays open after the page is closed: every step is written down in
// a few letters and played again, unseen, when somebody returns.
const place = 'quiet-atlas.fourth-shore'
const most = 4000
const ways = [
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
] as const

function letters(m: Move) {
  if (m.kind === 'turn') return m.way ? 'i' : 's'
  if (m.kind === 'walk') return 'w' + m.to.at.toString(36).padStart(2, '0')
  if (m.pushed === undefined) return 'x'
  const [x] = rules.views[m.from.view]!
  const along = Math.abs(m.met! - m.from.at)
  const across = along === rules.size ** x ? 0 : 1
  return String(ways.findIndex(([a, way]) => a === across && way === Math.sign(m.met! - m.from.at)))
}

export function remember(past: readonly Move[], now: rules.Shore) {
  try {
    if (!past.length || rules.complete(now)) return localStorage.removeItem(place)
    const kept = past.slice(-most)
    localStorage.setItem(
      place,
      [rules.pack(kept[0]!.from), kept.map(letters).join(''), rules.pack(now)].join(' '),
    )
  } catch {
    // Without storage the way back lasts as long as the visit.
  }
}

function again(s: rules.Shore, step: string) {
  if (step === 'x') return afresh(s)
  if (step === 's') return turned(s, 0)
  if (step === 'i') return turned(s, 1)
  if (step[0] === 'w') return walking(s, parseInt(step.slice(1), 36))
  const [across, way] = ways[Number(step)]!
  return stepping(s, across, way)
}

// The steps that led here, if they lead exactly here.
export function recall(here: string): Move[] {
  try {
    const [from, trail, to] = (localStorage.getItem(place) ?? '').split(' ')
    if (from === undefined || !trail || to !== here || (from && !rules.valid(from))) return []
    const past: Move[] = []
    let s = rules.unpack(from)
    for (const step of trail.match(/w..|./g) ?? []) {
      const m = again(s, step)
      if (!m) return []
      past.push(m)
      s = m.to
    }
    return rules.pack(s) === here ? past : []
  } catch {
    return []
  }
}
