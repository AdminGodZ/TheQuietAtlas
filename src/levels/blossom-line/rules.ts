import { docked, massOf, positionFor } from './mechanics'

export const pack = (value: number, arrived = false) => 'b' + value + (arrived ? 'a' : '')
export const unpack = (state: string) => Number(state[1] ?? 0)
export function valid(state: string) {
  return (
    /^b[0-7]a?$/.test(state) && (!state.endsWith('a') || docked(positionFor(massOf(unpack(state)))))
  )
}
export const solved = (state: string) => state.endsWith('a') && valid(state)

const cases = ['Sage case', 'Saffron case', 'Claret case']
const details = [
  ['tram', 'Look inside the tram'],
  ['station', 'Look inside the station'],
  ['passage', 'Look beneath the viaduct'],
  ['platform', 'View the platform'],
  ['mill', 'Mill race'],
  ['rotor', 'Waterwheel'],
  ['jetty', 'Jetty'],
  ['boat', 'Moored wherry'],
  ['sleeper', 'Rooftop garden'],
  ['doors', 'Carriage doors'],
  ['bell', 'Platform bell'],
  ['whistle', 'Tram gong'],
  ['light', 'Cab lights'],
  ['dial', 'Driver’s controller'],
  ['blind', 'Destination drum'],
  ['phone', 'Rotary phone'],
  ['ledger', 'Ledger'],
  ['time', 'Station clock'],
  ['signal', 'Signal arm'],
  ['drawer', 'Ticket drawer'],
  ['tree', 'Shake the blossom branches'],
  ['panda', 'Red panda'],
  ['cub', 'Red panda cub'],
  ['gate', 'Gate'],
  ['flywheel', 'Pulley'],
  ['handle', 'Leather straps'],
  ['chime', 'Glass wind bell'],
  ['lamp', 'Service lamp'],
  ['valve', 'Sluice wheel'],
  ['collector', 'Collector bow'],
].map(([id, label]) => ({ id: id!, label: label! }))

export const controls = (state: string) => [
  ...cases.map((label, i) => ({ id: 'case-' + i, label, pressed: !!(unpack(state) & (1 << i)) })),
  ...details,
]
