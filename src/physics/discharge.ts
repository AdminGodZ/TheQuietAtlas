import { step } from '../world/motion.ts'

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
