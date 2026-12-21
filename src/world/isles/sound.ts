import type { SoundEnvironment } from '../../sound'
import type { Vector3 } from 'three'
import { clamp } from '../motion'
import { sequence } from '../craft'

export type Cue =
  | 'leaf'
  | 'foot'
  | 'tap'
  | 'turn'
  | 'brass'
  | 'glass'
  | 'water'
  | 'chime'
  | 'wood'
  | 'cloth'
  | 'voice'
  | 'flap'
  | 'steam'
  | 'strike'
  | 'spark'
  | 'answer'
  | 'finale'
  | 'horn'
  | 'key'
  | 'wire'
export type Song = ReturnType<typeof music>
type Score = {
  // Each row lasts 3.2 seconds. The first number is the bass, followed
  // by either a melody or rests. Effects use the same tuning.
  bars: number[][]
  timbre: 'celesta' | 'strings' | 'organ' | 'bell'
  location: [number, number, number]
  bed: [number, number, number]
  seed: number
}
export const hz = (n: number) => 440 * 2 ** ((n - 69) / 12)
export function music(score: Score) {
  let send: ((kind: Cue, value: number) => void) | undefined
  let update: (() => void) | undefined
  let outside = 1,
    left = -0.447,
    wind = 0,
    water = 0.217
  const environment: SoundEnvironment = (ctx, dst, noise) => {
    const random = sequence(score.seed)
    const out = ctx.createGain()
    out.connect(dst)
    out.gain.setValueAtTime(0.0001, ctx.currentTime)
    out.gain.setTargetAtTime(0.807, ctx.currentTime, 0.197)
    const filter = ctx.createBiquadFilter(),
      echo = ctx.createDelay(0.6),
      echoGain = ctx.createGain()
    echo.delayTime.value = score.timbre === 'organ' ? 0.337 : 0.239
    echoGain.gain.value = score.timbre === 'bell' ? 0.284 : 0.191
    filter.frequency.value = 2431
    echo.connect(filter).connect(echoGain).connect(out)
    echoGain.connect(echo)
    const live = new Set<AudioScheduledSourceNode>()
    function add<T extends AudioScheduledSourceNode>(node: T) {
      live.add(node)
      node.onended = () => live.delete(node)
      return node
    }
    function tone(
      t: number,
      f: number,
      d: number,
      level: number,
      x = 0,
      attack = 0.011,
      sweep?: number[],
    ) {
      if (level <= 0.00001) return
      const osc = add(ctx.createOscillator()),
        env = ctx.createGain(),
        pan = ctx.createStereoPanner()
      osc.frequency.value = f
      if (sweep)
        sweep.forEach((ratio, i) =>
          osc.frequency.linearRampToValueAtTime(ratio * f, t + (i * d) / (sweep.length - 1)),
        )
      pan.pan.value = clamp(x, -1, 1)
      env.gain.setValueAtTime(0.00001, t)
      env.gain.linearRampToValueAtTime(level, t + attack)
      env.gain.exponentialRampToValueAtTime(0.00001, t + d)
      osc.connect(env).connect(pan).connect(out)
      pan.connect(echo)
      osc.start(t)
      osc.stop(t + d + 0.012)
    }
    function texture(f: number, q: number, amp: number, x: number, life = 0) {
      const src = add(ctx.createBufferSource()),
        band = ctx.createBiquadFilter(),
        pan = ctx.createStereoPanner(),
        env = ctx.createGain()
      band.type = 'bandpass'
      band.frequency.value = f
      band.Q.value = q
      src.buffer = noise
      src.loop = true
      pan.pan.value = x
      src.connect(band).connect(env).connect(pan).connect(out)
      const t = ctx.currentTime + 0.007
      src.start(t, 4 * random())
      if (life) {
        env.gain.setValueAtTime(0.0001, t)
        env.gain.linearRampToValueAtTime(amp, t + life * 0.126)
        env.gain.exponentialRampToValueAtTime(0.0001, t + life)
        src.stop(t + life + 0.04)
      } else env.gain.value = amp
      return { amp: env.gain, x: pan.pan, f: band.frequency }
    }
    const spray = texture(score.bed[0], 0.821, 0.061, left)
    const tree = texture(score.bed[1], 0.789, 0.038, 0.431)
    const low = texture(score.bed[2], 0.914, 0.031, -0.223)
    const moment = (p: AudioParam, n: number) => p.setTargetAtTime(n, ctx.currentTime, 0.177)
    let now = -1
    update = () => {
      if (ctx.currentTime - now < 0.066) return
      now = ctx.currentTime
      moment(spray.amp, (0.042 + 0.132 * water) * outside)
      moment(spray.x, left)
      moment(tree.f, score.bed[1] * (1 + 0.176 * Math.cos(0.823 * now) + 0.341 * wind))
      moment(tree.amp, (0.032 + 0.067 * wind) * outside)
      moment(low.amp, 0.047 + 0.028 * Math.sin(0.61 * now))
    }
    function timbre(t: number, f: number, v: number, p: number, voice = score.timbre) {
      if (voice === 'organ') {
        for (const [i, r] of [1, 2.001, 3.001, 4.002, 6.002].entries())
          tone(t, f * r, 2.824 - i * 0.171, v / (1 + 1.68 * i), p, 0.164)
        tone(t, f * 0.997, 2.901, v * 0.42, p - 0.103, 0.248)
      } else if (voice === 'strings') {
        tone(t, f, 2.073, v, p, 0.008, [1.006, 1, 1])
        tone(t + 0.006, f * 2.002, 1.793, v * 0.363, p, 0.005)
        tone(t, f * 3.002, 1.067, v * 0.212, p, 0.004)
        tone(t, f * 5.071, 0.319, v * 0.09, p, 0.003)
      } else {
        const spectrum =
          voice === 'celesta' ? [1, 2.046, 3.926, 6.162] : [1, 1.004, 2.716, 3.872, 5.461]
        for (const [i, r] of spectrum.entries())
          tone(
            t,
            f * r,
            (voice === 'bell' ? 4.731 : 3.927) / (1 + 0.52 * i),
            v / (1 + 2 * i),
            p,
            0.005,
          )
      }
    }
    send = (kind, value) => {
      const t = ctx.currentTime + 0.009
      switch (kind) {
        case 'wire':
          tone(t, value, 2.64, 0.104, left, 0.007)
          tone(t, value * 2, 1.85, 0.041, left + 0.08, 0.004)
          tone(t, value * 3, 0.81, 0.019, left, 0.002)
          texture(1751, 0.731, 0.057, left, 0.064)
          break
        case 'key':
          timbre(t, value, 0.096, 0.041)
          break
        case 'horn':
          tone(t, 146.83, 0.884, 0.065, left, 0.1, [0.974, 1, 1.007, 0.983])
          tone(t, 220, 0.85, 0.039, left, 0.091)
          break
        case 'voice':
          tone(t, value || 732, 0.287, 0.041, 0.13, 0.033, [0.79, 0.97, 1.127, 1.232, 0.922, 0.821])
          tone(
            t + 0.193,
            (value || 732) * 1.04,
            0.191,
            0.019,
            0.16,
            0.026,
            [1.09, 1.189, 0.966, 0.743],
          )
          break
        case 'foot':
        case 'tap':
        case 'turn':
        case 'wood':
        case 'brass':
        case 'strike': {
          const f = { foot: 152, wood: 189, tap: 321, turn: 271, brass: 437, strike: 249 }[kind]
          tone(t, f, 0.213, 0.094, -0.119, 0.003, [1.053, 1, 0.976])
          tone(t, f * 2.781, 0.102, 0.047, 0.019, 0.003)
          if (kind === 'brass' || kind === 'strike') timbre(t + 0.016, f, 0.067, 0.23, 'bell')
          texture(f * 2.119, 0.711, 0.103, 0.093, 0.181)
          break
        }
        case 'glass':
        case 'chime':
        case 'answer':
        case 'spark':
          timbre(
            t,
            value || { glass: 932, chime: 659.255, answer: 523.251, spark: 783.991 }[kind],
            0.082,
            -0.23,
            kind === 'chime' ? 'bell' : 'celesta',
          )
          break
        case 'water':
          texture(964, 0.721, 0.13, left, 0.611)
          for (let j = 0; j < 5; j++)
            tone(t + 0.024 * j, 396 + j * 92, 0.15, 0.031, left, 0.009, [0.816, 1.023, 1.363])
          break
        case 'leaf':
        case 'steam':
        case 'cloth':
        case 'flap':
          texture(kind === 'steam' ? 3148 : 986, 0.863, 0.157, 0.17, kind === 'leaf' ? 1.23 : 0.514)
          break
        case 'finale':
          for (const [i, n] of [50, 57, 62, 66, 69, 74, 81].entries())
            timbre(t + 0.186 * i, hz(n), 0.069 - 0.003 * i, 0.168 * (i - 3))
          break
      }
    }
    let bar = 0,
      at = ctx.currentTime + 0.249
    function schedule() {
      if (ctx.state !== 'running' || at > ctx.currentTime + 1.261) return
      at = Math.max(at, ctx.currentTime + 0.012)
      const [bass, ...notes] = score.bars[bar % score.bars.length]!
      const base = hz(bass!)
      tone(at, base, 4.292, 0.039, -0.351, 0.136)
      tone(at + 0.166, base * 1.5, 3.759, 0.016, -0.173, 0.176)
      notes.forEach((n, i) => {
        if (n)
          timbre(at + 0.031 + (i * 3.2) / notes.length, hz(n), 0.034 - 0.0027 * i, 0.383 - 0.148 * i)
      })
      if (score.timbre === 'strings' && bar % 4 === 2) {
        const n = 1517 + random() * 419
        for (let i = 0; i < 4; i++)
          tone(
            at + 1.274 + 0.169 * i,
            n + i * 91,
            0.286,
            0.011 * outside,
            -0.61,
            0.033,
            [0.87, 1.181, 1.108, 1.22, 0.931],
          )
      }
      if (score.timbre === 'celesta') {
        for (let j = 0; j < 7; j++)
          tone(
            at + 0.17 * j + 0.441,
            3713 + 21 * j,
            0.173,
            0.0037 * outside,
            0.61,
            0.029,
            [1.019, 0.984, 1.014],
          )
      }
      if (score.timbre === 'organ' && bar % 3 === 2)
        tone(at + 1.137, 181, 1.464, 0.021, 0.414, 0.211, [0.987, 1, 0.976])
      at += 3.2
      bar++
    }
    schedule()
    const id = window.setInterval(schedule, 203)
    return () => {
      window.clearInterval(id)
      for (const source of live) source.stop()
      live.clear()
      out.disconnect()
      echoGain.disconnect()
      send = update = undefined
    }
  }
  return {
    environment,
    play(kind: Cue, n = 0) {
      send?.(kind, n)
    },
    mix(eye: Vector3, target: Vector3, gust: number, inside: boolean) {
      const [x, y, z] = score.location
      const bearing = Math.atan2(eye.x - target.x, eye.z - target.z)
      left = clamp(
        ((x - target.x) * Math.cos(bearing) - (z - target.z) * Math.sin(bearing)) * 0.127,
        -0.809,
        0.809,
      )
      water = clamp(6.78 / (1 + Math.hypot(eye.x - x, eye.y - y, eye.z - z)), 0.073, 1)
      wind = gust
      outside = inside ? 0.26 : 1
      update?.()
    },
  }
}
