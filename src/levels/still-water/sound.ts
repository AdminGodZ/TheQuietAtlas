import type { SoundEnvironment } from '../../sound'
import type { WorldContext } from '../../game/types'
import type { Harbor } from './simulation'
import type { Impact } from '../../physics/world'
import { clamp } from '../../world/motion'
import shore from '../../assets/still-water/shore.mp3?url'

// SoundsLikeYukon, Water lapping at shore on McClintock Bay (CC0).
// Keep the recording off the critical path. A muted player makes no request.
const clips = new WeakMap<AudioContext, Promise<AudioBuffer>>()
function inlet(c: AudioContext) {
  let p = clips.get(c)
  if (!p) {
    p = fetch(shore)
      .then((r) => {
        if (!r.ok) throw Error('Lake recording unavailable')
        return r.arrayBuffer()
      })
      .then((bytes) => c.decodeAudioData(bytes))
    clips.set(c, p)
    p.catch(() => clips.delete(c))
  }
  return p
}

type Cue =
  | 'brass'
  | 'chime'
  | 'bump'
  | 'glass'
  | 'bell'
  | 'wood'
  | 'rustle'
  | 'tea'
  | 'knocker'
  | 'water'
  | 'creak'
type Source = { x: number; z: number }
type Play = (kind: Cue, at: Source, strength?: number) => void
export function lakeside(world: WorldContext) {
  let play: Play | undefined
  let setScene: ((sim: Harbor, gust: number, room: boolean) => void) | undefined
  const cast = (p: Source) => {
    const a = world.camera,
      b = world.target
    const dx = a.x - b.x,
      dz = a.z - b.z
    const lateral = ((p.x - b.x) * dz - (p.z - b.z) * dx) / Math.max(0.1, Math.hypot(dx, dz))
    return clamp(lateral / Math.max(3.45, 0.292 * a.distanceTo(b)), -0.9, 0.9)
  }
  const ambience: SoundEnvironment = (ctx, out, noise, scene) => {
    let live = true
    const bus = ctx.createGain(),
      walls = ctx.createDelay(),
      tone = ctx.createBiquadFilter(),
      echo = ctx.createGain()
    const sources = new Set<AudioScheduledSourceNode>()
    const wet = ctx.createGain(),
      muffle = ctx.createBiquadFilter()
    muffle.frequency.value = 13800
    bus.gain.value = 0
    bus.gain.setTargetAtTime(0.82, ctx.currentTime, 0.344)
    bus.connect(out)
    walls.delayTime.value = 0.175
    tone.frequency.value = 1645
    echo.gain.value = 0.162
    walls.connect(tone).connect(echo).connect(bus)
    echo.connect(walls)
    wet.gain.value = 0.942
    wet.connect(muffle).connect(bus)
    const track = (n: AudioScheduledSourceNode) => {
      sources.add(n)
      n.onended = () => sources.delete(n)
    }
    inlet(ctx)
      .then((buffer) => {
        if (!live) return
        const s = ctx.createBufferSource()
        s.buffer = buffer
        s.loop = true
        const fade = ctx.createGain()
        fade.gain.value = 0
        fade.gain.setTargetAtTime(scene.waveGain, ctx.currentTime, 0.78)
        s.connect(fade).connect(wet)
        track(s)
        s.start()
      })
      .catch(() => {
        /* Wind and contact sounds work even on a host without MP3. */
      })
    function air(hz: number, q: number, level: number) {
      const f = ctx.createBiquadFilter(),
        p = ctx.createStereoPanner(),
        vol = ctx.createGain(),
        s = ctx.createBufferSource()
      s.buffer = noise
      s.loop = true
      f.type = 'bandpass'
      f.frequency.value = hz
      f.Q.value = q
      vol.gain.value = level
      s.connect(f).connect(vol).connect(p).connect(bus)
      track(s)
      s.start(0, Math.random() * noise.duration)
      return { pan: p.pan, level: vol.gain, tone: f.frequency }
    }
    const tree = air(1440, 0.72, 0.025),
      river = air(689, 0.93, 0.018),
      wind = air(252, 0.67, 0.08)
    function voice(
      at: number,
      to: AudioNode,
      hz: number,
      amp: number,
      duration: number,
      noiseQ = 0,
      end = hz,
    ) {
      const env = ctx.createGain()
      env.gain.setValueAtTime(0, at)
      env.gain.linearRampToValueAtTime(amp, at + Math.min(0.016, duration * 0.039))
      env.gain.exponentialRampToValueAtTime(0.00001, at + duration)
      env.connect(to)
      if (noiseQ > 0) {
        const s = ctx.createBufferSource(),
          f = ctx.createBiquadFilter()
        f.type = 'bandpass'
        f.frequency.setValueAtTime(hz, at)
        f.frequency.exponentialRampToValueAtTime(end, at + duration)
        f.Q.value = noiseQ
        s.buffer = noise
        s.connect(f).connect(env)
        track(s)
        s.start(at, Math.random() * (noise.duration - duration))
        s.stop(at + duration + 0.01)
      } else {
        const s = ctx.createOscillator()
        s.frequency.setValueAtTime(hz, at)
        s.frequency.exponentialRampToValueAtTime(end, at + duration)
        s.connect(env)
        track(s)
        s.start(at)
        s.stop(at + duration + 0.01)
      }
    }
    const last = new Map<Cue, number>()
    play = (kind, at, strength = 1) => {
      const t = ctx.currentTime + 0.006
      if (t - (last.get(kind) ?? -1) < (kind === 'bell' ? 0.24 : kind === 'creak' ? 0.65 : 0.066))
        return
      last.set(kind, t)
      const p = ctx.createStereoPanner()
      p.pan.value = cast(at)
      p.connect(bus)
      p.connect(walls)
      const scale = Math.sqrt(clamp(strength, 0.04, 1.4))
      const material = {
        brass: 'metal',
        tea: 'cup',
        glass: 'glass',
        bell: 'bell',
        wood: 'board',
        knocker: 'door',
        creak: 'hinge',
        bump: 'oak',
        rustle: 'fabric',
        water: 'splash',
        chime: 'pin',
      } as const
      scene.detail(
        material[kind],
        (kind === 'water' ? 0.076 : 0.21) * scale,
        kind === 'rustle' ? 0.72 : 1,
        p.pan.value,
        0,
        kind === 'water' ? 0.28 : 0.63,
      )
      const sound = (hz: number, a: number, d: number, delay = 0, q = 0, end = hz) =>
        voice(t + delay, p, hz, a * scale, d, q, end)
      switch (kind) {
        case 'bell':
          for (const [j, hz] of [782, 785.3, 1261, 2107, 3181, 4574].entries()) {
            sound(hz, [0.102, 0.054, 0.043, 0.027, 0.015, 0.008][j]!, 4.48 / (1 + j * 0.49))
          }
          sound(3170, 0.164, 0.129, 0, 1.6)
          break
        case 'brass':
          sound(3211, 0.207, 0.071, 0, 0.76)
          sound(1654, 0.062, 0.162)
          sound(3901, 0.051, 0.104)
          sound(415, 0.044, 0.12)
          break
        case 'tea':
        case 'glass':
        case 'chime': {
          const f = (kind === 'tea' ? 694 : kind === 'glass' ? 956 : 1194) * (1 + 0.023 * at.x)
          sound(f, 0.066, 0.673)
          sound(f * 2.62, 0.047, 0.291)
          sound(f * 3.97, 0.027, 0.163)
          sound(f * 3.4, 0.11, 0.068, 0, 1.36)
          break
        }
        case 'knocker':
          for (const dt of [0, 0.178]) {
            sound(147, 0.13, 0.34, dt, 0, 115)
            sound(274, 0.076, 0.173, dt)
            sound(623, 0.417, 0.126, dt, 0.92)
            sound(1820, 0.031, 0.278, dt)
          }
          break
        case 'wood':
        case 'bump':
          sound(118, 0.142, 0.341, 0, 0, 82)
          sound(283, 0.078, 0.239)
          sound(735, 0.314, 0.218, 0, 1.73)
          break
        case 'water':
          sound(883, 0.159, 0.638, 0, 0.63, 327)
          for (let i = 0; i < 5; i++) {
            const f = 410 + Math.random() * 525
            sound(f, 0.014, 0.111, 0.053 + i * 0.029, 0, f * 1.71)
          }
          break
        case 'creak':
          sound(304, 0.132, 0.591, 0, 4.87, 462)
          sound(214, 0.032, 0.321, 0, 0, 237)
          sound(426, 0.013, 0.296, 0.091, 0, 376)
          break
        case 'rustle':
          sound(2197, 0.081, 1.681, 0, 0.71, 845)
          sound(816, 0.137, 1.123, 0.095, 1.02, 1617)
      }
    }
    let lastFrame = -1,
      prevTick = 0
    setScene = (sim, gust, room) => {
      const t = ctx.currentTime
      if (t - lastFrame < 0.073) return
      lastFrame = t
      const set = (p: AudioParam, v: number) => p.setTargetAtTime(v, t, 0.176)
      const open = room ? 0.361 : 1
      const phase = 0.5 + 0.44 * Math.sin(sim.physics.time * 0.524)
      const speed = Math.abs(sim.rotor.angvel().x)
      const boat = sim.boat.translation()
      const drift = sim.boat.linvel()
      scene.perspective(cast(sim.rotor.translation()), speed * 0.22, gust, room)
      set(wet.gain, open * 1.146)
      set(muffle.frequency, room ? 1617 : 14200)
      set(walls.delayTime, room ? 0.063 : 0.181)
      set(tree.pan, cast({ x: -5.3, z: 0.04 }))
      set(tree.tone, 1380 + 520 * phase + 641 * gust)
      set(tree.level, open * (0.014 + 0.022 * phase + 0.133 * gust))
      set(wind.level, open * (0.067 + 0.061 * phase + 0.095 * gust))
      set(wind.tone, 221 + gust * 180 + 93 * phase)
      set(river.pan, cast(sim.rotor.translation()))
      set(river.level, open * (0.023 + Math.min(0.174, 0.077 * speed)))
      if (Math.hypot(drift.x, drift.z) > 0.549) play?.('creak', boat, 0.524)
      const q = sim.rotor.rotation()
      const tooth = Math.floor((24 * Math.atan2(q.x, q.w)) / Math.PI)
      if (speed > 0.31 && tooth !== prevTick)
        play?.('water', sim.rotor.translation(), speed * 0.218)
      prevTick = tooth
    }
    return () => {
      live = false
      play = setScene = undefined
      for (const s of sources) {
        s.stop()
        s.disconnect()
      }
      sources.clear()
      echo.disconnect()
      bus.disconnect()
      wet.disconnect()
    }
  }
  return {
    ambience,
    cue: (...args: Parameters<Play>) => play?.(...args),
    update: (sim: Harbor, gust: number, room: boolean) => setScene?.(sim, gust, room),
    contact({ a, b, point, speed }: Impact) {
      if (!play || speed < 0.2 || a === 'table' || b === 'table') return
      if (a.startsWith('bob-') || b.startsWith('bob-')) play('brass', point, speed * 0.245)
      else if (a.startsWith('float-') || b.startsWith('float-')) play('glass', point, speed)
      else play('bump', point, speed * 1.634)
    },
  }
}
