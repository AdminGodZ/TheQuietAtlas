import { Pivot, clamp, g, step } from '../../world/motion.ts'
import { score, complete } from './rules.ts'

// Euler–Bernoulli fundamental of a rectangular cantilever, fixed at one
// end. The four brass tongues share a thickness, alloy and width.
const modulus = 100e9,
  density = 8530,
  thickness = 0.014
const bending =
  ((1.875104068711961 ** 2 / (2 * Math.PI)) * Math.sqrt(modulus / density) * thickness) / Math.sqrt(12)
export const lengths = [0.162383, 0.13266, 0.144667, 0.114822]
export const pitch = (i: number) => bending / lengths[i]! ** 2
export const interval = 0.684
export const keyThrow = 0.129

// The bar response is sampled analytically, not stepped at the much slower
// simulation rate. Damping and eigenfrequency also drive its audio modes.
export function vibration(key: number, age: number) {
  if (age < 0 || age > 2.5) return 0
  return 0.00375 * Math.sin(2 * Math.PI * pitch(key) * age) * Math.exp(-3.45 * age)
}
export class Carillon {
  notes: number[] = []
  fingers = Array.from({ length: 4 }, () => new Pivot(0, 16, 172, keyThrow, 0))
  age = [5, 5, 5, 5]
  rewind = 0
  won = false
  time = 0
  readonly bell = new Pivot(0.346, 0.83, 0, 0.82)
  get busy() {
    return this.won || this.rewind > 0
  }
  reset(notes: number[] = []) {
    this.notes = notes.slice()
    this.won = complete(notes)
    this.age.fill(5)
    this.rewind = this.time = 0
    this.bell.stop()
    this.fingers.forEach((p) => p.stop())
  }
  push(key: number, still: boolean) {
    if (this.busy || !Number.isInteger(key) || !this.fingers[key]) return false
    this.age[key] = 0
    const p = this.fingers[key]!
    p.push(3.2)
    this.bell.push(0.29 * (key - 1.5))
    this.notes.push(key)
    if (this.notes.length === score.length) {
      if (complete(this.notes)) this.won = true
      else this.rewind = 0.983
    }
    if (still) this.settle()
    return true
  }
  clear() {
    if (this.won) return
    this.rewind = 0
    this.notes = []
  }
  settle() {
    if (this.rewind > 0) this.clear()
    this.fingers.forEach((b) => b.stop())
    this.age.fill(5)
    this.bell.stop()
    if (this.won) this.time = 6.5
  }
  tick(dt: number) {
    this.bell.advance(dt)
    this.fingers.forEach((p, i) => {
      this.age[i] = this.age[i]! + dt
      p.advance(dt)
    })
    if (this.rewind > 0) {
      this.rewind = Math.max(0, this.rewind - dt)
      if (!this.rewind) this.clear()
    }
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

// A slab floats at the displacement required by its density. Submerged
// volume is bounded so a forced dunk never adds more than full buoyancy.
export class Floe {
  width = 1.16
  depth = 0.89
  height = 0.256
  density = 917
  water = 1000
  y = this.rest
  vy = 0
  roll = new Pivot(0, 2.3, 27, 0.248)
  get rest() {
    return this.height * (0.5 - this.density / this.water)
  }
  get mass() {
    return this.width * this.depth * this.height * this.density
  }
  get force() {
    const depth = clamp(this.height / 2 - this.y, 0, this.height)
    return g * (this.water * this.width * this.depth * depth - this.mass) - this.mass * 2.85 * this.vy
  }
  push(x: number) {
    this.vy = Math.max(-0.496, this.vy - 52 / this.mass)
    this.roll.push(1.6 * clamp(x, -1, 1))
  }
  reset() {
    this.y = this.rest
    this.vy = 0
    this.roll.stop()
  }
  advance(dt: number) {
    this.vy += (this.force / this.mass) * dt
    this.y += this.vy * dt
    this.roll.advance(dt)
  }
}

export function flakeFall(velocity: number, terminal: number, dt = step) {
  return velocity + g * (1 - (velocity * Math.abs(velocity)) / (terminal * terminal)) * dt
}
