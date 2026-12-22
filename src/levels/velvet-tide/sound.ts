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

export function theatreSound() {
  let ask: Trigger | undefined
  let move: (() => void) | undefined
  let wind = 0,
    sea = 0.5,
    near = 0.65,
    bearing = 0,
    rehearsing = false,
    indoors = false
  const ambience: SoundEnvironment = (context, destination, noise, scene) => {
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
          voice.frequency.linearRampToValueAtTime(
            f * v,
            start + (duration * i) / (bend.length - 1),
          ),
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
    const channel = air(227, 0.911, -0.639, 0.049 * scene.waveGain)
    const ropes = air(619, 1.66, 0.672, 0.029)
    const leaves = air(3068, 2.188, 0.207, 0.013)
    let then = -1
    move = () => {
      const time = context.currentTime
      if (time - then < 0.066) return
      then = time
      const set = (param: AudioParam, v: number) => param.setTargetAtTime(v, time, 0.236)
      scene.perspective(-0.53 * bearing, sea, wind, indoors)
      scene.orchestra.out.gain.setTargetAtTime(
        near * (rehearsing ? 0.38 : indoors ? 0.57 : 1),
        time,
        0.24,
      )
      set(channel.gain, scene.waveGain * sea * (0.134 + 0.062 * Math.sin(time * 0.903)))
      set(ropes.gain, (0.037 + 0.113 * wind) * (indoors ? 0.241 : 1))
      set(ropes.frequency, 547 + 331 * wind)
      set(leaves.gain, (0.009 + 0.042 * wind) * (indoors ? 0.36 : 1))
      set(channel.pan, -0.53 * bearing)
      set(ropes.pan, 0.431 * bearing)
    }
    move()
    let lap = context.currentTime + 1.286,
      gull = context.currentTime + 8.18
    function harbour() {
      if (context.state !== 'running' || document.hidden) return
      const t = context.currentTime
      if (t >= lap) {
        lap = t + 0.605 + Math.random() * 1.72
        const side = (Math.random() - 0.5) * 1.231
        const swell = sea * scene.waveGain
        air(516 + 277 * Math.random(), 0.883, side, 0.119 * swell, 0.01, 0.533)
        air(1377, 1.41, side, 0.061 * swell, 0.263, 0.251)
      }
      if (t >= gull) {
        const side = (Math.random() - 0.5) * 1.53
        gull = t + 10.271 + Math.random() * 17
        note(0.011, 673, 0.0091, 0.861, side, 0.113, [0.717, 1.133, 0.991, 0.731, 0.514])
        note(0.774, 603, 0.0081, 0.761, side, 0.123, [0.719, 1.196, 0.914, 0.692, 0.551])
      }
    }
    const pulse = window.setInterval(harbour, 227)
    let lastClick = -1
    ask = (sound, value = 0) => {
      const pan = 0.381 * bearing
      const now = context.currentTime
      if (sound === 'keys') {
        scene.duck(1.4, 0.225)
        scene.fx.play('piano', 69 + 12 * Math.log2(value / 440), now + 0.006, 3.167, 0.517, pan)
        scene.detail('pin', 0.068, 0.83, pan, 0, 0.08)
        return
      }
      if (sound === 'bell') {
        scene.detail('bell', 0.26, 0.84, pan)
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
        scene.duck(0.7)
        const f = sound === 'call' ? 784 : hz([74, 78, 81][value]!)
        for (const [i, k] of [1, 2.014, 4.131, 6.617].entries())
          note(0, f * k, 0.127 / (1 + i * 2.81), 3 / (1 + i), pan)
      } else if (sound === 'finale') {
        scene.play('finale')
      } else if (sound === 'otter') {
        for (const d of [0, 0.198, 0.563])
          note(d, 818, 0.06, 0.183, pan, 0.032, [0.761, 1.29, 1.041, 0.678])
      } else if (sound === 'slide' || sound === 'wind') {
        scene.detail(sound === 'slide' ? 'swish' : 'fabric', 0.21, 0.75, pan)
        air(sound === 'slide' ? 1051 : 1786, 0.798, pan, 0.188, 0, 0.869)
        if (sound === 'slide')
          for (const d of [0.021, 0.116, 0.211, 0.379]) air(1198, 1.462, pan, 0.164, d, 0.118)
      } else if (sound === 'wake') {
        air(633, 0.871, -pan, 0.26, 0, 0.42)
        note(0, 337, 0.042, 0.143, -pan, 0.031, [0.59, 0.731, 1.41])
      } else if (now - lastClick > 0.026) {
        lastClick = now
        scene.detail(
          sound === 'step' ? 'step' : sound === 'wood' ? 'board' : 'bolt',
          0.235,
          sound === 'catch' ? 0.78 : 1.08,
          pan,
        )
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
