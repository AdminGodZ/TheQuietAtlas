import dimensions from './layout.json' with { type: 'json' }
import { Pivot, clamp, g, step } from '../../world/motion.ts'
import { detents, aligned, start, stroke, wrap } from './rules.ts'

// Euler–Bernoulli fundamental of a rectangular cantilever, fixed at one
// end. The four brass tongues share a thickness, alloy and width.
const modulus = 100e9,
  density = 8530,
  thickness = 0.014
const bending =
  ((1.875104068711961 ** 2 / (2 * Math.PI)) * Math.sqrt(modulus / density) * thickness) /
  Math.sqrt(12)
export const lengths = [0.162383, 0.13266, 0.144667, 0.114822]
export const pitch = (i: number) => bending / lengths[i]! ** 2
export const interval = 0.684
export const keyThrow = dimensions.palm.throw

// The bar response is sampled analytically, not stepped at the much slower
// simulation rate. Damping and eigenfrequency also drive its audio modes.
export function vibration(key: number, age: number) {
  if (age < 0 || age > 2.5) return 0
  return 0.00375 * Math.sin(2 * Math.PI * pitch(key) * age) * Math.exp(-3.45 * age)
}
// Physical clicks move the indices by one detent. Angles are unwrapped
// until the last spring settles, including when a wheel crosses north.
export class Carillon {
  settings: number[] = Array.from(start)
  readonly fingers = start.map(() => new Pivot(0, 16, 172, keyThrow, 0))
  readonly dials = start.map((index) => {
    const dial = new Pivot(0, 24, 161, Infinity)
    dial.stop(index)
    return dial
  })
  age = [5, 5, 5, 5]
  won = false
  time = 0
  readonly bell = new Pivot(0.346, 0.83, 0, 0.82)
  reset(settings: readonly number[] = start) {
    this.settings = settings.slice()
    this.won = aligned(settings)
    this.age.fill(5)
    this.time = 0
    this.bell.stop()
    this.fingers.forEach((p) => p.stop())
    this.dials.forEach((p, i) => p.stop(settings[i]!))
  }
  push(key: number, still: boolean, dir: 1 | -1 = 1) {
    if (this.won || !Number.isInteger(key) || !this.fingers[key]) return false
    this.settings = stroke(this.settings, key, dir)
    this.age[key] = 0
    this.fingers[key]!.push(3.2)
    this.bell.push(0.29 * dir * (key - 1.5))
    this.dials[key]!.target += dir
    const next = this.dials[key + 1]
    if (next) next.target -= dir
    this.won = aligned(this.settings)
    if (still) this.settle()
    return true
  }
  clear() {
    if (this.won) return
    this.settings = Array.from(start)
    this.dials.forEach((p, i) => {
      const delta = wrap(start[i]! - p.target)
      p.target += delta > detents / 2 ? delta - detents : delta
    })
  }
  settle() {
    this.fingers.forEach((p) => p.stop())
    this.dials.forEach((p) => p.stop(p.target))
    this.age.fill(5)
    this.bell.stop()
    if (this.won) this.time = 6.5
  }
  tick(dt: number) {
    this.bell.advance(dt)
    this.fingers.forEach((p, i) => {
      this.age[i] = this.age[i]! + dt
      p.advance(dt)
      this.dials[i]!.advance(dt)
    })
    if (this.won) this.time += dt
  }
}

// The crane lamp is a damped pendulum mounted on a second freely
// swinging member of the suspension bridge. Angles are measured from vertical.
export class Suspension {
  a = 0.17
  b = -0.106
  va = 0
  vb = 0
  readonly l1 = 1.54
  readonly l2 = 0.732
  readonly m1 = 18
  readonly m2 = 1.63
  get energy() {
    const { l1, l2, m1, m2, a, b, va, vb } = this
    return (
      (m1 + m2) * (0.5 * (va * l1) ** 2 + g * l1 * (1 - Math.cos(a))) +
      m2 * (0.5 * (vb * l2) ** 2 + g * l2 * (1 - Math.cos(b)) + l1 * l2 * va * vb * Math.cos(a - b))
    )
  }
  reset() {
    this.a = this.b = this.va = this.vb = 0
  }
  push(outer: boolean, dv: number) {
    if (outer) this.vb = clamp(this.vb + dv, -1.39, 1.39)
    else this.va = clamp(this.va + dv, -0.913, 0.913)
  }
  advance(dt: number) {
    const { a, b, va, vb, l1, l2, m1, m2 } = this
    // Solve the 2×2 angular mass matrix for both accelerations together.
    const c = m2 * l1 * l2 * Math.cos(a - b),
      s = m2 * l1 * l2 * Math.sin(a - b)
    const x = (m1 + m2) * l1 * l1,
      y = m2 * l2 * l2,
      det = x * y - c * c
    const f = -s * vb * vb - (m1 + m2) * g * l1 * Math.sin(a) - 0.614 * x * va
    const h = s * va * va - m2 * g * l2 * Math.sin(b) - 0.72 * y * vb
    this.va += (dt * (f * y - h * c)) / det
    this.vb += (dt * (h * x - f * c)) / det
    this.a += this.va * dt
    this.b += this.vb * dt
    if (Math.abs(this.a) > 0.316) {
      this.a = clamp(this.a, -0.316, 0.316)
      this.va *= -0.133
    }
    if (Math.abs(this.b) > 0.703) {
      this.b = clamp(this.b, -0.703, 0.703)
      this.vb *= -0.11
    }
  }
}

export function flakeFall(velocity: number, terminal: number, dt = step) {
  return velocity + g * (1 - (velocity * Math.abs(velocity)) / (terminal * terminal)) * dt
}
