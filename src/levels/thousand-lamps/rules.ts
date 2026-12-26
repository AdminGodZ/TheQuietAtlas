import { objects, records, type Control } from '../../world/isles/state.ts'
import site from './layout.json' with { type: 'json' }

// Butter lamps on a mountain, joined by strings of prayer flags. With each
// gong the fire moves along the strings. A lamp catches when it gets fire from
// exactly one side. Two flames at once put each other out. A lamp that has
// burned is empty for one round and is then filled again. On each of three
// evenings the last gong has to leave the lamps with golden bowls alight, and
// no others.
export const { at, strings, evenings } = site
export const lamps = at.length
export const everything = (1 << lamps) - 1
export const near = at.map((_, i) =>
  strings.reduce((m, [a, b]) => (a === i ? m | (1 << b!) : b === i ? m | (1 << a!) : m), 0),
)
export type Round = { burning: number; empty: number }
export function gong({ burning, empty }: Round): Round {
  let once = 0,
    more = 0
  for (let i = 0; i < lamps; i++)
    if (burning & (1 << i)) {
      more |= once & near[i]!
      once |= near[i]!
    }
  return { burning: once & ~more & ~burning & ~empty, empty: burning }
}
export type Dusk = { evening: number; lit: number }
export const initial = (): Dusk => ({ evening: 0, lit: 0 })
export const complete = (s: Dusk) => s.evening === evenings.length
export const golden = (s: Dusk) => evenings[Math.min(s.evening, evenings.length - 1)]!.aim
// Every round of an evening, from the lamps lit by hand to the last gong.
export function night(s: Dusk) {
  const rounds: Round[] = [{ burning: s.lit, empty: 0 }]
  for (let i = 0; i < (evenings[s.evening]?.gongs ?? 0); i++) rounds.push(gong(rounds.at(-1)!))
  return rounds
}
export const works = (s: Dusk) => !complete(s) && night(s).at(-1)!.burning === golden(s)
export function light(s: Dusk, lamp: number): Dusk {
  if (complete(s) || !(lamp >= 0 && lamp < lamps)) return s
  return { ...s, lit: s.lit ^ (1 << lamp) }
}
export const ring = (s: Dusk): Dusk => (works(s) ? { evening: s.evening + 1, lit: 0 } : s)

export const { pack, unpack, valid, solved } = records<Dusk>(
  'tl',
  initial,
  (s) => s.evening + s.lit.toString(36),
  (code) => {
    if (!/^[0-3][0-9a-z]+$/.test(code)) return null
    const s = { evening: Number(code[0]), lit: parseInt(code.slice(1), 36) }
    return s.lit <= everything && s.evening <= evenings.length && !(complete(s) && s.lit) ? s : null
  },
  complete,
)
// The evenings that went well are over for good.
export const restart = (text: string) => pack({ ...unpack(text), lit: 0 })

const details = objects({
  hall: 'Prayer hall',
  altar: 'Great butter lamp',
  stove: 'Tea kitchen',
  stair: 'Long stairs',
  horns: 'Long horns',
  abbot: 'Abbot',
  novice: 'Novices',
  yak: 'Yak',
  leopard: 'Snow leopard',
  walls: 'Monastery',
  rock: 'Mountain',
})
export function controls(text: string): Control[] {
  const s = unpack(text)
  if (complete(s)) return details
  const aim = golden(s)
  return [
    ...details,
    {
      id: 'gong',
      label: 'Strike the gong',
      description: `Evening ${s.evening + 1} of ${evenings.length}, ${evenings[s.evening]!.gongs} rounds.`,
    },
    {
      id: 'wheel',
      label: 'Turn the great prayer wheel',
      description: 'Goes back through the rounds of the last try, one at a time.',
    },
    ...at.map((_, i) => ({
      id: 'lamp-' + i,
      label: 'Lamp ' + (i + 1),
      pressed: Boolean(s.lit & (1 << i)),
      description:
        (aim & (1 << i) ? 'Golden bowl. ' : 'Clay bowl. ') +
        'Strings to ' +
        at.flatMap((_, j) => (near[i]! & (1 << j) ? [j + 1] : [])).join(', ') +
        '.',
    })),
  ]
}
