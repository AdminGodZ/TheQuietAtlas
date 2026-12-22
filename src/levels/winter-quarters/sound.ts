import type { Vector3 } from 'three'
import type { SoundEnvironment } from '../../sound'
import { clamp } from '../../world/motion'
import { pitch } from './mechanics'

type Cue =
  | 'ice'
  | 'branch'
  | 'canvas'
  | 'ratchet'
  | 'wood'
  | 'hatch'
  | 'owl'
  | 'pipping'
  | 'lamp'
  | 'burn'
  | 'large'
  | 'echo'
  | 'catch'
  | 'arc'
type Stroke = (kind: Cue, index?: number, delay?: number) => void

// One local acoustic space for this island. Sources are created only after a
// sound gesture and leave the graph when the player returns to the atlas.
export function winterSounds() {
  let trigger: Stroke | undefined, update: (() => void) | undefined
  let draft = 0,
    pan = 0,
    fire = 0.2,
    stream = 0.2,
    indoors = false,
    warm = true
  const environment: SoundEnvironment = (ctx, out, noise, scene) => {
    const bus = ctx.createGain(),
      delay = ctx.createDelay(1),
      walls = ctx.createBiquadFilter(),
      tail = ctx.createGain()
    bus.gain.value = 0
    bus.gain.setTargetAtTime(0.82, ctx.currentTime, 0.16)
    bus.connect(out)
    delay.delayTime.value = 0.221
    walls.frequency.value = 1784
    tail.gain.value = 0.166
    delay.connect(walls).connect(tail).connect(bus)
    tail.connect(delay)
    const continuous: AudioScheduledSourceNode[] = []
    function air(hz: number, q: number, x: number) {
      const source = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        level = ctx.createGain()
      const place = ctx.createStereoPanner()
      place.pan.value = x
      source.buffer = noise
      source.loop = true
      filter.type = 'bandpass'
      filter.frequency.value = hz
      filter.Q.value = q
      level.gain.value = 0.001
      source.connect(filter).connect(level).connect(place).connect(bus)
      source.start(0, noise.duration * Math.random())
      continuous.push(source)
      return { tone: filter.frequency, gain: level.gain, pan: place.pan }
    }
    const north = air(222, 0.62, -0.457),
      snowfall = air(1611, 1.63, 0.22),
      run = air(571, 0.85, -0.07),
      stove = air(1983, 1.2, -0.61)
    const breeze = ctx.createOscillator(),
      gust = ctx.createGain()
    breeze.frequency.value = 0.113
    gust.gain.value = 141
    breeze.connect(gust).connect(north.tone)
    breeze.start()
    continuous.push(breeze)
    let last = -1
    update = () => {
      const now = ctx.currentTime
      if (now - last < 0.083) return
      last = now
      const set = (p: AudioParam, v: number) => p.setTargetAtTime(v, now, 0.24)
      scene.perspective(pan, stream, draft, indoors)
      const air = indoors ? 0.351 : 1
      set(north.gain, air * (0.21 + 0.29 * draft))
      set(north.tone, 271 + 561 * draft)
      set(snowfall.gain, air * (0.038 + 0.119 * draft))
      set(run.gain, 0.138 * stream)
      set(stove.gain, warm ? 0.053 * fire : 0.008)
      set(stove.pan, pan)
      set(run.pan, -0.537 * pan)
    }
    update()
    function tone(t: number, f: number, gain: number, life: number, x: number, bends?: number[]) {
      const osc = ctx.createOscillator(),
        envelope = ctx.createGain(),
        p = ctx.createStereoPanner()
      const start = ctx.currentTime + t + 0.009
      osc.frequency.setValueAtTime(f, start)
      if (bends)
        bends.forEach((b, i) =>
          osc.frequency.linearRampToValueAtTime(f * b, start + (life * i) / (bends.length - 1)),
        )
      envelope.gain.setValueAtTime(0.00001, start)
      envelope.gain.linearRampToValueAtTime(gain, start + (bends ? 0.13 * life : 0.002))
      if (bends) envelope.gain.linearRampToValueAtTime(gain * 0.69, start + 0.59 * life)
      envelope.gain.exponentialRampToValueAtTime(0.00001, start + life)
      p.pan.value = clamp(x, -1, 1)
      osc.connect(envelope).connect(p)
      p.connect(bus)
      p.connect(delay)
      osc.start(start)
      osc.stop(start + life + 0.014)
    }
    function tap(t: number, hz: number, volume: number, length: number, x: number, sweep = 1) {
      const start = ctx.currentTime + 0.006 + t
      const p = ctx.createStereoPanner(),
        source = ctx.createBufferSource(),
        colour = ctx.createBiquadFilter(),
        v = ctx.createGain()
      p.pan.value = x
      source.buffer = noise
      colour.type = 'bandpass'
      colour.frequency.setValueAtTime(hz, start)
      colour.frequency.linearRampToValueAtTime(hz * sweep, start + length)
      v.gain.setValueAtTime(0.0001, start)
      v.gain.linearRampToValueAtTime(volume, start + 0.001)
      v.gain.exponentialRampToValueAtTime(0.0001, start + length)
      source.connect(colour).connect(v).connect(p).connect(bus)
      source.start(start, 0.72 * Math.random(), length + 0.034)
    }
    function hoot(x: number, amount: number) {
      const f = 372 + Math.random() * 44
      tone(0, f, amount, 0.583, x, [0.839, 1.008, 1.019, 0.97, 0.963, 0.784])
      tone(0.008, f * 1.997, amount * 0.123, 0.598, x, [0.869, 1, 1.019, 0.955, 0.968, 0.843])
      tone(0.792, f * 0.949, amount * 0.638, 0.668, x, [0.917, 1.079, 1.017, 0.938, 0.816])
    }
    let strike = -1
    trigger = (kind, index = 0, d = 0) => {
      const t = ctx.currentTime
      if (d === 0 && t - strike < 0.045 && !['arc', 'echo', 'large'].includes(kind)) return
      strike = t
      if (kind === 'echo' || kind === 'large') scene.duck(d + 1.18, 0.245)
      if (kind === 'arc' && index === 0) scene.play('finale')
      if (kind === 'ice') scene.detail('ice', 0.193, 0.54)
      if (kind === 'branch') scene.detail('snow', 0.27, 0.76)
      if (kind === 'canvas') scene.detail('fabric', 0.235, 0.88)
      if (kind === 'catch' || kind === 'lamp')
        scene.detail('click', 0.25, kind === 'lamp' ? 1.23 : 0.81)
      if (kind === 'wood') scene.detail('board', 0.31, 0.72)
      if (kind === 'hatch') scene.detail('hinge', 0.246, 0.74)
      if (kind === 'ratchet') scene.detail('cog', 0.247, 1.154, pan, 0, 0.336)
      switch (kind) {
        case 'large':
        case 'echo': {
          const f = pitch(index),
            x = kind === 'large' ? 0.336 : pan
          const strength = kind === 'large' ? 0.161 : 0.109
          // Ratios of the first three cantilever modes.
          tone(d, f, strength, 2.649, x)
          tone(d, f * 6.2669, strength * 0.117, 0.344, x)
          tone(d, f * 17.5475, strength * 0.042, 0.068, x)
          tone(d, f * 0.499, strength * 0.168, 1.763, x)
          tap(d, f * 1.76, 0.273, 0.062, x)
          break
        }
        case 'owl':
          hoot(0.071, 0.108)
          break
        case 'pipping':
          for (let j = 0; j < 3; j++)
            tone(j * 0.252, 731 + 49 * j, 0.056, 0.28, 0.113, [0.783, 1.053, 1.088, 0.968, 0.729])
          break
        case 'ice':
          tap(0, 2236, 0.264, 0.271, 0.29, 0.3)
          tone(0.071, 684, 0.056, 0.662, 0.436, [1.841, 1, 0.622, 0.43])
          break
        case 'branch':
        case 'canvas':
          tap(0, 1661, 0.276, 0.768, pan, 0.18)
          break
        case 'burn':
          for (let i = 0; i < 9; i++) tap(0.084 * i, 551 + 3216 * Math.random(), 0.289, 0.108, pan)
          break
        case 'lamp':
        case 'catch':
        case 'wood':
          tap(0, 468, 0.68, 0.18, pan)
          tone(0.036, kind === 'lamp' ? 616 : 184, 0.067, kind === 'lamp' ? 0.626 : 0.236, 0.137)
          break
        case 'arc':
          tone(d, pitch(index) * 0.5, 0.135, 4.17, 0.17)
          tone(d, pitch(index) * 1.001, 0.076, 3.85, -0.159)
          tone(d, pitch(index) * 2.003, 0.031, 5.73, -0.282)
          break
        case 'hatch':
        case 'ratchet': {
          const n = kind === 'hatch' ? 9 : 5
          for (let j = 0; j < n; j++) {
            tap(j * 0.064, 527 + j * 32, 0.385, 0.097, 0.14)
            tone(j * 0.064, 149 + j * 7, 0.047, 0.198, -0.16)
          }
        }
      }
    }
    // Independent event spacing keeps the forest alive in reduced motion.
    let owlTimer: number, pops: number
    function distant() {
      if (ctx.state === 'running' && !document.hidden)
        hoot(Math.random() > 0.5 ? -0.75 : 0.79, indoors ? 0.014 : 0.032)
      owlTimer = window.setTimeout(distant, 9183 + Math.random() * 13000)
    }
    function crackle() {
      if (ctx.state === 'running' && !document.hidden && fire > 0.044) {
        const x = pan + 0.07 * Math.random()
        tap(0, 1381 + 2779 * Math.random(), 0.073 * fire, 0.098, x, 0.614)
        tap(0.017, 286 + Math.random() * 592, 0.133 * fire, 0.092, x)
      }
      pops = window.setTimeout(crackle, 103 + Math.random() * 531)
    }
    owlTimer = window.setTimeout(distant, 3511)
    pops = window.setTimeout(crackle, 346)
    return () => {
      clearTimeout(owlTimer)
      clearTimeout(pops)
      update = trigger = undefined
      for (const source of continuous) source.stop()
      tail.disconnect()
      bus.disconnect()
    }
  }
  return {
    environment,
    play: ((...args) => trigger?.(...args)) as Stroke,
    mix(eye: Vector3, at: Vector3, place: string, wind: number, lit: boolean) {
      const dx = eye.x - at.x,
        dz = eye.z - at.z
      const x = -0.93 - at.x,
        z = 4.39 - at.z
      const range = Math.hypot(x, z, 1.92 - at.y)
      pan = clamp(
        (x * dz - z * dx) / Math.max(0.001, Math.hypot(dx, dz) * (1 + range)),
        -0.86,
        0.86,
      )
      fire = Math.min(1.1, 1.814 / (1 + range * 0.616))
      stream = 1 / (1 + 0.241 * Math.hypot(4 - at.x, 2 - at.y, at.z + 1))
      draft = wind
      indoors = place === 'refuge' || place === 'chart'
      warm = lit
      update?.()
    },
  }
}
