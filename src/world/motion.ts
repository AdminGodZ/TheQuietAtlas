// Seconds, metres and radians.
export const g = 9.81
export const step = 1 / 120
export const clamp = (x: number, low: number, high: number) => Math.max(low, Math.min(x, high))
export class Pivot {
  angle = 0
  velocity = 0
  target = 0
  readonly length: number
  readonly damping: number
  readonly spring: number
  readonly limit: number
  readonly lower: number
  constructor(length: number, damping: number, spring = 0, limit = 1.32, lower = -limit) {
    this.length = length
    this.damping = damping
    this.spring = spring
    this.limit = limit
    this.lower = lower
  }
  push(v: number) {
    this.velocity = clamp(this.velocity + v, -6, 6)
  }
  advance(dt: number) {
    const acceleration =
      -(this.length > 0 ? (g / this.length) * Math.sin(this.angle) : 0) -
      this.damping * this.velocity -
      this.spring * (this.angle - this.target)
    this.velocity += acceleration * dt
    this.angle += this.velocity * dt
    if (this.angle > this.limit || this.angle < this.lower) {
      this.angle = clamp(this.angle, this.lower, this.limit)
      this.velocity *= -0.18
    }
    if (Math.abs(this.angle - this.target) < 0.0001 && Math.abs(this.velocity) < 0.001)
      this.stop(this.target)
  }
  stop(angle = 0) {
    this.velocity = 0
    this.angle = this.target = angle
  }
}

// A constrained second-order system can be fast-forwarded without changing
// its final state for players who prefer reduced motion.
export function fixedClock(advance: (dt: number) => void) {
  let debt = 0
  return {
    step(dt: number) {
      debt += dt
      while (debt >= step - 1e-11) {
        advance(step)
        debt -= step
      }
    },
    reset() {
      debt = 0
    },
  }
}
