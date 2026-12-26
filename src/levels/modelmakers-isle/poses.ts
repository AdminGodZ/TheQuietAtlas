import * as T from 'three'
import layout from './layout.json'
import { deeper, times } from './heart'
import {
  biscuit,
  candle,
  gap,
  garden,
  giant,
  glass,
  gull,
  harbour,
  key,
  lock,
  pier,
  pump,
  ruler,
  shut,
  spent,
  stove,
  teapot,
  tower,
  well,
  type Desk,
} from './rules'

export type Pose = { at: T.Vector3; turn: T.Quaternion }
type Spot = readonly number[]
const { places } = layout
const benches = places.bench as unknown as Spot[]
const pose = ([x, y, z]: Spot, yaw = 0, pitch = 0, roll = 0): Pose => ({
  at: new T.Vector3(x, y, z),
  turn: new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, roll, 'YXZ')),
})

// What a flat thing needs below its middle.
const thick = 0.036
/** A little askew, as things are when somebody has just put them down. */
const casual = [0.4, -0.05, -0.5, 0.3, 0.7, 0.03]

export const hinge = { left: new T.Vector3(-3.79, 0, -1.148), right: new T.Vector3(-2.25, 0, -1.148) }
/** How far the doors of the cabinet stand open once the key has turned. */
export const ajar = 1.75

// Where a giant stands on the island. Its small self stands at the same spot of
// the model, seven times smaller and nearer.
function outdoors(thing: number, place: number): Pose {
  const flat = thing === key ? thick * times : 0.01
  const [x, y, z] = places[placeKeys[place - well]!] as [number, number, number]
  if (place === well) {
    if (thing === glass) return pose([x, y - 0.02, z], 0.2)
    // Only the glass is wide enough to stand over the well.
    return pose([-0.05, 1.98 + flat, -3.7], thing === teapot ? 0.6 : 1.3)
  }
  if (place === garden) {
    // The beds slope towards the sun, and things follow the ground.
    if (thing === key) return pose([x, y + flat + 0.02, z], -0.12, 0.09)
    if (thing === ruler) return pose([x, y + flat, z], -0.2, 0.09)
    return pose([x, y - 0.03, z], thing === teapot ? 0.35 : 0)
  }
  // The spout reaches out over the dock.
  if (place === harbour)
    return pose([x, y + flat, z - (thing === ruler ? 0.1 : 0)], thing === teapot ? -1.2 : 0.12)
  if (place === tower) return pose([x, y + 0.016 + flat, z], [0, 0.5, 0.9, 0, 0, 0.3][thing])
  if (thing === ruler) return pose([x - 0.1, y - 0.005, z], 0.142)
  // Only the ruler reaches across. Everything else sits askew on the edges of
  // the cleft or sticks in it.
  if (thing === glass) return pose([11.5, 2.03, -2.8], 0, 0.06, -0.06)
  if (thing === key) return pose([12.6, 2.2, -2.4], 0.3, 0, 1.25)
  if (thing === teapot) return pose([12.2, 1.8, -2.7], -0.3, 0.05, 0.1)
  if (thing === candle) return pose([11.7, 1.87, -3.4])
  return pose([12.3, 1.12, -3.4], 0, 0, 1.1)
}

function indoors(thing: number, place: number): Pose {
  const lying = thing === key ? thick : 0
  if (place === shut)
    return thing === teapot
      ? pose([-3.4, 2.888, -1.52], -0.5)
      : // The biscuit leans against the back of the cabinet, like a plate.
        pose([-2.64, 3.075, -1.66], 0, 1.28)
  if (place === lock || place === spent) return turned(1)
  if (place === pump)
    return pose([places.pump[0]!, 2.408 + lying, places.pump[2]! + 0.02], thing === teapot ? -0.5 : 0.3)
  if (place === stove)
    return pose([places.stove[0]!, places.stove[1]! + 0.004 + lying, places.stove[2]!], 0.3)
  if (place === pier) return pose([places.pier[0]!, places.pier[1]! + lying, places.pier[2]!], 0.5)
  const [x, y, z] = benches[thing] as [number, number, number]
  return pose([x, y + 0.002 + lying, z], casual[thing])
}

/** The key in its lock while the right door stands open by "swing". */
export function turned(swing: number): Pose {
  const p = pose([places.lock[0]!, places.lock[1]!, -0.9], Math.PI / 2)
  p.turn.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2))
  const open = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), swing * ajar)
  p.at.sub(hinge.right).applyQuaternion(open).add(hinge.right)
  p.turn.premultiply(open)
  return p
}

/** The pose of the thing one could take in the hand, and which copies exist. */
export function placed(s: Desk, thing: number) {
  const place = s.at[thing]!
  // The glass goes wherever the candle under it goes.
  const guest = thing === glass && s.covered ? candle : thing
  const p = giant(place) ? outdoors(guest, place) : indoors(guest, place)
  if (giant(place)) deeper(p.at)
  return { ...p, levels: giant(place) ? [-1, 0, 1, 2] : [0, 1, 2] }
}

/** A ring of light around a place: its middle on the island and its radius. */
export function around(thing: number, place: number): [number, number, number, number] {
  const wide = { [well]: 2.15, [garden]: 2.1, [harbour]: 1.6, [tower]: 1.7, [gap]: 1.75 }[place]
  if (wide) {
    const [x, y, z] = places[placeKeys[place - well]!] as [number, number, number]
    return [x, y, z, wide]
  }
  if (place === lock) return [places.lock[0]!, places.lock[1]!, places.lock[2]! - 0.08, 0.2]
  const { at } = indoors(thing, place)
  return [at.x, at.y, at.z, place === stove ? 0.27 : 0.31]
}
const placeKeys = ['well', 'garden', 'harbour', 'tower', 'gap'] as const

/** Half the length and width of a thing from above and the radius of its corners, as a giant. */
export const footprint: readonly (readonly [number, number, number])[] = [
  [1.9, 1.9, 1.9],
  [2.5, 0.85, 0.5],
  [1.9, 1.4, 1.35],
  [0.85, 0.85, 0.85],
  [1.2, 1.2, 1.2],
  [2.8, 0.55, 0.1],
]

export function perch(s: Desk): Pose {
  if (gull(s)) return pose([15.4, layout.tower.top + 0.12, -3.8], -0.95)
  if (s.at[biscuit] === pier) return pose(layout.gull.pier, -2.55)
  // Somebody has taken the tower, so it sits on the last post of the pier.
  return pose([4.545, 1.832, 7.33], 0.6)
}
