import config from './layout.json' with { type: 'json' }
import { records, objects } from '../../world/isles/state.ts'

export const { nodes, spacing } = config.field
export const axial = [
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
  [1, -1],
] as const
export const neighbours = nodes.map(({ x, y }) =>
  axial.map(([dx, dy]) => nodes.findIndex((n) => n.x === x + dx && n.y === y + dy)),
)
export const center = (i: number): [number, number, number] => {
  const { x, y } = nodes[i]!
  return [(x + y * 0.5) * spacing, y * spacing * Math.sqrt(0.75), 0]
}
export const initial = () => nodes.map((node) => node.ports)
export const rotatable = (i: number) => !!nodes[i] && !nodes[i]!.source
export function rotate(mask: number, steps: number) {
  const d = ((steps % 6) + 6) % 6
  return ((mask << d) | (mask >> (6 - d))) & 63
}
export function adjust(cells: readonly number[], i: number, steps: number) {
  const next = cells.slice()
  if (rotatable(i)) next[i] = rotate(next[i]!, steps)
  return next
}
export function trace(cells: readonly number[]) {
  const power = nodes.map(() => 0 as number)
  const distance = nodes.map(() => Infinity as number)
  let leaks = 0
  const queue: number[] = []
  nodes.forEach((n, i) => {
    if (n.source) {
      queue.push(i)
      power[i] = n.source
      distance[i] = 0
    }
    neighbours[i]!.forEach((o, d) => {
      if (cells[i]! & (1 << d) && (o < 0 || !(cells[o]! & (1 << ((d + 3) % 6))))) leaks++
    })
  })
  for (const k of queue) {
    const row = neighbours[k]!
    for (let d = 0; d < 6; d++) {
      const j = row[d]!
      if (j < 0 || !(cells[k]! & (1 << d)) || !(cells[j]! & (1 << ((d + 3) % 6)))) continue
      const color = power[k]! | power[j]!
      if (color === power[j]) continue
      distance[j] = Math.min(distance[j]!, 1 + distance[k]!)
      power[j] = color
      queue.push(j)
    }
  }
  const fed = nodes.map(({ goal }, i) => !!goal && power[i] === goal)
  const complete =
    !leaks && nodes.every((n, i) => power[i] !== 0 && power[i] !== 3 && (!n.goal || fed[i]))
  return { power, distance, leaks, fed, complete }
}
const alphabet = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
const possible = nodes.map((n, i) => [
  ...new Set(Array.from({ length: rotatable(i) ? 6 : 1 }, (_, k) => rotate(n.ports, k))),
])
export const { pack, valid, solved, unpack } = records(
  'mh',
  initial,
  (v) => v.map((n) => alphabet[n]).join(''),
  (s) => {
    if (s.length !== nodes.length) return null
    const v = Array.from(s, (c) => alphabet.indexOf(c))
    return v.every((n, i) => possible[i]!.includes(n)) ? v : null
  },
  (v) => trace(v).complete,
)
const details = objects({
  village: 'Lantern village',
  shop: 'Apothecary interior',
  brook: 'Cascade',
  hollow: 'Under the cap',
  nursery: 'Moss nursery',
  perch: 'Upper walk',
  ferry: 'Acorn quay',
  mouse: 'Field mice',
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
  roots: 'Old roots',
  moth: 'Luna moth',
  spores: 'Scarlet canopy',
})
const dir = ['east', 'northeast', 'northwest', 'west', 'southwest', 'southeast']
export function controls(s: string) {
  const v = unpack(s),
    { power } = trace(v)
  return [
    ...details,
    ...nodes.map((n, i) => ({
      id: 'bed-' + i,
      label: 'Rosette ' + (i + 1),
      description: [
        n.source
          ? 'Fixed ' + (n.source === 1 ? 'sun' : 'star')
          : n.goal
            ? n.goal === 1
              ? 'Sun bud'
              : 'Star bud'
            : 'Vine',
        dir.filter((_, d) => v[i]! & (1 << d)).join(', '),
        ['dark', 'amber', 'turquoise', 'both'][power[i]!],
      ].join('. '),
    })),
  ]
}
