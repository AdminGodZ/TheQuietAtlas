import { clamp, g } from '../../world/motion.ts'
import layout from './layout.json' with { type: 'json' }
import { pressures } from './rules.ts'
const { span, unit, mass, volume, density, inertia, stiffness, rest } = layout.cast
export const tick = (unit * g) / (2 * stiffness)
export const datum = (load: number) => tick * (rest - load)
const free = ((density * volume - mass - rest * unit) * g) / (2 * stiffness)
export const equilibrium = (a: number[]) => {
  const l = datum(a[0]!),
    r = datum(a[1]!)
  return { rise: (l + r) * 0.5, tilt: Math.asin((r - l) / (2 * span)) }
}
// A fully submerged, sealed displacement hull, guided vertically at its
// midpoint. The two spring guides run on sliding shoes below the outriggers.
// Solve the coupled heave/roll mass matrix about the guide. The centre of
// mass moves as the pump routes ballast, so the off-diagonal terms matter.
export class Cradle {
  rise = 0
  tilt = 0
  vy = 0
  omega = 0
  readonly index: number
  constructor(index: number) {
    this.index = index
  }
  rest(load: number[]) {
    const { rise, tilt } = equilibrium(pressures(load, this.index))
    this.rise = rise
    this.tilt = tilt
    this.vy = this.omega = 0
  }
  position(sign: number) {
    return this.rise + sign * span * Math.sin(this.tilt)
  }
  advance(dt: number, w: number[]) {
    const i = 3 * this.index,
      l = w[i]! * unit,
      c = w[i + 1]! * unit,
      r = w[i + 2]! * unit
    const m = mass + l + c + r
    const cross = (r - l) * span * Math.cos(this.tilt)
    const I = inertia + (r + l) * span ** 2
    const half = span * Math.cos(this.tilt)
    const spring = (d: number) => stiffness * (this.position(d) + free)
    const left = spring(-1),
      right = spring(1)
    const drag = 1.71 * Math.sqrt(m * stiffness * 2)
    const damping = 1.657 * Math.sqrt(I * 2 * stiffness * half ** 2)
    const vertical =
      (density * volume - m) * g -
      left -
      right -
      drag * this.vy +
      (r - l) * span * Math.sin(this.tilt) * this.omega ** 2
    const moment = (left - right) * half - cross * g - damping * this.omega
    const determinant = m * I - cross * cross
    this.vy += (dt * (I * vertical - cross * moment)) / determinant
    this.omega += (dt * (m * moment - cross * vertical)) / determinant
    this.rise += dt * this.vy
    this.tilt = clamp(this.tilt + dt * this.omega, -1.011, 1.011)
  }
  settled(w: number[]) {
    const e = equilibrium(pressures(w, this.index))
    return (
      Math.abs(this.rise - e.rise) < 0.006 &&
      Math.abs(this.tilt - e.tilt) < 0.003 &&
      Math.abs(this.omega) + Math.abs(this.vy) < 0.027
    )
  }
}
