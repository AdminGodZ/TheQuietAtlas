import type { Vector3 } from 'three'
import type { SoundEnvironment } from '../../sound'
import type { Cue } from './mechanism'
import { clamp } from '../../world/motion'

type Effect =
  Cue | 'slip' | 'yuzu' | 'paw' | 'bamboo' | 'ceramic' | 'gust' | 'porch' | 'windbells' | 'splash'
const pitch = (n: number) => 440 * 2 ** ((n - 69) / 12)
// A twelve-bar answer and return, 4 beats per bar. Notes are scheduled
// from the audio clock so even a long frame won't quantize the melody.
const reed = [
  [50, 57, 66, 69, 74, 0],
  [45, 57, 64, 66, 69, 0],
  [47, 54, 62, 64, 66, 69],
  [43, 50, 62, 0, 59, 0],
  [50, 57, 69, 71, 74, 76],
  [45, 52, 73, 71, 69, 0],
  [47, 54, 66, 69, 64, 0],
  [40, 47, 59, 0, 62, 64],
  [43, 50, 67, 66, 64, 0],
  [42, 49, 66, 69, 74, 0],
  [45, 52, 76, 73, 69, 64],
  [38, 50, 62, 66, 62, 0],
] as const
type Play = (name: Effect, amount?: number) => void

export function bathSound() {
  let send: Play | undefined
  let update: (() => void) | undefined
  let outside = 1,
    distance = 0.31,
    pan = -0.52,
    breeze = 0,
    side = 0.4
  const ambience: SoundEnvironment = (audio, out, noise) => {
    const bus = audio.createGain()
    bus.gain.setValueAtTime(0.00001, audio.currentTime)
    bus.gain.setTargetAtTime(0.869, audio.currentTime, 0.286)
    bus.connect(out)
    const delay = audio.createDelay(0.5),
      returnGain = audio.createGain(),
      roll = audio.createBiquadFilter()
    delay.delayTime.value = 0.217
    roll.type = 'lowpass'
    roll.frequency.value = 2171
    returnGain.gain.value = 0.191
    delay.connect(roll).connect(returnGain).connect(bus)
    returnGain.connect(delay)
    const sources = new Set<AudioScheduledSourceNode>()
    function own(node: AudioScheduledSourceNode) {
      node.onended = () => sources.delete(node)
      sources.add(node)
    }
    const tick = () => audio.currentTime + 0.009
    function tone(
      hz: number,
      level: number,
      length: number,
      start = 0,
      where = 0,
      attack = 0.009,
      bend?: number[],
    ) {
      const node = audio.createOscillator(),
        v = audio.createGain(),
        p = audio.createStereoPanner()
      const t = tick() + Math.max(0, start)
      node.frequency.value = hz
      if (bend)
        bend.forEach((b, i) =>
          node.frequency.linearRampToValueAtTime(hz * b, t + (length * i) / (bend.length - 1)),
        )
      v.gain.setValueAtTime(0.000017, t)
      v.gain.exponentialRampToValueAtTime(Math.max(0.000017, level), t + attack)
      v.gain.exponentialRampToValueAtTime(0.000017, t + length)
      p.pan.value = where
      node.connect(v).connect(p).connect(bus)
      p.connect(delay)
      own(node)
      node.start(t)
      node.stop(t + length + 0.015)
    }
    function wash(hz: number, q: number, level: number, where: number, len = 0, later = 0) {
      const source = audio.createBufferSource(),
        v = audio.createGain(),
        band = audio.createBiquadFilter(),
        p = audio.createStereoPanner()
      source.buffer = noise
      source.loop = true
      const t = tick() + later
      band.type = 'bandpass'
      band.Q.value = q
      band.frequency.value = hz
      p.pan.value = where
      source.connect(band).connect(v).connect(p).connect(bus)
      own(source)
      source.start(t, (hz * 0.0081) % 4.5)
      if (len) {
        v.gain.setValueAtTime(0.0001, t)
        v.gain.linearRampToValueAtTime(level, t + Math.min(len * 0.181, 0.067))
        v.gain.exponentialRampToValueAtTime(0.0001, t + len)
        source.stop(t + len + 0.01)
      } else v.gain.value = level
      return { v: v.gain, p: p.pan, f: band.frequency }
    }
    const river = wash(1091, 0.682, 0.037, -0.4),
      stones = wash(2611, 1.061, 0.019, -0.7)
    const trees = wash(489, 0.816, 0.035, 0.362)
    function to(p: AudioParam, n: number) {
      p.setTargetAtTime(n, audio.currentTime, 0.21)
    }
    let old = 0
    update = () => {
      if (audio.currentTime - old < 0.081) return
      old = audio.currentTime
      to(river.p, pan)
      to(stones.p, pan * 0.783)
      to(river.v, outside * (0.037 + 0.106 * distance))
      to(stones.v, outside * (0.012 + 0.018 * distance))
      to(stones.f, 2179 + 581 * Math.sin(old * 0.467))
      to(trees.v, 0.022 + outside * (0.031 + 0.077 * breeze))
      to(trees.p, side)
    }
    const pluck = (note: number, t: number, volume: number, x: number) => {
      const f = pitch(note)
      tone(f, volume, 2.613, t, x, 0.009, [1.009, 1, 1, 1])
      tone(f * 2.001, volume * 0.324, 1.723, t, x, 0.006)
      tone(f * 3.004, volume * 0.188, 0.991, t, x, 0.004)
      tone(f * 5.039, volume * 0.064, 0.548, t, x, 0.003)
    }
    const ring = (hz: number, t: number, volume: number, x: number) => {
      for (const [ratio, weight, length] of [
        [1, 0.92, 4.243],
        [1.006, 0.378, 3.118],
        [2.741, 0.152, 2.122],
        [4.913, 0.092, 1.663],
      ] as const)
        tone(hz * ratio, volume * weight, length, t, x, 0.005)
    }
    function squeak(t: number, x: number) {
      tone(593, 0.044, 0.27, t, x, 0.019, [1, 0.953, 1.221, 1.153, 0.816, 0.712])
      tone(829, 0.019, 0.176, t + 0.212, x, 0.038, [1, 0.862, 1.167, 0.797])
    }
    send = (kind, n = 0) => {
      if (kind === 'lever' || kind === 'blocked' || kind === 'bamboo' || kind === 'lock') {
        const f = kind === 'bamboo' ? 247 : kind === 'blocked' ? 167 : kind === 'lock' ? 523 : 341
        const x = kind === 'bamboo' ? side : (n - 2.5) * 0.173
        tone(f, 0.137, 0.342, 0, x, 0.003, [1.044, 1, 0.989])
        tone(f * 2.92, 0.051, 0.172, 0.005, x, 0.002)
        wash(991, 0.626, 0.129, x, 0.143)
        if (kind === 'bamboo') tone(f * 1.469, 0.061, 0.236, 0.052, x)
      }
      if (kind === 'chime') {
        ring(146.83, 0, 0.124, 0)
        ;[62, 66, 69, 74, 78, 83, 86].forEach((m, i) =>
          pluck(m, 0.313 + i * 0.118, 0.079 - i * 0.004, -0.55 + i * 0.151),
        )
      }
      if (kind === 'return' || kind === 'slip') wash(694, 0.936, 0.109, -0.14, 0.612)
      if (kind === 'paw') squeak(0.031, -0.148)
      if (kind === 'ceramic') ring(886.31, 0.023, 0.059, -0.061)
      if (kind === 'windbells' || kind === 'porch') {
        const notes = kind === 'windbells' ? [74, 78, 81, 86, 83] : [69]
        notes.forEach((note, i) => ring(pitch(note), i * 0.128, 0.067 - i * 0.006, 0.214 - i * 0.083))
      }
      if (kind === 'gust') wash(1127, 0.811, 0.061, 0.273, 1.413)
      if (['splash', 'yuzu', 'paw', 'water'].includes(kind)) {
        const life = kind === 'water' ? n + 0.28 : 0.448
        wash(977, 0.774, 0.119, 0, life)
        for (let j = 0; j < 5; j++)
          tone(353 + j * 114, 0.034, 0.118, (j * life) / 7, 0.051 * j, 0.004, [0.91, 1.073, 1.268])
      }
    }
    let bar = 0,
      time = audio.currentTime + 0.328
    function schedule() {
      if (time - audio.currentTime > 1.39) return
      if (time < audio.currentTime) time = audio.currentTime + 0.009
      const t = time - audio.currentTime,
        notes = reed[bar % reed.length]!
      const [bass, fifth] = notes
      pluck(bass, t, 0.045, -0.284)
      pluck(fifth, t + 0.811, 0.027, 0.391)
      tone(pitch(bass) / 2, 0.029, 4.817, t, -0.181, 0.482)
      for (let k = 2; k < notes.length; k++) {
        const note = notes[k]!
        if (!note) continue
        const offset = t + [0, 0, 0.271, 1.091, 1.612, 2.367][k]!
        pluck(note, offset, 0.042 - 0.003 * k, 0.413 - 0.117 * k)
        if (k === 2 && bar % 2 === 0)
          tone(
            pitch(note) * 0.998,
            0.021,
            2.993,
            offset + 0.036,
            0.265,
            0.28,
            [0.983, 1, 1.003, 0.998, 0.994],
          )
      }
      if (bar % 4 === 1) {
        const x = bar % 8 === 1 ? 0.662 : -0.733
        for (let i = 0; i < 3; i++)
          tone(
            1719 + 127 * i,
            0.0088 * outside,
            0.324,
            t + i * 0.167 + 0.43,
            x,
            0.037,
            [0.864, 1.068, 0.947, 1.177, 0.921, 0.722],
          )
      }
      if (bar % 6 === 4) ring(1174, t + 1.774, 0.011 * outside, -0.61)
      time += 3.2
      bar++
    }
    schedule()
    const id = window.setInterval(schedule, 237)
    return () => {
      window.clearInterval(id)
      for (const source of sources) source.stop()
      sources.clear()
      bus.disconnect()
      returnGain.disconnect()
      send = undefined
      update = undefined
    }
  }
  return {
    ambience,
    play: ((name, n) => send?.(name, n)) as Play,
    mix(camera: Vector3, target: Vector3, wind: number, room: boolean) {
      const yaw = Math.atan2(camera.x - target.x, camera.z - target.z)
      outside = room ? 0.208 : 1
      distance = clamp(
        5.876 / (1 + Math.hypot(camera.x + 7, camera.y - 3.427, camera.z - 1.416)),
        0.04,
        1,
      )
      pan = clamp(
        ((-7 - target.x) * Math.cos(yaw) - (1.416 - target.z) * Math.sin(yaw)) * 0.082,
        -0.849,
        0.849,
      )
      side = clamp(
        ((7.231 - target.x) * Math.cos(yaw) - (1.3 - target.z) * Math.sin(yaw)) * 0.083,
        -0.851,
        0.851,
      )
      breeze = wind
      update?.()
    },
  }
}
