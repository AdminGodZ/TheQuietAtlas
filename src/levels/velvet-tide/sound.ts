import type { SoundEnvironment } from '../../sound'
import type { Vector3 } from 'three'
import { clamp } from '../../world/motion'

type Sound =
  | 'keys'
  | 'call'
  | 'step'
  | 'ring'
  | 'finale'
  | 'catch'
  | 'lever'
  | 'slide'
  | 'otter'
  | 'bell'
  | 'wood'
  | 'wind'
  | 'wake'
type Trigger = (sound: Sound, value?: number) => void
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12)

// An original, sparse three-beat miniature. A second phrase answers the
// first after eight bars. All timbres and room reflections run locally.
const refrain = [
  [38, 54, 69, 73, 76],
  [45, 52, 71, 69, 0],
  [47, 54, 66, 69, 73],
  [42, 52, 68, 64, 0],
  [43, 54, 71, 69, 66],
  [38, 52, 64, 66, 69],
  [45, 55, 64, 61, 0],
  [38, 54, 62, 0, 0],
  [47, 54, 66, 73, 78],
  [42, 57, 76, 73, 0],
  [43, 59, 71, 74, 78],
  [50, 57, 76, 69, 0],
  [43, 54, 67, 69, 71],
  [47, 54, 73, 71, 66],
  [45, 55, 64, 66, 61],
  [38, 54, 62, 0, 0],
] as const

export function theatreSound() {
  let ask: Trigger | undefined
  let move: (() => void) | undefined
  let wind = 0,
    sea = 0.5,
    near = 0.65,
    bearing = 0,
    rehearsing = false,
    indoors = false
  const ambience: SoundEnvironment = (context, destination, noise) => {
    const bus = context.createGain(),
      room = context.createGain(),
      echo = context.createDelay(0.5)
    const lintel = context.createBiquadFilter()
    lintel.frequency.value = 1981
    const voices = new Set<AudioScheduledSourceNode>()
    bus.gain.value = 0
    bus.gain.setTargetAtTime(0.809, context.currentTime, 0.215)
    bus.connect(destination)
    echo.delayTime.value = 0.192
    room.gain.value = 0.157
    echo.connect(lintel).connect(room)
    room.connect(bus)
    room.connect(echo)

    function own(node: AudioScheduledSourceNode) {
      voices.add(node)
      node.onended = () => voices.delete(node)
    }
    function note(
      delay: number,
      f: number,
      volume: number,
      duration: number,
      x: number,
      attack = 0.007,
      bend?: number[],
    ) {
      const voice = context.createOscillator(),
        gain = context.createGain(),
        pan = context.createStereoPanner()
      const start = context.currentTime + delay + 0.007
      voice.frequency.value = f
      if (bend)
        bend.forEach((v, i) =>
          voice.frequency.linearRampToValueAtTime(f * v, start + (duration * i) / (bend.length - 1)),
        )
      gain.gain.setValueAtTime(0.00001, start)
      gain.gain.exponentialRampToValueAtTime(Math.max(0.00001, volume), start + attack)
      gain.gain.exponentialRampToValueAtTime(0.00001, start + duration)
      pan.pan.value = x
      voice.connect(gain).connect(pan).connect(bus)
      pan.connect(echo)
      own(voice)
      voice.start(start)
      voice.stop(start + duration + 0.037)
    }

    function air(f: number, width: number, x: number, amount: number, delay = 0, life = 0) {
      const source = context.createBufferSource(),
        filter = context.createBiquadFilter()
      const gain = context.createGain(),
        pan = context.createStereoPanner()
      const start = context.currentTime + 0.007 + delay
      source.buffer = noise
      source.loop = true
      filter.type = 'bandpass'
      filter.frequency.value = f
      filter.Q.value = width
      pan.pan.value = x
      source.connect(filter).connect(gain).connect(pan).connect(bus)
      if (life) {
        gain.gain.setValueAtTime(0.00001, start)
        gain.gain.linearRampToValueAtTime(amount, start + life * 0.109)
        gain.gain.exponentialRampToValueAtTime(0.00001, start + life)
        filter.frequency.exponentialRampToValueAtTime(f * 0.593, start + life)
      } else gain.gain.value = amount
      own(source)
      source.start(start, Math.random() * 3.571)
      if (life) source.stop(start + life + 0.037)
      return { gain: gain.gain, pan: pan.pan, frequency: filter.frequency }
    }
    function piano(f: number, v: number, x: number, delay = 0) {
      const decay = 2.71 + 260 / f
      for (const [k, level] of [1, 0.394, 0.206, 0.093, 0.067, 0.027].entries()) {
        const partial = k + 1
        note(
          delay,
          f * partial * Math.sqrt(1 + 0.000194 * k * k),
          v * level,
          decay / (1 + 0.518 * k),
          x,
          0.006,
        )
      }
      note(delay + 0.004, f * 1.0031, v * 0.217, decay * 0.839, x)
      air(803, 1.763, x, v * 0.67, delay, 0.063)
    }
    const channel = air(227, 0.911, -0.639, 0.049)
    const ropes = air(619, 1.66, 0.672, 0.029)
    const leaves = air(3068, 2.188, 0.207, 0.013)
    let then = -1
    move = () => {
      const time = context.currentTime
      if (time - then < 0.066) return
      then = time
      const set = (param: AudioParam, v: number) => param.setTargetAtTime(v, time, 0.236)
      set(channel.gain, sea * (0.134 + 0.062 * Math.sin(time * 0.903)))
      set(ropes.gain, (0.037 + 0.113 * wind) * (indoors ? 0.241 : 1))
      set(ropes.frequency, 547 + 331 * wind)
      set(leaves.gain, (0.009 + 0.042 * wind) * (indoors ? 0.36 : 1))
      set(channel.pan, -0.53 * bearing)
      set(ropes.pan, 0.431 * bearing)
    }
    move()
    let next = context.currentTime + 0.377,
      beat = 0,
      lap = next + 1.286,
      gull = next + 8.18
    function score() {
      if (context.state !== 'running' || document.hidden) return
      const t = context.currentTime
      if (t >= lap) {
        lap = t + 0.605 + Math.random() * 1.72
        const side = (Math.random() - 0.5) * 1.231
        air(516 + 277 * Math.random(), 0.883, side, 0.119 * sea, 0.01, 0.533)
        air(1377, 1.41, side, 0.061 * sea, 0.263, 0.251)
      }
      if (t >= gull) {
        const side = (Math.random() - 0.5) * 1.53
        gull = t + 10.271 + Math.random() * 17
        note(0.011, 673, 0.0091, 0.861, side, 0.113, [0.717, 1.133, 0.991, 0.731, 0.514])
        note(0.774, 603, 0.0081, 0.761, side, 0.123, [0.719, 1.196, 0.914, 0.692, 0.551])
      }
      if (next < t - 0.3) next = t
      if (next > t + 0.206) return
      const when = Math.max(0, next - t)
      const chord = refrain[Math.floor(beat / 3) % refrain.length]!
      const i = beat % 3
      const velocity = (rehearsing ? 0.0185 : indoors ? 0.0121 : 0.0297) * near
      const top = chord[2 + i]!
      if (i === 0) note(when, hz(chord[0]), velocity * 1.091, 2.488, -0.237, 0.063)
      else if (top) note(when, hz(chord[1]), velocity * 0.37, 1.476, -0.322, 0.036)
      if (top && !indoors) {
        const f = hz(top)
        piano(f, velocity * (i === 0 ? 1 : 0.727), 0.267, when)
        note(when + 0.009, f * 3.007, velocity * 0.089, 1.673, -0.164, 0.046)
      }
      next += 0.8
      beat++
    }
    score()
    const pulse = window.setInterval(score, 92)
    let lastClick = -1
    ask = (sound, value = 0) => {
      const pan = 0.381 * bearing
      const now = context.currentTime
      if (sound === 'keys') {
        piano(value, 0.123, 0.14)
        return
      }
      if (sound === 'bell') {
        const f = 344.92
        for (const [i, k] of [0.5, 1, 1.194, 1.497, 2.013, 2.574, 3.031, 3.926, 5.163].entries())
          note(
            0.0,
            f * k,
            [0.133, 0.173, 0.07, 0.04, 0.099, 0.024, 0.037, 0.019, 0.011][i]!,
            5.793 / (1 + i * 0.238),
            pan,
            0.004,
          )
        air(1862, 1.141, pan, 0.27, 0, 0.081)
      } else if (sound === 'ring' || sound === 'call') {
        const f = sound === 'call' ? 784 : hz([74, 78, 81][value]!)
        for (const [i, k] of [1, 2.014, 4.131, 6.617].entries())
          note(0, f * k, 0.127 / (1 + i * 2.81), 3 / (1 + i), pan)
      } else if (sound === 'finale') {
        for (const [i, n] of [50, 57, 62, 66, 69, 74, 78, 81].entries())
          piano(hz(n), 0.109 - i * 0.006, (i - 3.5) / 7, i * 0.121)
      } else if (sound === 'otter') {
        for (const d of [0, 0.198, 0.563])
          note(d, 818, 0.06, 0.183, pan, 0.032, [0.761, 1.29, 1.041, 0.678])
      } else if (sound === 'slide' || sound === 'wind') {
        air(sound === 'slide' ? 1051 : 1786, 0.798, pan, 0.188, 0, 0.869)
        if (sound === 'slide')
          for (const d of [0.021, 0.116, 0.211, 0.379]) air(1198, 1.462, pan, 0.164, d, 0.118)
      } else if (sound === 'wake') {
        air(633, 0.871, -pan, 0.26, 0, 0.42)
        note(0, 337, 0.042, 0.143, -pan, 0.031, [0.59, 0.731, 1.41])
      } else if (now - lastClick > 0.026) {
        lastClick = now
        const f = sound === 'step' ? 417 : sound === 'catch' ? 116 : 221
        const amplitude = sound === 'step' ? 0.048 : 0.114
        air(1236, 1.437, pan, amplitude * 2.716, 0, 0.061)
        note(0, f, amplitude, 0.203, pan, 0.003)
        note(0.012, f * 2.326, amplitude * 0.513, 0.131, pan, 0.006)
        if (sound === 'lever' || sound === 'catch') air(397, 0.772, pan, 0.236, 0.103, 0.211)
      }
    }
    return () => {
      clearInterval(pulse)
      move = undefined
      ask = undefined
      voices.forEach((source) => source.stop())
      voices.clear()
      bus.disconnect()
      room.disconnect()
    }
  }
  return {
    ambience,
    play: ((...event) => ask?.(...event)) as Trigger,
    mix(eye: Vector3, pivot: Vector3, windSpeed: number, show: boolean, inside: boolean) {
      const x = eye.x - pivot.x,
        z = eye.z - pivot.z
      bearing = z / Math.max(0.1, Math.hypot(x, z))
      wind = windSpeed
      rehearsing = show
      indoors = inside
      sea = (inside ? 0.42 : 0.91) * (0.356 + 0.453 * clamp((6 - pivot.y) / 6, 0, 1))
      near = 0.831 + clamp(1 - eye.distanceTo(pivot) / 32, 0, 0.431)
      move?.()
    },
  }
}
