import { clamp } from '../../world/motion.ts'

export const soft = (u: number) => {
  u = clamp(u, 0, 1)
  return u * u * (3 - 2 * u)
}
export class Spring {
  x: number
  v = 0
  goal: number
  private readonly k: number
  private readonly c: number
  constructor(x: number, k: number, c: number) {
    this.x = this.goal = x
    this.k = k
    this.c = c
  }
  step(dt: number) {
    this.v += (this.k * (this.goal - this.x) - this.c * this.v) * dt
    this.x += this.v * dt
    if (Math.abs(this.goal - this.x) + Math.abs(this.v) < 1e-4) this.rest()
  }
  rest(x = this.goal) {
    this.x = this.goal = x
    this.v = 0
  }
}
