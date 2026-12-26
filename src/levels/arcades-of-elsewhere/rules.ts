import { records, type Control } from '../../world/isles/state.ts'
import site from './layout.json' with { type: 'json' }

// Seven plazas joined by arches, and five worlds that all contain them. An
// arch leads to the next plaza, but into another world, and which one depends
// on the world somebody comes from. Walking back through undoes it. Three
// lights lie on the wrong pedestals. There is one pedestal in every world.
export const { plazas, worlds, pedestals, start, home } = site
export type Arch = { a: number; b: number; to: number[]; low: boolean }
export const arches = site.arches as Arch[]
export const lights = start.length
export const carried = worlds
export type Walk = { at: number; world: number; lights: readonly number[] }
export const initial = (): Walk => ({ at: 0, world: 0, lights: start })
export const complete = (s: Walk) => s.lights.every((w, i) => w === home[i])
export const load = (s: Walk) => s.lights.indexOf(carried)

// The world behind an arch, or -1 where it is walled up. Nobody gets through a
// low arch with a light on their back.
export function behind(arch: number, at: number, world: number) {
  const { a, b, to } = arches[arch]!
  return at === a ? to[world]! : at === b ? to.indexOf(world) : -1
}
export const beyond = (arch: number, at: number) => arches[arch]!.a + arches[arch]!.b - at
export const near = (at: number) => arches.flatMap(({ a, b }, i) => (a === at || b === at ? [i] : []))
export function pass(s: Walk, arch: number): Walk {
  if (!arches[arch] || complete(s) || (arches[arch].low && load(s) >= 0)) return s
  const world = behind(arch, s.at, s.world)
  return world < 0 ? s : { ...s, at: beyond(arch, s.at), world }
}
// Take the light from the pedestal, or put down the one on the peacock's back.
export function lift(s: Walk): Walk {
  if (pedestals[s.world] !== s.at || complete(s)) return s
  const here = s.lights.indexOf(s.world),
    held = load(s)
  if (here < 0 === held < 0) return s
  const next = s.lights.slice()
  next[held < 0 ? here : held] = held < 0 ? carried : s.world
  return { ...s, lights: next }
}

export const { pack, unpack, valid, solved } = records<Walk>(
  'ae',
  initial,
  (s) => [s.at, s.world, ...s.lights].join(''),
  (code) => {
    if (!/^\d{5}$/.test(code)) return null
    const [at, world, ...on] = Array.from(code, Number) as [number, number, ...number[]]
    const real = at < plazas && world < worlds && on.every((w) => w <= carried) && new Set(on).size === lights
    return real ? { at, world, lights: on } : null
  },
  complete,
)

// Things to touch that change nothing.
const details: Control[] = [
  { id: 'train', label: 'Train on the viaduct', description: 'Blow its whistle and let it leave.' },
  { id: 'clock', label: 'Station clock', description: 'It has no hands, but it still strikes.' },
  { id: 'basin', label: 'Fountain', description: 'Let the water leap.' },
  { id: 'flags', label: 'Flags on the tower', description: 'Ask for more wind.' },
]
export const worldNames = ['Morning', 'Noon', 'Storm', 'Winter', 'Night']
export const lightNames = ['Sun', 'Moon', 'Star']
const small = (i: number) => lightNames[i]!.toLowerCase()
export function controls(text: string): Control[] {
  const s = unpack(text),
    held = load(s),
    here = s.lights.indexOf(s.world),
    own = home.indexOf(s.world)
  const stone =
    (here < 0 ? 'The pedestal is empty.' : `The ${small(here)} lies on it.`) +
    (own < 0 ? ' No light belongs here.' : ` Its wire is bent for the ${small(own)}.`)
  return [
    ...near(s.at).map((i) => {
      const w = behind(i, s.at, s.world)
      return {
        id: 'arch-' + i,
        label: 'Arch to plaza ' + (beyond(i, s.at) + 1),
        description:
          (w < 0
            ? 'Walled up in this world.'
            : w === s.world
              ? 'It stays the same world.'
              : `Leads into ${worldNames[w]}.`) +
          (arches[i]!.low ? ' It is low: nobody gets through with a light on their back.' : ''),
      }
    }),
    ...(pedestals[s.world] === s.at
      ? [
          {
            id: 'pedestal',
            label:
              held < 0 ? (here < 0 ? 'Pedestal' : 'Take the ' + small(here)) : 'Put down the ' + small(held),
            description: stone,
          },
        ]
      : []),
    {
      id: 'bird',
      label: 'Peacock',
      description: `On plaza ${s.at + 1} in the world of ${worldNames[s.world]}${held < 0 ? '' : ', with the ' + small(held) + ' on its back'}.`,
    },
    ...details,
  ]
}
