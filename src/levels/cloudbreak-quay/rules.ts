import { objects, records } from '../../world/isles/state.ts'
import site from './layout.json' with { type: 'json' }
const { stations: d, ship } = site
export const costs = d.times
export const total = d.budget
export const pilots = costs[0]!.length
export type Journey = { flights: number[]; seats: number[] }
export const initial = (): Journey => ({ flights: [], seats: [-1, -1] })
export const bit = (i: number) => 1 << i
export const port = (side: number) => (side ? 1 : -1)
export const pierX = (i: number, side: number) => port(side) * (d.span + (i - 2) * d.spacing)
export const airX = (side: number) => port(side) * ship.berth
export const crew = (mask: number) =>
  Array.from({ length: pilots }, (_, i) => i).filter((i) => mask & bit(i))
const seatsMask = (seats: number[]) => seats.reduce((flags, i) => (i < 0 ? flags : flags | bit(i)), 0)
export function fare(mask: number, side: number) {
  return Math.max(0, ...crew(mask).map((i) => costs[side]![i]!))
}
export const time = (flights: number[]) => flights.reduce((n, m, j) => n + fare(m, j % 2), 0)
export function portOf(state: Journey) {
  const east = state.flights.reduce((a, m) => a ^ m, 0)
  const side = state.flights.length % 2,
    mask = seatsMask(state.seats)
  return { side, east, mask, cost: fare(mask, side), remaining: total - time(state.flights) }
}
const all = bit(pilots) - 1
export const complete = (state: Journey) => portOf(state).east === all
export function board(state: Journey, i: number) {
  const { side, east } = portOf(state)
  if (
    !Number.isInteger(i) ||
    i < 0 ||
    i >= pilots ||
    Number(!!(east & bit(i))) !== side ||
    complete(state)
  )
    return state
  const seats = state.seats.slice(),
    at = seats.indexOf(i),
    free = seats.indexOf(-1)
  if (at >= 0) seats[at] = -1
  else if (free >= 0) seats[free] = i
  else return state
  return { ...state, seats }
}
export function depart(state: Journey) {
  const { mask, cost, remaining } = portOf(state)
  if (!mask || cost > remaining || complete(state)) return state
  return { flights: [...state.flights, mask], seats: [-1, -1] }
}
export function rewind(state: Journey) {
  if (complete(state)) return state
  if (state.seats.some((i) => i >= 0)) return { ...state, seats: [-1, -1] }
  if (!state.flights.length) return state
  return { flights: state.flights.slice(0, -1), seats: [-1, -1] }
}
export const { pack, unpack, valid, solved } = records(
  'cq',
  initial,
  (s) => s.seats.map((i) => i + 1).join('') + s.flights.map((n) => n.toString(32)).join(''),
  (code) => {
    if (!/^[0-5]{2}[1-9a-v]*$/.test(code) || code.length > total + 2) return null
    let state = initial()
    for (const c of code.slice(2)) {
      const group = crew(parseInt(c, 32))
      if (group.length > 2) return null
      for (const j of group) {
        const next = board(state, j)
        if (next === state) return null
        state = next
      }
      const next = depart(state)
      if (next === state) return null
      state = next
    }
    const seats = Array.from(code.slice(0, 2), (c) => Number(c) - 1)
    if (seats[0] !== -1 && seats[0] === seats[1]) return null
    if (!seats.every((i) => i < 0 || board(state, i) !== state)) return null
    return { ...state, seats }
  },
  complete,
)
const scenery = objects({
  aerie: 'High harbour',
  west: 'Cliff station',
  east: 'Dawn lodge',
  envelope: 'Canopy',
  cabin: 'Pilot house',
  ridge: 'Wind ridge',
  valley: 'Low bridge',
  screw: 'Airscrew',
  rudder: 'Tail fin',
  vane: 'Weathercock',
  rotor: 'Windmill',
  leaf: 'Meadow',
  flight: 'Swifts',
  lamp: 'Station lamps',
  door: 'Cabin shutter',
  log: 'Pilot log',
  compass: 'Compass',
  drawer: 'Map drawer',
  pennant: 'Signal flags',
})
const names = ['Rose', 'Lagoon', 'Dandelion', 'Plum', 'Fern']
export function controls(text: string) {
  const state = unpack(text),
    { remaining, cost, side, east } = portOf(state)
  return [
    ...scenery,
    ...names.map((name, i) => ({
      id: 'hare-' + i,
      label: name + ' courier',
      pressed: state.seats.includes(i),
      description:
        (east & bit(i) ? 'East' : 'West') +
        ' pier. West badge ' +
        costs[0]![i] +
        '. East badge ' +
        costs[1]![i] +
        '.',
    })),
    {
      id: 'gong',
      label: 'Ship bell',
      description:
        (side ? 'East' : 'West') +
        ' mooring. ' +
        remaining +
        ' divisions on the clock. ' +
        cost +
        ' lit.',
    },
    { id: 'rewind', label: 'Return wheel', description: state.flights.length + ' passages.' },
  ]
}
