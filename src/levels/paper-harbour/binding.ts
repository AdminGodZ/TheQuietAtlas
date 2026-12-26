import { clamp } from '../../world/motion.ts'

// The right half of the book as one heavy board on a hinge. Zero lies open on
// the sea and half a turn lies shut on the other page. Everything it does comes
// from its weight, from the hand that lifts it and from the air under it.
export const shut = Math.PI
const { cos, abs, min, max, sign } = Math
const weight = 7.2
const soft = (u: number) => {
  u = clamp(u, 0, 1)
  return u * u * (3 - 2 * u)
}
export type Contact = { closed: boolean; force: number }
export class Binding {
  angle = 0
  speed = 0
  // How far the outer edge of the page is ahead of the page itself, in metres.
  bend = 0
  // How far the pieces of card swing past the place where they come to rest.
  spring = 0
  // The hand of the reader, or a push that lets go at the top.
  hand: number | undefined
  push: 'none' | 'over' | 'back' = 'none'
  private flutter = 0
  private quiver = 0
  reset(angle = 0) {
    this.angle = angle
    this.speed = this.bend = this.spring = this.flutter = this.quiver = 0
    this.hand = undefined
    this.push = 'none'
  }
  get resting() {
    return this.speed === 0 && (this.angle === 0 || this.angle === shut)
  }
  get calm() {
    return this.resting && this.bend === 0 && this.spring === 0
  }
  step(dt: number): Contact | undefined {
    const { angle, speed } = this
    const left = shut - angle
    let pull = -weight * cos(angle)
    if (this.hand !== undefined) pull = 105 * (this.hand - angle) - 17 * speed
    else if (this.push === 'over' && angle < 1.78)
      pull = 13 * (0.42 + 2.7 * soft((angle + 0.14) / 0.95) - speed)
    else if (this.push === 'back' && left < 1.72) pull = 13 * (-0.36 - 2.7 * soft((left + 0.12) / 1) - speed)
    // Air has to get out of the way before two pages can meet.
    if (speed > 0) pull -= (1.15 * speed) / (left + 0.11)
    else pull -= (0.7 * speed) / (angle + 0.12)
    let v = speed + pull * dt
    let a = angle + v * dt
    let contact: Contact | undefined
    if (a >= shut || a <= 0) {
      const closed = a >= shut
      const fresh = angle > 0 && angle < shut
      a = closed ? shut : 0
      if (fresh && abs(v) > 0.02) contact = { closed, force: min(1.4, abs(v) / 1.9) }
      if (closed || this.push === 'back') this.push = 'none'
      if (contact) {
        this.flutter += v * 1.1
        if (!closed) this.quiver -= 1.5 * contact.force
      }
      v = abs(v) > 0.6 ? -v * 0.13 : 0
    }
    this.angle = a
    this.speed = v
    // The outer edge lags behind whatever the hinge does.
    const lag = -300 * this.bend - 15 * this.flutter - 1.15 * pull * +!this.resting - 11 * v * abs(v)
    this.flutter += lag * dt
    this.bend = clamp(this.bend + this.flutter * dt, -0.6, 0.6)
    // It may lift off the page below, but it never goes through.
    const room = 0.55 * 9.4 * Math.sin(a) * +(a > 1.57)
    const high = a > 1.57 ? min(0.6, room) : 0.6,
      low = a < 0.2 ? max(-0.6, -0.05 - 3 * a) : -0.6
    if (this.bend > high || this.bend < low) {
      this.bend = clamp(this.bend, low, high)
      if (sign(this.flutter) === sign(this.bend || 1)) this.flutter = 0
    }
    const back = -260 * this.spring - 11 * this.quiver
    this.quiver += back * dt
    this.spring = clamp(this.spring + this.quiver * dt, -0.09, 0.075)
    if (this.resting && abs(this.bend) + abs(this.flutter) < 0.004) this.bend = this.flutter = 0
    if (abs(this.spring) + abs(this.quiver) < 0.003) this.spring = this.quiver = 0
    return contact
  }
}
