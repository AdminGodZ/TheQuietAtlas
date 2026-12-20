import layout from './layout.json' with { type: 'json' }

// The same engraved faces are used on the reader and the scenery. The state
// is an arrangement of the physical pieces, never a count of correct moves.
export const original = 'UFFDUUUDFD'
export type Face = 'U' | 'F' | 'D'
export const travel = { U: 1, F: 0, D: -1 } as const
const facets = { U: 'Rising', F: 'Level', D: 'Falling' } as const
const { stage } = layout
export const tracks = original.length
const series = Array.from(original).sort().join('')
const isOrder = (s: string) => s.length === tracks && [...s].sort().join('') === series
export const commands = (s: string) => (s ? s.slice(1, 1 + tracks) : original)

export function exchange(order: string, i: number, j: number) {
  if (i === j || !(Number.isInteger(i) && Number.isInteger(j) && order[i] && order[j])) return order
  const lace = Array.from(order)
  lace[i] = order[j]!
  lace[j] = order[i]!
  return lace.join('')
}

export function trace(order: string) {
  let lane = stage.rest
  const heights = [lane]
  let lights = 0
  let stop = -1
  for (let i = 0; i < order.length; i++) {
    const next = lane + travel[order[i] as Face]
    heights.push(next)
    if (next < stage.low[i + 1]! || next > stage.high[i + 1]!) {
      stop = i
      break
    }
    const ring = stage.wreaths.findIndex(([x, y]) => x === i + 1 && y === next)
    if (ring !== -1) lights |= 1 << ring
    lane = next
  }
  const home = stop < 0 && heights.length === stage.low.length && lane === stage.perch
  return { heights, lights, stop, home, complete: home && lights === (1 << stage.wreaths.length) - 1 }
}

// The last marker distinguishes a score ready to rehearse from an actual
// performance. A reload during the final curtain resumes the coda.
export function pack(order: string, played = false, done = false) {
  if (order === original && !played) return ''
  return 'v' + order + (played ? (done ? '!' : '~') : '')
}
export function valid(state: string) {
  const order = commands(state)
  return (
    state.startsWith('v') &&
    isOrder(order) &&
    (state.length === tracks + 1 ||
      (state.length === tracks + 2 && ['~', '!'].includes(state.at(-1)!) && trace(order).complete))
  )
}
export const solved = (state: string) => state.endsWith('!') && valid(state)

const scenery = [
  ['stage', 'Look at the stage'],
  ['back', 'Explore backstage'],
  ['quay', 'Visit the landing'],
  ['loft', 'Climb to the catwalk'],
  ['wheel', 'Go to the paddle wheel'],
  ['salon', 'Enter the music room'],
  ['call', 'Call bell'],
  ['run', 'Backstage crank'],
  ['reset-rail', 'Brass return handle'],
  ['curtain', 'Velvet drapes'],
  ['flats', 'Painted scenery'],
  ['sun', 'Gilded mask'],
  ['paddle', 'Paddle wheel'],
  ['otter', 'River otters'],
  ['keys', 'Piano keys'],
  ['bell', 'Tower bell'],
  ['drawer', 'Prop drawer'],
  ['fan', 'Hand fan'],
  ['press', 'Ticket press'],
  ['canopy', 'Flowering vines'],
  ['wind', 'Silk pennants'],
  ['cabinet', 'Cabinet doors'],
  ['house', 'House lights'],
  ['float-0', 'Floating lantern'],
] as const
export function controls(state: string) {
  const order = commands(state)
  return [
    ...scenery.map(([id, label]) => ({ id, label })),
    ...Array.from(order, (v, k) => ({
      id: 'block-' + k,
      label: 'Carving ' + (k + 1),
      description: facets[v as Face] + ' flight',
    })),
  ]
}
