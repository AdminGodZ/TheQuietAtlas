// SI units. One taut, inextensible cable leaves one translational degree
// of freedom, with the rotary inertia of two sheaves reflected onto it.
export const g = 9.81
export const step = 1 / 120
export const railway = {
  lower: 0.87,
  landing: 3.67,
  counter: 4.26,
  shelf: 0.73,
  radius: 0.28,
  track: 3.4,
  masses: [4, 8, 12],
  cableDepth: 3.58,
  axle: 6.03,
  left: 3.38,
  right: 5.86,
}
const tare = 12 // balanced empty supports, including the passenger
const flywheel = 0.134 // kg m² per wheel
// Rotary damper and wound spring keyed to the sheave shafts. With
// theta=q/r, an angular stiffness k becomes k/r² at the rope.
const drag = 6.5856 / railway.radius ** 2 // N s/m
const rate = 4.3904 / railway.radius ** 2 // N/m
const bareMass = 2 * tare + (2 * flywheel) / railway.radius ** 2
const landing = railway.landing - railway.lower
const clamp = (x: number, low: number, high: number) => Math.max(low, Math.min(x, high))
export const positionFor = (m: number) => clamp((m * g) / rate, 0, railway.track)
export const massOf = (mask: number) =>
  railway.masses.reduce((m, value, i) => m + ((mask >> i) & 1) * value, 0)
export const docked = (q: number) => Math.abs(q - landing) < 0.047
export const slots = [-0.695, 0, 0.695] as const
export const heights = [0.342, 0.467, 0.597] as const
export const shelfZ = 5.18
export const bridgeZ = 4.45
const stow = 5.396

interface Transfer {
  index: number
  load: boolean
  elapsed: number
  start: number
  high: number
  release: number
  y: number
  z: number
  fromX: number
  fromY: number
  approach: number
  attached: boolean
}
function ease(t: number) {
  const u = clamp(t, 0, 1)
  return u * u * (3 - 2 * u)
}
// A cubic move has a peak acceleration of 6 * displacement / duration².
// Limit it below gravity to keep the hoist under tension.
function duration(distance: number) {
  return Math.max(0.14, Math.sqrt((6.32 * Math.abs(distance)) / g), Math.abs(distance) / 2.22)
}
export class Carriers {
  q = 0
  velocity = 0
  mask = 0
  held: Transfer | null = null
  locked = false
  dwell = 0
  impact = 0
  hook = { x: railway.right, y: stow, z: bridgeZ }
  private retract = 0
  private releaseHeight = stow

  reset(mask = 0) {
    this.mask = mask
    this.q = positionFor(massOf(mask))
    this.velocity = this.dwell = this.impact = this.retract = 0
    this.locked = false
    this.held = null
    this.hook = { x: railway.right, y: stow, z: bridgeZ }
  }
  transfer(index: number) {
    if (this.held || this.locked || !(index in railway.masses)) return false
    const load = (this.mask & (1 << index)) === 0
    const top = this.trayHeight
    const start = load ? railway.shelf : top + 0.035
    // A pawl holds both carriers while an item is crossing the opening.
    this.velocity = 0
    const high = Math.max(top, railway.shelf) + 0.235
    const release = load ? top + 0.191 : railway.shelf + 0.158
    const dy = start + heights[index]! + 0.074 - this.hook.y
    const dx = railway.right + slots[index]! - this.hook.x
    const approach = Math.max(0.36, duration(dy), Math.abs(dx) / 1.61)
    this.held = {
      index,
      load,
      elapsed: 0,
      start,
      high,
      release,
      y: start,
      z: load ? shelfZ : railway.cableDepth,
      fromX: this.hook.x,
      fromY: this.hook.y,
      approach,
      attached: false,
    }
    this.retract = 0
    this.dwell = 0
    return true
  }
  get atRest() {
    return (
      !this.held &&
      this.retract <= 0 &&
      (this.locked ||
        (this.velocity === 0 && this.q === positionFor(massOf(this.mask)) && !docked(this.q)))
    )
  }
  get trayHeight() {
    return railway.counter - this.q
  }
  get carHeight() {
    return railway.lower + this.q
  }
  get acceleration() {
    const m = massOf(this.mask)
    return (m * g - rate * this.q - drag * this.velocity) / (bareMass + m)
  }
  private carry(dt: number) {
    const hand = this.held!
    hand.elapsed += dt
    const lift = duration(hand.high - hand.start)
    const over = 1.055
    const down = duration(hand.high - hand.release)
    const u = hand.elapsed - hand.approach
    const handle = heights[hand.index]! + 0.074
    const progress = ease(hand.elapsed / hand.approach)
    this.hook.x = hand.fromX + (railway.right + slots[hand.index]! - hand.fromX) * progress
    if (u < 0) {
      this.hook.y = hand.fromY + (hand.start + handle - hand.fromY) * progress
      this.hook.z = bridgeZ
      return
    }
    this.hook.y = hand.start + handle
    this.hook.z = bridgeZ + (hand.z - bridgeZ) * ease(u / 0.28)
    if (u < 0.28) return
    hand.attached = true
    const phase = u - 0.28
    if (phase < lift) {
      hand.y = hand.start + (hand.high - hand.start) * ease(phase / lift)
    } else if (phase < lift + over) {
      hand.y = hand.high
      const f = ease((phase - lift) / over)
      hand.z = hand.load
        ? shelfZ + f * (railway.cableDepth - shelfZ)
        : railway.cableDepth + f * (shelfZ - railway.cableDepth)
    } else {
      hand.z = hand.load ? railway.cableDepth : shelfZ
      const lower = phase - lift - over
      if (lower < down) {
        hand.y = hand.high + (hand.release - hand.high) * ease(lower / down)
      } else {
        // Ballistic final drop and a perfectly inelastic impact. The payload
        // acquires the carrier velocity at contact, conserving axial momentum.
        hand.attached = false
        const fall = lower - down
        hand.y = hand.release - fallDistance(fall)
        this.hook.y = hand.release + handle
        this.hook.z = hand.z + (bridgeZ - hand.z) * ease(fall / 0.17)
        const bed = hand.load ? this.trayHeight + 0.035 : railway.shelf
        if (hand.y <= bed) {
          this.mask ^= 1 << hand.index
          this.impact = railway.masses[hand.index]! * Math.sqrt(2 * g * (hand.release - bed))
          if (hand.load) this.velocity = this.impact / (bareMass + massOf(this.mask))
          this.releaseHeight = this.hook.y
          this.retract = duration(stow - this.releaseHeight)
          this.held = null
        }
        return
      }
    }
    this.hook.y = hand.y + handle
    this.hook.z = hand.z
  }
  advance(dt: number) {
    this.impact = 0
    if (this.retract > 0) {
      this.retract = Math.max(0, this.retract - dt)
      this.hook.y =
        stow - (stow - this.releaseHeight) * ease(this.retract / duration(stow - this.releaseHeight))
    }
    if (this.locked || this.atRest) return
    if (this.held) {
      this.carry(dt)
      return
    }
    this.velocity += this.acceleration * dt
    this.q += this.velocity * dt
    if (this.q < 0 || this.q > railway.track) {
      this.q = clamp(this.q, 0, railway.track)
      this.velocity = Math.abs(this.velocity) < 0.06 ? 0 : -this.velocity * 0.09
    }
    if (docked(this.q) && Math.abs(this.velocity) < 0.034 && Math.abs(this.acceleration) < 0.065) {
      this.dwell += dt
      if (this.dwell > 0.32) {
        this.velocity = 0
        this.locked = true
      }
    } else this.dwell = 0
    const rest = positionFor(massOf(this.mask))
    if (Math.abs(this.velocity) < 0.0002 && Math.abs(this.q - rest) < 0.00025) {
      this.q = rest
      this.velocity = 0
    }
  }
}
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

// Free fall from a horizontal lip, without aerodynamic drag.
export const fallTime = (height: number) => Math.sqrt((2 * height) / g)
export const fallDistance = (seconds: number) => 0.5 * g * seconds * seconds
export const exitSpeed = (head: number, coefficient = 1) => coefficient * Math.sqrt(2 * g * head)

// The nozzle's effective area changes with the valve, while the head above
// it stays constant. Once a parcel leaves the nozzle it is independent of
// subsequent wheel motion. Keep one flight's worth of aperture samples.
export class Discharge {
  private readonly history: Float32Array
  private cursor = 0
  constructor(lifetime: number) {
    this.history = new Float32Array(Math.ceil(lifetime / step) + 2)
  }
  fill(value: number) {
    this.history.fill(value)
  }
  emit(value: number) {
    this.cursor = (this.cursor + 1) % this.history.length
    this.history[this.cursor] = value
  }
  sample(seconds: number) {
    const t = Math.min(this.history.length - 1, Math.max(0, seconds / step))
    const whole = Math.floor(t),
      f = t - whole
    const n = this.history.length
    const k = (this.cursor - whole + n) % n
    return this.history[k]! * (1 - f) + this.history[(k + n - 1) % n]! * f
  }
}
