import { records, objects } from '../../world/isles/state.ts'
import { s, complete, type Setting } from './optics.ts'
const width = s.span[0]!,
  height = s.span[1]!
export const initial = (): Setting[] =>
  s.start.map(([x, y, roll, filter]) => ({ x: x!, y: y!, roll: roll!, filter: filter! }))
const limit = (n: number, extent: number) => Math.max(-extent, Math.min(extent, Math.round(n))) || 0
export function change(state: Setting[], i: number, dx = 0, dy = 0, angle = 0, filterStep = 0) {
  const a = state[i]
  if (!a || ![dx, dy, angle, filterStep].every(Number.isFinite)) return state
  const x = limit(a.x + dx, width),
    y = limit(a.y + dy, height)
  const roll = (((a.roll + Math.round(angle)) % s.stops) + s.stops) % s.stops
  const count = s.colors.length + 1
  const filter = ((((a.filter + 1 + Math.round(filterStep)) % count) + count) % count) - 1
  if (filter === a.filter && x === a.x && y === a.y && roll === a.roll) return state
  const result = state.slice()
  result[i] = { x, y, roll, filter }
  return result
}
const symbol = (a: Setting) =>
  [a.x + width, a.y + height, a.roll, a.filter + 1].map((n) => n.toString(16)).join('')
export const { pack, unpack, valid, solved } = records(
  'ea',
  initial,
  (v) => v.map(symbol).join(''),
  (k) => {
    if (k.length !== s.arcs.length * 4 || !/^[\da-f]+$/.test(k)) return null
    const values = Array.from(k, (c) => parseInt(c, 16))
    const v = Array.from({ length: s.arcs.length }, (_, i) => ({
      x: values[4 * i]! - width,
      y: values[4 * i + 1]! - height,
      roll: values[4 * i + 2]!,
      filter: values[4 * i + 3]! - 1,
    }))
    return v.every(
      (a) =>
        Math.abs(a.x) <= width &&
        Math.abs(a.y) <= height &&
        a.roll < s.stops &&
        a.filter < s.colors.length,
    )
      ? v
      : null
  },
  complete,
)
export const names = ['Northwest', 'Northeast', 'Southwest', 'Southeast']
export const cuts = ['Sky blue circle', 'Coral triangle', 'Violet diamond', 'Gold star']
const details = objects({
  crater: 'Kiln',
  ledge: 'Cliff path',
  archive: 'Vault',
  crystal: 'Crystal cave',
  workshop: 'Glass studio',
  stream: 'Lava falls',
  lookout: 'Lookout',
  dragon: 'Bronze dragon',
  breath: 'Fire bowl',
  wheel: 'Vent wheel',
  cart: 'Ore cart',
  geode: 'Geodes',
  newt: 'Salamanders',
  tail: 'Tail fan',
  tool: 'Blowpipe',
  cabinet: 'Display case',
  lamp: 'Workshop lamps',
  wind: 'Chimney vane',
  glass: 'Cut glass',
  book: 'Pattern book',
  tongs: 'Tongs',
  bell: 'Forge bell',
  ember: 'Banks of fireweed',
})
export function controls(text: string) {
  return [
    ...details.map((k) =>
      k.id === 'book'
        ? {
            ...k,
            description:
              'Four wings with a sky blue circle at upper left, a coral triangle at upper right, a violet diamond at lower left and a gold star at lower right.',
          }
        : k,
    ),
    ...unpack(text).flatMap(({ x, y, filter, roll }, i) => {
      const label = names[i] + ' lantern'
      const description =
        (cuts[filter] ?? 'Closed') +
        '. Column ' +
        (x + width + 1) +
        ', row ' +
        (height - y + 1) +
        ', setting ' +
        (roll + 1)
      return [
        { id: 'switch-' + i, label, description },
        ...['spin', 'left', 'right', 'up', 'down'].map((k) => ({
          id: k + '-' + i,
          label: label + ' ' + k,
          description,
        })),
      ]
    }),
  ]
}
