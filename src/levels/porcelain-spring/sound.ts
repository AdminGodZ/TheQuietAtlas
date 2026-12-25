import type { Vector3 } from 'three'
import type { SoundEnvironment } from '../../sound'
import type { Cue } from '../../audio/effects'
import { clamp } from '../../world/motion'

type Effect =
  | Cue
  | 'slip'
  | 'yuzu'
  | 'paw'
  | 'bamboo'
  | 'ceramic'
  | 'gust'
  | 'porch'
  | 'windbells'
  | 'paper'
  | 'reveal'
// What each painting sings as it comes together: one more bell every time.
const songs = [
  [62, 69, 74, 76, 81],
  [59, 66, 71, 74, 78, 83],
  [50, 62, 69, 74, 78, 81, 86],
]
const pitch = (n: number) => 440 * 2 ** ((n - 69) / 12)
type Play = (name: Effect, amount?: number) => void

export type BathSound = ReturnType<typeof bathSound>
export function bathSound() {
  let send: Play | undefined
  let update: (() => void) | undefined
  let indoors = false,
    outside = 1,
    distance = 0.31,
    pan = -0.52,
    breeze = 0,
    side = 0.4
  const environment: SoundEnvironment = (audio, out, noise, scene) => {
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
      scene.perspective(pan, distance, breeze, indoors)
      to(river.p, pan)
      to(stones.p, pan * 0.783)
      to(river.v, outside * (0.037 + 0.106 * distance))
      to(stones.v, outside * (0.012 + 0.018 * distance))
      to(stones.f, 2179 + 581 * Math.sin(old * 0.467))
      to(trees.v, 0.022 + outside * (0.031 + 0.077 * breeze))
      to(trees.p, side)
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
      if (kind === 'finale') return scene.play('finale')
      if (kind === 'water') kind = 'splash'
      if (kind === 'bamboo') scene.detail('block', 0.264, 1.32)
      if (kind === 'slip') scene.detail('swish', 0.244, 0.75)
      if (kind === 'paper') {
        scene.detail('paper', 0.27, 0.86 + 0.07 * n)
        tone(196 + 31 * n, 0.041, 0.31, 0, [-0.31, 0.38, -0.52][n], 0.012, [1.03, 1, 0.98])
      }
      if (kind === 'ceramic' || kind === 'porch') scene.detail('cup', 0.27, 1.17)
      if (kind === 'yuzu' || kind === 'paw' || kind === 'splash')
        scene.detail('splash', 0.227, 1.33, pan, 0, 0.42)
      if (kind === 'bamboo') {
        tone(247, 0.137, 0.342, 0, side, 0.003, [1.044, 1, 0.989])
        tone(247 * 2.92, 0.051, 0.172, 0.005, side, 0.002)
        tone(247 * 1.469, 0.061, 0.236, 0.052, side)
        wash(991, 0.626, 0.129, side, 0.143)
      }
      if (kind === 'reveal') {
        const song = songs[n] ?? songs[0]!
        song.forEach((note, i) =>
          ring(pitch(note), 0.11 + i * 0.17, 0.082 - i * 0.006, 0.3 - i * 0.11),
        )
        wash(1467, 0.571, 0.058, 0, 2.31, 0.94)
        scene.detail('swish', 0.231, 0.59)
      }
      if (kind === 'slip') wash(694, 0.936, 0.109, -0.14, 0.612)
      if (kind === 'paw') squeak(0.031, -0.148)
      if (kind === 'ceramic') ring(886.31, 0.023, 0.059, -0.061)
      if (kind === 'windbells' || kind === 'porch') {
        const notes = kind === 'windbells' ? [74, 78, 81, 86, 83] : [69]
        notes.forEach((note, i) =>
          ring(pitch(note), i * 0.128, 0.067 - i * 0.006, 0.214 - i * 0.083),
        )
      }
      if (kind === 'gust') wash(1127, 0.811, 0.061, 0.273, 1.413)
      if (['splash', 'yuzu', 'paw'].includes(kind)) {
        const life = 0.448
        wash(977, 0.774, 0.119, 0, life)
        for (let j = 0; j < 5; j++)
          tone(353 + j * 114, 0.034, 0.118, (j * life) / 7, 0.051 * j, 0.004, [0.91, 1.073, 1.268])
      }
    }
    return () => {
      for (const source of sources) source.stop()
      sources.clear()
      bus.disconnect()
      returnGain.disconnect()
      send = undefined
      update = undefined
    }
  }
  return {
    environment,
    play: ((name, n) => send?.(name, n)) as Play,
    mix(camera: Vector3, target: Vector3, wind: number, room: boolean) {
      const yaw = Math.atan2(camera.x - target.x, camera.z - target.z)
      indoors = room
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
