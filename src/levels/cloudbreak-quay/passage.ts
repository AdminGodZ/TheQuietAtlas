import { Vector3 } from 'three'
import { glide, phase } from '../../world/isles/travel.ts'
import { airX, bit, crew, pierX, portOf, type Journey } from './rules.ts'
import layout from './layout.json' with { type: 'json' }
const { ship, stations: d } = layout
export const mooring = (side: number) => new Vector3(airX(side), ship.deck, ship.z)
export const post = (side: number, i: number) => new Vector3(pierX(i, side), d.y + d.rise[i]!, d.z)
export function duration(a: Journey, b: Journey) {
  if (a.flights.length === b.flights.length)
    return a.seats.every((i) => i >= 0) && b.seats.every((i) => i < 0) ? 1.362 : 0.851
  return (a.flights.length < b.flights.length ? 4.152 : 3.019) + 0.176 * portOf(a).cost
}
const place = (state: Journey, i: number) => {
  const j = state.seats.indexOf(i)
  const side = Number(!!(portOf(state).east & bit(i)))
  return j < 0 ? post(side, i) : mooring(side).add(new Vector3(ship.seats[j], 0.059, ship.rackZ))
}
export function crossing(a: Journey, b: Journey, u: number) {
  const from = portOf(a),
    to = portOf(b)
  const flying = from.side !== to.side
  const reverse = a.flights.length > b.flights.length
  const group = reverse ? crew(a.flights.at(-1)!) : a.seats
  const carried = reverse ? { ...b, seats: [group[0] ?? -1, group[1] ?? -1] } : a
  const slide = flying ? phase(u, reverse ? 0.287 : 0, reverse ? 0.713 : 0.614) : 0
  const shipAt = mooring(from.side).lerp(mooring(to.side), slide)
  const rise = 0.713 * Math.sin(slide * Math.PI)
  shipAt.y += rise
  const hare = (i: number) => {
    const seat = carried.seats.indexOf(i)
    const onboard = flying && seat >= 0
    const start = place(a, i),
      end = place(b, i)
    let destination = end
    let beat = 0,
      suspended = b.seats.includes(i) ? 1 : 0
    if (onboard || (!flying && !start.equals(end))) {
      const loading = reverse && u < 0.5
      const both = a.seats.every((k) => k >= 0) && b.seats.every((k) => k < 0)
      const entry = reverse ? 0.287 : 0.386
      const exit = 1 - entry
      const wave = (t: number) => phase(t, entry * 0.5 * seat, entry * 0.5 * (seat + 1))
      const f = onboard
        ? loading
          ? wave(u)
          : 1 - wave(u - exit)
        : b.seats.includes(i)
          ? u
          : both
            ? 1 - phase(u, 0.5 * seat, 0.5 * (seat + 1))
            : 1 - u
      const berth = onboard
        ? shipAt.clone().add(new Vector3(ship.seats[seat], 0.059, ship.rackZ))
        : b.seats.includes(i)
          ? end
          : start
      const ground = onboard ? (loading ? start : end) : b.seats.includes(i) ? start : end
      const c = glide(f)
      const x = phase(f, 0.142, 0.829)
      const z = ground.z + (berth.z - ground.z) * c
      destination = new Vector3(
        ground.x + (berth.x - ground.x) * x,
        ground.y + (berth.y - ground.y) * c + Math.sin(Math.PI * c) * 1.22,
        z + 2.271 * Math.sin(Math.PI * f),
      )
      beat = Math.sin(Math.PI * f)
      suspended = c
    }
    return { destination, beat, suspended }
  }
  return { shipAt, hare }
}
