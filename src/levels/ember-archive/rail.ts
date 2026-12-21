import { Physics, box, position, turn, vec, zAxis } from '../../physics/world.ts'
import { g, clamp, step } from '../../world/motion.ts'
import site from './layout.json' with { type: 'json' }
const s = site.lift
export const rail = vec(Math.cos(s.angle), Math.sin(s.angle), 0)
const slope = turn(zAxis, s.angle)
const origin = vec().fromArray(s.at)
export const point = (d: number) => origin.clone().addScaledVector(rail, d)
export function tram(p: Physics) {
  const body = p.body('lift', point(0).toArray(), undefined, 0.127, 0.41, false)
  p.shape(
    'tram',
    body,
    box(2.187, 0.771, 1.286, 0.036).setMass(s.mass),
    vec(0, 0.514, 0).applyQuaternion(slope).toArray(),
    slope,
  )
  p.slide(body, rail, s.span)
  const distance = () => clamp(position(body).sub(origin).dot(rail), 0, s.span)
  let up = false
  function reset() {
    up = false
    body.setTranslation(point(0), true)
    body.setLinvel(vec(), true)
    body.setAngvel(vec(), true)
  }
  return {
    body,
    distance,
    reset,
    get hauling() {
      return up
    },
    toggle(instant = false) {
      up = !up
      if (instant) {
        body.setTranslation(point(up ? s.span : 0), true)
        body.setLinvel(vec(), true)
      }
    },
    tick() {
      // A cable only pulls up the incline. When released, gravity returns
      // the carriage with a speed governor and a progressively applied brake.
      const speed = rail.dot(body.linvel())
      const d = distance()
      if (p.held !== body) {
        const remaining = up ? s.span - d : d
        const target =
          (up ? 1 : -1) * Math.min(1.641, Math.sqrt(2 * 1.106 * remaining), remaining * 4.216)
        const pull = clamp(5.4 * (target - speed) + g * rail.y, 0, 4.739)
        body.applyImpulse(rail.clone().multiplyScalar(pull * s.mass * step), true)
      }
    },
  }
}
