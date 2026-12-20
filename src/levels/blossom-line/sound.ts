import type { Vector3 } from 'three'
import type { SoundEnvironment } from '../../sound'

// A little three-beat tune for the evening train. Each pair of bars lasts
// as long as one camera key. The sound clock also runs during exploration.
const bars = [
  [38, 54, 57, 69, 73, 74],
  [45, 54, 62, 78, 76, 0],
  [47, 54, 62, 74, 71, 69],
  [42, 57, 61, 66, 0, 0],
  [43, 55, 59, 67, 71, 74],
  [50, 54, 62, 78, 81, 78],
  [40, 55, 62, 76, 74, 71],
  [45, 55, 61, 73, 0, 0],
  [38, 57, 62, 66, 69, 73],
  [42, 57, 61, 76, 74, 0],
  [43, 55, 59, 71, 74, 76],
  [50, 57, 66, 78, 0, 69],
  [47, 54, 62, 74, 73, 69],
  [40, 55, 59, 71, 66, 64],
  [45, 52, 62, 62, 64, 69],
  [45, 55, 61, 73, 0, 0],
  [43, 55, 59, 74, 71, 67],
  [42, 57, 61, 73, 69, 66],
  [40, 55, 59, 71, 74, 76],
  [47, 54, 62, 78, 74, 71],
  [43, 55, 59, 67, 71, 74],
  [45, 55, 61, 76, 73, 69],
  [38, 54, 57, 62, 66, 69],
  [38, 57, 62, 74, 0, 0],
] as const
const frequency = (note: number) => 440 * 2 ** ((note - 69) / 12)
type Effect =
  | 'boat'
  | 'wheel'
  | 'panda'
  | 'gong'
  | 'bell'
  | 'contact'
  | 'switch'
  | 'phone'
  | 'latch'
  | 'wood'
  | 'chime'
type Mix = {
  water: number
  pan: number
  engine: number
  wind: number
  indoor: boolean
  valve: number
}

// Layers live only while this island is open and the player has enabled sound.
// Audio-clock scheduling keeps birds and echoes independent of the frame rate.
export function soundField() {
  const mix: Mix = { water: 0.46, pan: 0, engine: 0, wind: 0, indoor: false, valve: 0 }
  let dispatch: ((event: Effect) => void) | undefined
  let update: (() => void) | undefined
  const environment: SoundEnvironment = (ctx, out, noise) => {
    const bus = ctx.createGain()
    bus.gain.value = 0
    bus.gain.setTargetAtTime(0.83, ctx.currentTime, 0.12)
    bus.connect(out)
    const echo = ctx.createDelay(0.4),
      trail = ctx.createGain(),
      soft = ctx.createBiquadFilter()
    soft.frequency.value = 2150
    echo.delayTime.value = 0.137
    trail.gain.value = 0.196
    echo.connect(soft).connect(trail).connect(bus)
    trail.connect(echo)
    const moving: AudioScheduledSourceNode[] = []
    const timer = (p: AudioParam, n: number, k = 0.17) => p.setTargetAtTime(n, ctx.currentTime, k)
    function layer(hz: number, bandwidth: number, position: number) {
      const source = ctx.createBufferSource()
      source.buffer = noise
      source.loop = true
      const band = ctx.createBiquadFilter()
      band.type = 'bandpass'
      band.frequency.value = hz
      band.Q.value = bandwidth
      const amp = ctx.createGain()
      amp.gain.value = 0
      const pan = ctx.createStereoPanner()
      pan.pan.value = position
      source.connect(band).connect(amp).connect(pan).connect(bus)
      source.start(0, Math.random() * noise.duration)
      moving.push(source)
      return { band, amp: amp.gain, pan: pan.pan }
    }
    const stream = layer(340, 0.97, -0.3)
    const spray = layer(2800, 0.72, -0.1)
    const rustle = layer(1070, 1.23, 0.53)
    const motor = layer(197, 2.6, 0.41)
    const jet = layer(4000, 1, 0.33)
    const whirr = ctx.createOscillator(),
      motorGain = ctx.createGain()
    motorGain.gain.value = 0
    whirr.frequency.value = 63
    whirr.connect(motorGain).connect(bus)
    whirr.start()
    moving.push(whirr)
    // Cache the latest mix for sound being switched on in a still scene.
    let previous = -1
    update = () => {
      if (ctx.currentTime - previous < 0.056) return
      previous = ctx.currentTime
      const { water, pan, engine, wind, indoor, valve } = mix
      const air = indoor ? 0.32 : 1
      timer(stream.amp, (0.072 + 0.226 * water) * (indoor ? 0.67 : 1))
      timer(stream.pan, pan)
      timer(spray.pan, pan * 0.83)
      timer(spray.amp, (0.009 + 0.031 * water) * air)
      timer(rustle.amp, (0.042 + 0.109 * wind) * air)
      timer(rustle.band.frequency, 863 + 1200 * wind)
      timer(motor.amp, 0.235 * engine, 0.044)
      timer(motorGain.gain, 0.041 * engine, 0.05)
      timer(whirr.frequency, 72 + 59 * engine, 0.052)
      timer(jet.amp, 0.068 * valve * (0.38 + water))
    }
    update()

    function partial(
      when: number,
      hz: number,
      peak: number,
      life: number,
      pan: number,
      arc?: number[],
    ) {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain(),
        source = ctx.createStereoPanner()
      source.pan.value = pan
      osc.frequency.value = hz
      if (arc)
        arc.forEach((ratio, i) =>
          osc.frequency.linearRampToValueAtTime(hz * ratio, when + (life * i) / (arc.length - 1)),
        )
      const amp = gain.gain
      const attack = arc ? life * 0.17 : 0.004
      amp.setValueAtTime(0, when)
      amp.linearRampToValueAtTime(peak, when + attack)
      if (arc) amp.linearRampToValueAtTime(peak * 0.74, when + life * 0.64)
      amp.exponentialRampToValueAtTime(0.00001, when + life)
      osc.connect(gain).connect(source)
      source.connect(bus)
      source.connect(echo)
      osc.start(when)
      osc.stop(when + life + 0.02)
    }
    function strike(at: number, hz: number, size: number, life: number, pan: number) {
      // Several lightly inharmonic modes decay at different rates.
      const modes = [1, 2.024, 2.707, 3.993, 5.431]
      for (const [i, n] of modes.entries()) {
        partial(at, hz * n, size / (1 + i ** 1.44), life / (1 + i * 0.52), pan)
      }
      partial(at, hz * 1.0037, size * 0.42, life * 0.89, pan)
    }
    let bar = 0
    let next = ctx.currentTime + 0.261
    function key(at: number, note: number, amp: number, place: number, life: number) {
      const hz = frequency(note)
      partial(at, hz, amp, life, place)
      partial(at + 0.011, hz * 1.00137, amp * 0.371, life * 1.073, place + 0.033)
      partial(at, hz * 2.003, amp * 0.266, life * 0.82, place)
      partial(at, hz * 3.008, amp * 0.079, life * 0.474, place)
    }
    function music() {
      if (ctx.state !== 'running' || next - ctx.currentTime > 1.078) return
      next = Math.max(ctx.currentTime + 0.039, next)
      const [base, low, high, ...melody] = bars[bar % bars.length]!
      const beat = 1.6 / 3
      key(next, base, 0.039, -0.31, 3.116)
      key(next + beat, low, 0.021, 0.13, 1.544)
      key(next + beat + 0.021, high, 0.018, 0.266, 1.802)
      if (bar % 2 === 0) key(next + 2 * beat, low + 12, 0.008, 0.284, 1.681)
      for (const [j, n] of melody.entries()) {
        if (n) key(next + 0.077 + beat * j, n, j === 0 ? 0.032 : 0.023, 0.163 + 0.066 * j, 2.167)
      }
      if (bar % 4 === 1)
        partial(next, frequency(high), 0.013, 3.244, -0.17, [0.991, 1, 1.003, 0.997, 0.989])
      bar = (bar + 1) % bars.length
      next += 1.6
    }
    music()
    const tempo = window.setInterval(music, 217)
    let last = -1
    dispatch = (kind) => {
      const at = ctx.currentTime + 0.007
      if (at - last < 0.042) return
      last = at
      if (kind === 'panda') {
        partial(at, 553, 0.037, 0.243, 0.18, [0.87, 1.192, 1.331, 1.087, 0.94])
        partial(at + 0.146, 814, 0.022, 0.219, 0.18, [1.02, 1.268, 0.844, 0.72])
      } else if (kind === 'boat' || kind === 'wheel') {
        const x = kind === 'boat' ? -0.518 : 0.32
        partial(at, 159, 0.071, 0.313, x, [1.03, 0.916, 0.84])
        const w = ctx.createBufferSource(),
          band = ctx.createBiquadFilter(),
          v = ctx.createGain()
        w.buffer = noise
        band.type = 'bandpass'
        band.frequency.value = 738
        v.gain.setValueAtTime(0.181, at)
        v.gain.exponentialRampToValueAtTime(0.0001, at + 0.747)
        w.connect(band).connect(v).connect(bus)
        w.start(at, 1.11, 0.751)
      } else if (kind === 'phone') {
        for (let i = 0; i < 6; i++) strike(at + 0.083 * i, i % 2 ? 1029 : 1298, 0.043, 0.225, 0.23)
      } else if (kind === 'gong') strike(at, 271.4, 0.175, 3.461, -0.46)
      else if (kind === 'bell') strike(at, 618, 0.143, 3.224, 0.049)
      else if (kind === 'chime') {
        strike(at, 1244.51, 0.077, 1.921, -0.45)
        strike(at + 0.217, 1482, 0.061, 1.712, -0.45)
      } else {
        const wood = kind === 'wood' || kind === 'contact'
        const hz = kind === 'switch' ? 733 : wood ? 137 : 247
        partial(at, hz, wood ? 0.188 : 0.118, wood ? 0.22 : 0.127, 0.33)
        partial(at + 0.013, hz * 2.861, 0.052, 0.087, 0.224)
        if (kind === 'latch') strike(at + 0.094, 349, 0.071, 0.57, 0.36)
        const noiseHit = ctx.createBufferSource(),
          f = ctx.createBiquadFilter(),
          hit = ctx.createGain()
        noiseHit.buffer = noise
        f.type = 'bandpass'
        f.frequency.value = wood ? 469 : 2014
        hit.gain.setValueAtTime(0.58, at)
        hit.gain.exponentialRampToValueAtTime(0.0001, at + 0.171)
        noiseHit.connect(f).connect(hit).connect(bus)
        noiseHit.start(at, 1, 0.2)
      }
    }
    let birds: number
    const sing = () => {
      if (ctx.state === 'running' && !document.hidden) {
        const a = ctx.currentTime + 0.071,
          side = Math.random() > 0.5 ? 0.73 : -0.82
        const pitch = 1640 + 430 * Math.random()
        const size = (mix.indoor ? 0.006 : 0.018) * (0.62 + Math.random() * 0.46)
        partial(a, pitch, size, 0.214, side, [0.93, 1.128, 1.274, 1.19, 1.031])
        partial(a + 0.251, pitch * 1.12, size * 0.92, 0.138, side, [1.091, 1.21, 0.973])
        const count = 2 + Math.floor(Math.random() * 4)
        for (let i = 0; i < count; i++) {
          partial(
            a + 0.49 + i * 0.092,
            pitch * (1.22 - 0.055 * i),
            size * (0.82 - 0.1 * i),
            0.087,
            side,
            [0.95, 1.159, 0.981],
          )
        }
        if (Math.random() > 0.34) {
          partial(a + 1.488, pitch * 0.89, size * 0.56, 0.209, -side, [1, 1.085, 1.249, 0.936])
          partial(a + 1.795, pitch * 0.87, size * 0.44, 0.191, -side, [1.1, 1.2, 1.12, 1])
        }
      }
      birds = window.setTimeout(sing, 4900 + Math.random() * 9271)
    }
    birds = window.setTimeout(sing, 1280)
    return () => {
      dispatch = update = undefined
      clearTimeout(birds)
      window.clearInterval(tempo)
      for (const s of moving) s.stop()
      trail.disconnect()
      bus.disconnect()
    }
  }
  return {
    environment,
    play(kind: Effect) {
      dispatch?.(kind)
    },
    listen(
      camera: Vector3,
      target: Vector3,
      inside: boolean,
      wind: number,
      valve: number,
      motion: number,
    ) {
      const dx = camera.x - target.x,
        dz = camera.z - target.z
      const mill = target.z < -4.24
      const x = (mill ? -4.943 : -0.29) - target.x,
        z = (mill ? -7.162 : 2.14) - target.z
      const distance = Math.hypot(x, z, target.y - 1.271)
      mix.pan = Math.max(
        -0.84,
        Math.min(0.84, (x * dz - z * dx) / (Math.max(0.01, Math.hypot(dx, dz)) * (distance + 1))),
      )
      mix.water = Math.min(1.18, 1 / (0.75 + distance * 0.36))
      mix.indoor = inside
      mix.wind = wind
      mix.valve = valve / 2.76
      mix.engine = Math.min(1, Math.abs(motion))
      update?.()
    },
  }
}
