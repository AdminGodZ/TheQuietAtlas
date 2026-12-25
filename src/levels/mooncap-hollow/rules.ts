import { records, objects } from '../../world/isles/state.ts'
import site from './layout.json' with { type: 'json' }

export const { houses, strings } = site
export const lodgers = ['cricket', 'owl', 'moth', 'frog', 'mole', 'dormouse', 'hedgehog'] as const
export type Lodger = (typeof lodgers)[number]
// For each lodger in turn, the house it sleeps in.
export type Rooms = readonly number[]
const [cricket, owl, moth, frog, mole, dormouse, hedgehog] = [0, 1, 2, 3, 4, 5, 6]

// Two houses are neighbours when a string of lanterns joins them.
export const neighbours = houses.map((_, i) =>
  strings.flatMap(({ houses: ends }) =>
    ends.includes(i) ? [ends[0] === i ? ends[1]! : ends[0]!] : [],
  ),
)
export const low = houses.map((h) => 'mast' in h)
export const wet = houses.map((h) => 'spout' in h)
const near = (at: Rooms, a: number, b: number) => neighbours[at[a]!]!.includes(at[b]!)

// What keeps a lodger awake. It either longs for something or minds something.
export type Trouble =
  'height' | 'lamp' | 'glare' | 'water' | 'song' | 'noise' | 'earth' | 'mole' | 'moth' | 'crowd'
export const audience = 3
const habits: [number, Trouble, (at: Rooms) => boolean][] = [
  [cricket, 'crowd', (at) => neighbours[at[cricket]!]!.length >= audience],
  [owl, 'height', (at) => !low[at[owl]!]],
  [moth, 'lamp', (at) => near(at, moth, owl)],
  [frog, 'water', (at) => wet[at[frog]!]!],
  [frog, 'song', (at) => near(at, frog, cricket)],
  [mole, 'earth', (at) => low[at[mole]!]!],
  [mole, 'glare', (at) => !near(at, mole, owl)],
  [dormouse, 'mole', (at) => near(at, dormouse, mole)],
  [hedgehog, 'noise', (at) => !near(at, hedgehog, cricket)],
  [hedgehog, 'moth', (at) => near(at, hedgehog, moth)],
]
export const minds = (trouble: Trouble) => trouble === 'glare' || trouble === 'noise'
export function troubles(at: Rooms) {
  const all = lodgers.map((): Trouble[] => [])
  for (const [who, trouble, content] of habits) if (!content(at)) all[who]!.push(trouble)
  return all
}
export const complete = (at: Rooms) => habits.every(([, , content]) => content(at))

export const initial = (): Rooms => [5, 1, 6, 2, 0, 3, 4]
export function swap(at: Rooms, who: number, house: number): Rooms {
  const other = at.indexOf(house)
  if (other < 0 || !(who in at) || other === who || complete(at)) return at
  const next = at.slice()
  next[other] = at[who]!
  next[who] = house
  return next
}
export const { pack, unpack, valid, solved } = records<Rooms>(
  'ml',
  initial,
  (at) => at.join(''),
  (key) => {
    const at = Array.from(key, Number)
    return at.length === houses.length && houses.every((_, i) => at.includes(i)) ? at : null
  },
  complete,
)
// The moss nursery made way for the lodgers. Its channels say nothing about
// who sleeps where, so an unfinished visit starts afresh.
export const upgrade = (state: string) => (/^mh[\w-]{19}[~!]?$/.test(state) ? '' : state)

const details = objects({
  front: 'Seven windows',
  village: 'Lantern village',
  shop: 'Apothecary interior',
  brook: 'Cascade',
  garden: 'Fern garden',
  perch: 'Upper walk',
  ferry: 'Acorn quay',
  basket: 'Acorn boat',
  bell: 'Mushroom bell',
  bottle: 'Apothecary bottles',
  book: 'Leaf press',
  drawer: 'Medicine drawer',
  lamp: 'Window lamps',
  tree: 'Silver willow',
  door: 'Round door',
  globe: 'Glass cloche',
  leaf: 'Raft leaves',
  can: 'Watering can',
  spores: 'Scarlet canopy',
})
export const title = (name: string) => name[0]!.toUpperCase() + name.slice(1)
const looks: Record<Trouble, string> = {
  height: 'It gazes up at the tallest caps',
  lamp: 'It dreams of a bright lamp',
  glare: 'It shields its eyes from a glaring lamp',
  water: 'Its skin is dry and it dreams of water',
  song: 'It hums and dreams of music',
  noise: 'It holds its ears against the music',
  earth: 'It peers down at the ground and dreams of a molehill',
  mole: 'It dreams of a mole',
  moth: 'It dreams of a moth',
  crowd: '',
}
export function describe(at: Rooms, who: number) {
  const list = troubles(at)[who]!
  const listeners = neighbours[at[who]!]!.length
  return [
    'In the ' + houses[at[who]!]!.name + ' house',
    ...(list.length
      ? list.map((k) => looks[k] || `It plays, but only ${listeners} of ${audience} windows listen`)
      : ['Sound asleep']),
  ].join('. ')
}
export function controls(text: string) {
  const at = unpack(text)
  return [
    ...details,
    ...lodgers.map((name, i) => ({
      id: 'lodger-' + i,
      label: title(name),
      description: describe(at, i) + '.',
    })),
    ...houses.map((house, i) => ({
      id: 'house-' + i,
      label: house.name + ' house',
      description:
        [
          low[i] ? 'Low' : 'High',
          ...(wet[i] ? ['beside running water'] : []),
          'lanterns lead to ' +
            neighbours[i]!.map((j) => houses[j]!.name)
              .join(', ')
              .replace(/, ([^,]*)$/, ' and $1'),
        ].join(', ') + '.',
    })),
  ]
}
