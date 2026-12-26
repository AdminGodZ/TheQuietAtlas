import { objects, records, type Control } from '../../world/isles/state.ts'

// On the modelmaker's table stands a model of this very island. Whatever is
// put into the model stands on the island at the same moment, as a giant. A
// giant thing is taken away by lifting its small self out of the model.
export const things = ['glass', 'key', 'teapot', 'candle', 'biscuit', 'ruler'] as const
export const [glass, key, teapot, candle, biscuit, ruler] = [0, 1, 2, 3, 4, 5] as const
// The first five places are in and around the workshop, for small things. The
// other five are on the island, and can only be reached through the model.
export const places = [
  'bench',
  'lock',
  'pump',
  'stove',
  'pier',
  'well',
  'garden',
  'harbour',
  'tower',
  'gap',
] as const
export const [bench, lock, pump, stove, pier, well, garden, harbour, tower, gap] = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
] as const
export const shut = 10 // still in the locked cabinet
export const spent = 11 // the key stays in the lock
export const giant = (place: number) => place >= well && place <= gap

export type Desk = {
  at: readonly number[]
  lit: boolean
  covered: boolean
  full: boolean
  sea: boolean
}
export const initial = (): Desk => ({
  at: [well, garden, shut, bench, shut, bench],
  lit: false,
  covered: false,
  full: false,
  sea: false,
})
export const opened = (s: Desk) => s.at[key] === spent
// The gull sits on the tower unless there is something to eat on the pier.
export const gull = (s: Desk) => s.at[biscuit] !== pier && s.at[candle] !== tower
export const bridged = (s: Desk) => s.at[ruler] === gap
export const beacon = (s: Desk) => s.at[candle] === tower && s.lit && s.covered
export const complete = (s: Desk) => beacon(s) && bridged(s) && s.sea && s.at[teapot] !== harbour

// The bench has room for everything. Anywhere else there is room for one.
const taken = (s: Desk, place: number, but: number) =>
  place !== bench &&
  s.at.some((at, i) => i !== but && at === place && !(s.covered && i === glass && but === candle))
export function refuses(s: Desk, thing: number, place: number) {
  const at = s.at[thing]
  if (complete(s) || at === undefined || !(place in places) || at === place) return true
  if (at === shut || at === spent || (thing === glass && s.covered)) return true
  if (taken(s, place, thing)) return true
  if (place === lock) return thing !== key
  if (place === pump) return thing !== teapot || s.at[glass] === well
  if (place === stove) return thing !== candle
  return place === tower && gull(s)
}
export function put(s: Desk, thing: number, place: number): Desk {
  if (refuses(s, thing, place)) return s
  const at = s.at.slice()
  const next = { ...s, at }
  at[thing] = place
  if (thing === key && place === lock) {
    at[key] = spent
    at[teapot] = at[biscuit] = bench
  }
  if (thing === candle) {
    if (s.covered) at[glass] = place
    else if (place === stove) next.lit = true
    else if (giant(place)) next.lit = false // up there the wind blows it out
  }
  if (thing === teapot && place === pump) next.full = true
  if (thing === teapot && place === harbour && s.full) {
    next.full = false
    next.sea = true
  }
  return next
}
// The glass goes over the candle while both stand on the bench, and off again.
export function cover(s: Desk): Desk {
  if (complete(s)) return s
  if (s.covered && !giant(s.at[candle]!)) {
    const at = s.at.slice()
    at[glass] = bench
    return { ...s, at, covered: false }
  }
  if (s.covered || s.at[candle] !== bench || s.at[glass] !== bench) return s
  return { ...s, covered: true }
}

const flags = (s: Desk) => Number(s.lit) + 2 * Number(s.covered) + 4 * Number(s.full) + 8 * Number(s.sea)
export const { pack, unpack, valid, solved } = records<Desk>(
  'mm',
  initial,
  (s) => flags(s).toString(16) + s.at.map((at) => at.toString(16)).join(''),
  (code) => {
    if (!/^[\da-f][\da-b]{6}$/.test(code)) return null
    const bits = parseInt(code[0]!, 16)
    const at = Array.from(code.slice(1), (c) => parseInt(c, 16))
    const s = {
      at,
      lit: Boolean(bits & 1),
      covered: Boolean(bits & 2),
      full: Boolean(bits & 4),
      sea: Boolean(bits & 8),
    }
    const inside = at[teapot] === shut
    const real =
      at.every(
        (place, i) => (place !== spent || i === key) && (place !== shut || i === teapot || i === biscuit),
      ) &&
      inside === (at[biscuit] === shut) &&
      inside !== opened(s) &&
      (!s.covered || at[glass] === at[candle]) &&
      at.every((place, i) => place > gap || !taken(s, place, i) || (s.covered && i === glass))
    return real ? s : null
  },
  complete,
)

const details = objects({ tortoise: 'Modelmaker' })
export const thingNames = ['Drinking glass', 'Key', 'Teapot', 'Candle', 'Biscuit', 'Ruler']
export const placeNames = [
  'on the bench',
  'in the cabinet lock',
  'under the pump',
  'at the stove',
  'on the pier',
  'over the well',
  'in the garden',
  'in the harbour',
  'on the lighthouse',
  'across the gap',
]
// What there is to see at every place, for somebody who can't see it.
function sights(s: Desk): Record<number, string> {
  const there = s.at[candle] === tower
  return {
    [lock]: opened(s)
      ? 'The cabinet stands open.'
      : 'The cabinet is locked. A teapot and a biscuit stand behind its glass.',
    [pump]: `The hose from the well lies here, ${s.at[glass] === well ? 'as flat as a ribbon' : 'round and full'}.`,
    [stove]: 'A fire burns in it.',
    [harbour]: s.sea
      ? 'The dock is full of water and its gates are open.'
      : 'The dock is dry. A boat lies in the mud.',
    [tower]: gull(s)
      ? 'A gull sits up here and lets nothing come near.'
      : there && s.lit
        ? 'A flame burns up here, safe from the wind.'
        : 'The wind blows hard up here.',
    [gap]: 'Deep water lies between the island and the rock of the lighthouse.',
  }
}
function crew(s: Desk): Control[] {
  const missing = [
    s.at[teapot] === harbour && 'the giant teapot on its chain',
    !bridged(s) && 'the gap before the lighthouse',
    !beacon(s) && 'the dark top of the lighthouse',
  ].filter(Boolean)
  return [
    {
      id: 'gull',
      label: 'Gull',
      description:
        s.at[biscuit] === pier
          ? 'It is on the pier and eats a biscuit.'
          : gull(s)
            ? 'It sits on the lighthouse and looks at the pier.'
            : 'It is on the pier and looks hungry.',
    },
    {
      id: 'skipper',
      label: 'Skipper',
      description: !s.sea
        ? 'A mouse in a boat on dry ground, looking at the mud through a telescope.'
        : missing.length
          ? `The boat is afloat. The telescope points at ${missing.join(', then at ')}.`
          : 'The telescope points out to sea.',
    },
    {
      id: 'keeper',
      label: 'Lighthouse keeper',
      description: bridged(s)
        ? 'A mole with a lamp, home at the lighthouse.'
        : 'A mole with a lamp stands at the edge and cannot get across to the lighthouse.',
    },
  ]
}
export function controls(text: string): Control[] {
  const s = unpack(text)
  const sight = sights(s)
  return [
    ...thingNames.flatMap((label, i) => {
      const at = s.at[i]!
      if (at > gap) return []
      const state = [
        i === candle && s.lit && 'burning',
        i === candle && s.covered && 'under the glass',
        i === teapot && s.full && 'full of water',
      ].filter(Boolean)
      return [
        {
          id: 'thing-' + i,
          label,
          description: `${giant(at) ? 'Giant, ' : ''}${placeNames[at]}${state.length ? ', ' + state.join(', ') : ''}.`,
        },
      ]
    }),
    ...placeNames.map((name, i) => ({
      id: 'place-' + i,
      label: (giant(i) ? 'In the model: ' : '') + name,
      description: sight[i],
    })),
    { id: 'cover', label: s.covered ? 'Take the glass off the candle' : 'Glass over the candle' },
    ...crew(s),
    ...details,
  ]
}
