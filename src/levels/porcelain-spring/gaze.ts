import { Vector3 } from 'three'
import type { Framing } from '../../game/types'
import { opening } from './tour.ts'
import site from './layout.json' with { type: 'json' }

// Every painting was made from one spot. All three spots lie on the sphere that
// the camera follows when somebody turns the whole island, so no zoom is needed.
export const reach = opening.distance!
export const middle = new Vector3(...opening.target)
export const spots = site.paintings.map(({ yaw, pitch }): Framing => ({ ...opening, yaw, pitch }))
export const eyes = spots.map(({ yaw, pitch }) =>
  new Vector3().setFromSphericalCoords(reach, Math.PI / 2 - pitch, yaw).add(middle),
)

// How far the strokes drift apart as seen from somewhere else, as an angle.
// A step to the side tears them apart. A step closer hardly does.
const step = new Vector3()
export function drift(eye: Vector3, painting: number) {
  const spot = eyes[painting]
  if (!spot) return Infinity
  step.copy(eye).sub(spot)
  const along = (step.dot(spot) - step.dot(middle)) / reach
  const aside = Math.sqrt(Math.max(0, step.lengthSq() - along * along))
  return Math.atan(Math.hypot(aside, 0.28 * along) / reach)
}
// Near enough for the picture to come together, and to notice that it might.
export const exact = 0.047
export const close = 0.21
