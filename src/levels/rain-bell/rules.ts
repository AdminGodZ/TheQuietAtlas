import { records, objects } from '../../world/isles/state.ts'
import { heading, leaves, rotations, trace } from './flight.ts'
export interface Garden {
  steps: number[]
  running: boolean
}
export const initial = (): Garden => ({ steps: leaves.map(() => 0), running: false })
export const complete = (s: Garden) => s.running && trace(s.steps).caught
export const linked = (i: number) => (i + leaves.length - 1) % leaves.length
export function adjust(s: Garden, i: number, d = 1) {
  if (!Number.isInteger(i) || !leaves[i] || Math.abs(d) !== 1 || complete(s)) return s
  const steps = s.steps.slice()
  const shift = (j: number, n: number) => (steps[j] = (steps[j]! + n + rotations) % rotations)
  shift(i, d)
  shift(linked(i), i === 0 ? d : -d)
  return { ...s, steps }
}
export const release = (s: Garden) => (s.running ? s : { ...s, running: true })
export const { pack, unpack, valid, solved } = records(
  'rb',
  initial,
  (s) => Number(s.running) + s.steps.join(''),
  (v) => {
    if (!/^[01]\d+$/.test(v) || v.length !== leaves.length + 1) return null
    const steps = Array.from(v.slice(1), Number)
    return steps.every((n) => n < rotations) ? { steps, running: v[0] === '1' } : null
  },
  complete,
)
const scenery = objects({
  canopy: 'Orchid crown',
  grove: 'Rain garden',
  fall: 'Curtain falls',
  hatch: 'Frog hollow',
  nectar: 'Sunbird flight',
  ruin: 'Vine temple',
  pool: 'Mirror pool',
  roots: 'Understory',
  shower: 'Rain curtain',
  frog: 'Tree frogs',
  chimes: 'Shell chimes',
  bough: 'Fern grove',
  wings: 'Sunbird',
  light: 'Glow lilies',
})
const compass = ['North', 'Northeast', 'East', 'Southeast', 'South', 'Southwest', 'West', 'Northwest']
export function controls(text: string) {
  const { steps, running } = unpack(text)
  const trail = running ? trace(steps).arcs.map((a) => a.surface) : []
  return [
    ...scenery,
    {
      id: 'bud',
      label: 'Rain bell',
      pressed: running,
      description: running
        ? 'Last echo. ' +
          trail
            .map((i) => (i < 0 ? 'Splash' : i === steps.length ? 'Flower' : 'Leaf ' + (i + 1)))
            .join(', ') +
          '.'
        : 'A pearl hangs beneath the flower.',
    },
    ...steps.flatMap((n, i) => {
      const a = heading(i, n),
        d = compass[(((12 - Math.round((a * 4) / Math.PI)) % 8) + 8) % 8]
      const label = 'Leaf ' + (i + 1)
      const description = 'Low edge faces ' + d + '. Stem winds into ' + (linked(i) + 1) + '.'
      return [
        { id: 'pad-' + i, label, description },
        { id: 'back-' + i, label: label + ' reverse', description },
      ]
    }),
  ]
}
