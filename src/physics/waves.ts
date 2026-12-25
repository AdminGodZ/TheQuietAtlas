import { Matrix4, Vector3, Vector4, type Quaternion } from 'three'
import { g } from '../world/motion.ts'

// One set of wave vectors and amplitudes drives vertex displacement,
// waterline contacts, the hull's buoyancy samples and the floating leaves.
// The angular frequency follows deep-water dispersion in metres and seconds.
export const trains = [
  [1.409, 0.631, 0.0174, 1.18],
  [-0.69, 2.116, 0.0097, 0.17],
  [2.736, -1.831, 0.0041, 0.89],
  [3.181, 3.947, 0.0026, 1.6],
].map(([x, z, a, p]) => ({
  x: x!,
  z: z!,
  amplitude: a!,
  phase: p!,
  frequency: Math.sqrt(g * Math.hypot(x!, z!)),
}))

export function elevation(x: number, z: number, t: number) {
  let h = 0
  for (const w of trains) h += w.amplitude * Math.sin(w.x * x + w.z * z - w.frequency * t + w.phase)
  return h
}

export const rippleSpeed = 1.72
const fall = 1 / 2.5,
  spreading = 2.26
export function waveSource() {
  function phase(w: (typeof trains)[number]) {
    return 'dot(p,vec2(' + w.x + ',' + w.z + '))-' + w.frequency.toFixed(8) + '*seconds+' + w.phase
  }
  return `
 float swellAt(vec2 p, float seconds){
   return ${trains.map((w) => w.amplitude + '*sin(' + phase(w) + ')').join('+')};
 }
 vec2 swellSlope(vec2 p, float seconds){
   return ${trains.map((w) => 'vec2(' + w.x + ',' + w.z + ')*' + w.amplitude + '*cos(' + phase(w) + ')').join('+')};
 }
 float decay(float age){
    float remaining=max(0.,1.-age*${fall});
    return remaining*remaining*inversesqrt(1.+${spreading}*age);
 }
 `
}

export const maxSections = 33
const unit = new Vector3(1, 1, 1)
// Empty space inside a moving boat. Interpolate the same longitudinal
// stations for picking and for the fragment that would cut through the bilge.
export class HullOpening {
  readonly sections: Vector4[]
  readonly toLocal = new Matrix4()
  readonly halfLength: number
  readonly segments: number
  private point = new Vector3()
  constructor(stations: number[][]) {
    this.segments = stations.length - 1
    this.halfLength = stations.at(-1)?.[0] ?? 0
    if (this.segments < 1 || stations.length > maxSections || this.halfLength <= 0)
      throw Error('Invalid hull')
    this.sections = Array.from({ length: maxSections }, (_, i) =>
      new Vector4().fromArray(stations[Math.min(i, this.segments)]!),
    )
  }
  pose(center: Vector3, rotation: Quaternion) {
    this.toLocal.compose(center, rotation, unit).invert()
  }
  contains(site: Vector3) {
    const { x, y, z } = this.point.copy(site).applyMatrix4(this.toLocal)
    if (Math.abs(z) > this.halfLength) return false
    const t = (z / this.halfLength + 1) * this.segments * 0.5
    const i = Math.min(this.segments - 1, Math.floor(t)),
      a = this.sections[i]!,
      b = this.sections[i + 1]!
    const f = t - i
    const w = a.y + (b.y - a.y) * f,
      keel = a.z + (b.z - a.z) * f,
      top = a.w + (b.w - a.w) * f
    return y < top + 0.032 && y > keel + (top - keel) * (Math.abs(x) / w) ** 2.18 - 0.006
  }
}
export const disturbances = 8
export class WaveField {
  readonly events = Array.from({ length: disturbances }, () => ({ x: 0, z: 0, at: -100, gain: 0 }))
  hull?: HullOpening
  time = 0
  // Height of the calm water. The moon of the Sounding Deep moves it.
  level = 0
  private index = 0
  reset() {
    this.index = 0
    this.time = this.level = 0
    this.hull = undefined
    this.events.forEach((r) => (r.at = -100))
  }
  strike(x: number, z: number, gain = 1) {
    Object.assign(this.events[this.index]!, { x, z, at: this.time, gain })
    this.index = (this.index + 1) % disturbances
  }
  // Circular waves lose height as their circumference grows. The derivative
  // includes both motion of the crest and decay of its envelope.
  height(x: number, z: number, t = this.time, verticalRate = false) {
    let y = verticalRate ? 0 : this.level
    for (const w of trains) {
      const p = w.x * x + w.z * z - w.frequency * t + w.phase
      y += w.amplitude * (verticalRate ? -w.frequency * Math.cos(p) : Math.sin(p))
    }
    for (const e of this.events) {
      const age = t - e.at
      if (age < 0 || age >= 2.5) continue
      const dx = x - e.x,
        dz = z - e.z
      const phase = Math.sqrt(dx * dx + dz * dz) - age * rippleSpeed
      if (Math.abs(phase) >= 1.2) continue
      const near = 1 - fall * age,
        radial = 1 + age * spreading
      const amp = ((0.014 * e.gain * near * near) / Math.sqrt(radial)) * Math.exp(-phase * phase * 5)
      const c = Math.cos(phase * 15)
      if (verticalRate)
        y +=
          amp *
          (rippleSpeed * (15 * Math.sin(phase * 15) + 10 * phase * c) -
            c * ((2 * fall) / near + (0.5 * spreading) / radial))
      else y += amp * c
    }
    return y
  }
  verticalSpeed(x: number, z: number) {
    return this.height(x, z, this.time, true)
  }
}
