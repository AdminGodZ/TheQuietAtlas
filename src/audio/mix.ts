import { effect, menu, type Cue, type MenuCue } from './effects'
import { gain, hz, Library, Players, type Clip, type Field, type Instrument } from './players'
import { callers, ensemble, measure } from './performance'
import { scores, type Place, type Score } from './scores'

// Both the reflections and their decay scale with the space, from a dry
// workshop to a cathedral. Route the return through the same fade as the
// dry signal so even a long organ chord cannot ring into the next world.
function hall(ctx: BaseAudioContext, to: AudioNode, space: number) {
  const rate = ctx.sampleRate
  const size = space / 0.6
  const impulse = ctx.createBuffer(2, Math.ceil(3.25 * size * rate), rate)
  for (let ear = 0; ear < 2; ear++) {
    const data = impulse.getChannelData(ear)
    let low = 0
    for (let i = Math.floor(0.037 * size * rate); i < data.length; i++) {
      const t = i / (size * rate),
        white = Math.random() * 2 - 1
      low += 0.24 * (white - low)
      data[i] = low * Math.exp(-2.25 * t) + white * 0.24 * Math.exp(-6 * t)
    }
    for (const [i, ms] of [17, 29, 41, 53, 77, 103].entries())
      data[Math.round(((ms + ear * (i % 2 ? 3 : -4)) * size * rate) / 1000)] = 3.2 / (1 + i * 0.4)
  }
  const reverb = ctx.createConvolver()
  reverb.buffer = impulse
  reverb.connect(to)
  return reverb
}

const dragSounds: Record<string, Clip> = {
  atlas: 'cog',
  book: 'page',
  log: 'paper',
  door: 'hinge',
  doors: 'hinge',
  drawer: 'hinge',
  cabinet: 'hinge',
  shutter: 'hinge',
  block: 'board',
  sled: 'snow',
  ice: 'ice',
  bin: 'board',
  bridge: 'hinge',
  wind: 'fabric',
  dress: 'fabric',
  awning: 'fabric',
  curtain: 'swish',
  fan: 'swish',
  shoji: 'swish',
  globe: 'cog',
  telescope: 'cog',
  valve: 'cog',
  compass: 'click',
  scissors: 'click',
  tongs: 'metal',
  wheel: 'splash',
  boat: 'splash',
  float: 'splash',
  buoy: 'splash',
  paddle: 'splash',
  bucket: 'splash',
  fruit: 'splash',
  prop: 'bubbles',
  rotor: 'splash',
  flywheel: 'cog',
  dial: 'cog',
  gear: 'cog',
  handle: 'bolt',
  phone: 'cog',
  brass: 'brush',
  ward: 'stone',
  rune: 'stone',
  lantern: 'click',
  collector: 'bolt',
  time: 'cog',
  lens: 'click',
  cart: 'chain',
  rocker: 'block',
  signal: 'bolt',
  tuner: 'cog',
}

export class SceneAudio {
  // About -3 dB for background waves only. Keep interactive splashes at full level.
  readonly waveGain = 0.71
  readonly score: Score
  private waiting: [number, Score['field'][number]][]
  readonly fx: Players
  readonly orchestra: Players
  readonly field: Players
  readonly local: GainNode
  readonly room: ConvolverNode
  private group: GainNode
  private weather: BiquadFilterNode
  private focus: GainNode
  private next = 0
  private bar = 0
  private event = 0
  private lastMix = -1
  private panning: AudioParam[] = []
  private beds: { key: Field; amp: AudioParam; level: number }[] = []
  private feeling: readonly number[] = []
  private swell: Partial<Record<Field, number>> = {}
  private last = new Map<string, number>()
  private pan = 0
  private close = false
  private contactPan = 0
  private musicDeadline: number
  private heldUntil = 0
  private atPoint = 0
  private timer?: number

  constructor(
    readonly ctx: BaseAudioContext,
    readonly samples: Library,
    readonly place: Place,
    master: AudioNode,
  ) {
    this.score = scores[place]
    this.waiting = [...this.score.field.entries()]
    this.group = gain(ctx, 0, master)
    const input = ctx.createBiquadFilter()
    input.type = 'lowpass'
    input.frequency.value = place === 'sunken-crown' ? 2380 : 16000
    input.connect(this.group)
    this.room = hall(ctx, this.group, this.score.space)
    input.connect(gain(ctx, this.score.space, this.room))
    this.focus = gain(ctx, 1, input)
    // Soften bright overtones and percussion without filtering the puzzle cues.
    const treble = ctx.createBiquadFilter()
    treble.type = 'highshelf'
    treble.frequency.value = 2500
    treble.gain.value = -3
    treble.connect(this.focus)
    const scoreGain = place === 'velvet-tide' ? 0.92 : 0.755
    this.orchestra = new Players(ctx, samples, gain(ctx, scoreGain, treble))
    this.fx = new Players(ctx, samples, input)
    this.fx.out.gain.value = 0.84
    this.local = gain(ctx, 0.64, input)
    this.weather = ctx.createBiquadFilter()
    this.weather.frequency.value = 11000
    this.weather.connect(input)
    this.field = new Players(ctx, samples, this.weather)
    this.group.gain.setTargetAtTime(1, ctx.currentTime, 0.167)
    this.next = ctx.currentTime + this.score.entry
    this.musicDeadline = this.next + 15
    this.event = ctx.currentTime + 1.41
  }

  start() {
    const seats = (names: Instrument[]) => names.map((name) => `instruments/${name}` as const)
    void this.samples.load(['effects', ...this.score.field.map(([key]) => `field/${key}` as const)])
    // The music waits for its own players. Only a failed or very slow download
    // leaves their notes to the synthesizer.
    void this.samples.load(seats(ensemble(this.score))).then(() => {
      this.musicDeadline = 0
      return this.samples.load(seats(callers))
    })
    const tick = () => {
      if (this.ctx.state !== 'running') return
      this.schedule(this.ctx.currentTime + 1.12)
    }
    tick()
    this.timer = window.setInterval(tick, 167)
  }

  schedule(until: number) {
    const now = this.ctx.currentTime
    if (this.waiting.length) {
      const arrived = this.waiting.filter(([, [key]]) => this.samples.get(`field/${key}`))
      this.waiting = this.waiting.filter((bed) => !arrived.includes(bed))
      for (const [i, [key, speed, level, start = 0]] of arrived) {
        // Different sections of a recording on either bank, without cloning
        // the same waveform into both ears or relying on phase inversion.
        for (const side of [-1, 1]) {
          const { level: amp, pan } = this.field.loop(
            key,
            now,
            side * 0.56,
            speed * (1 + side * 0.014),
            (start + (side === 1 ? 0.53 : 0.07)) % 1,
          )
          const trim = key === 'boat' ? this.waveGain : 1
          const full = level * 0.84 * trim
          this.beds.push({ key, amp, level: full })
          amp.setTargetAtTime(full * (this.swell[key] ?? 1), now, 0.53)
          if (i === 0) {
            this.panning.push(pan)
            pan.setTargetAtTime(side * 0.47 + 0.44 * this.pan, now, 0.19)
          }
        }
      }
    }
    if (now > this.musicDeadline) {
      this.next = Math.max(this.next, now + 0.018)
      while (this.next < until) {
        measure(this.orchestra, this.score, this.bar++, this.next, this.feeling)
        this.next += this.score.seconds
      }
    }
    this.event = Math.max(this.event, now + 0.012)
    while (this.event < until) this.event += this.landmark(this.event)
  }

  // Short sounds heard across the landscape have their own clock. They
  // are deliberately not synced to the bar line or the animation framerate.
  private landmark(t: number) {
    const p = this.field
    const x = Math.random() * 1.44 - 0.72
    switch (this.place) {
      case 'observatory':
        p.clip('click', t, 0.031, 0.22, 0.62)
        p.clip('pin', t + 1, 0.028, 0.24, 0.77)
        return 2
      case 'atlas':
        p.clip('hinge', t, 0.039, x, 0.64)
        break
      case 'mooncap-hollow':
        for (let i = 0; i < 4; i++)
          p.tone(t + 0.154 * i, 1340 + 91 * i, 0.004, 0.18, x, 0.016, [0.96, 1.13, 1])
        break
      case 'sunloom':
        p.clip('swish', t, 0.055, x, 1.34)
        p.clip('board', t + 0.23, 0.073, x, 1.16)
        break
      case 'sounding-deep':
        p.air(t, 385, 91, 2.74, 0.123 * this.waveGain, x, 0.37)
        p.clip('splash', t + 0.18, 0.083 * this.waveGain, x, 0.59, 1.8)
        break
      case 'ember-archive':
        p.clip('felt', t, 0.158, x, 0.41)
        p.clip('anvil', t + 0.37, 0.048, x, 0.68)
        break
      case 'cloudbreak-quay':
        p.clip('fabric', t, 0.122, x, 0.59)
        p.clip('hinge', t + 0.19, 0.038, x, 0.74)
        break
      case 'rain-bell':
        for (let i = 0; i < 22; i++) {
          const at = t + Math.random() * 1.7,
            pan = Math.random() * 1.8 - 0.9
          p.air(at, 1800 + Math.random() * 3400, 897, 0.114, 0.034, pan, 0.002)
          if (i % 6 === 0)
            p.tone(at, 562 + Math.random() * 725, 0.012, 0.132, pan, 0.004, [0.83, 1.31, 1.69])
        }
        if (Math.random() < 0.082) effect(p, this.place, 'thunder', 0, t, x)
        return 1.57
      case 'saffron-sphinx':
        p.air(t, 341, 1732, 2.74, 0.086, x, 0.64)
        p.clip('sand', t + 0.41, 0.059, x, 0.56)
        break
      case 'whistling-cliffs':
        // Somewhere up there the wind tries one of the small holes, and a
        // bee-eater comments on it.
        p.air(t, 640, 910, 2.3, 0.05, x, 0.9)
        p.tone(
          t + 0.3,
          [587, 659, 880][Math.floor(Math.random() * 3)]!,
          0.011,
          1.9,
          x,
          0.7,
          [0.985, 1, 1.004, 0.99],
        )
        for (let i = 0; i < 3; i++)
          p.tone(
            t + 1.6 + 0.17 * i,
            1850 - 90 * i,
            0.012,
            0.13,
            -x,
            0.012,
            [0.86, 1.16, 0.93, 1.12, 0.84],
          )
        break
      case 'ivory-fjord':
        p.clip('ice', t, 0.087, x, 0.31)
        p.tone(t + 0.11, 271, 0.029, 2.1, x, 0.021, [1.76, 0.73, 0.58, 0.36])
        break
      case 'last-meridian':
        p.clip('cog', t, 0.045, x, 0.81, 0.32)
        p.clip('click', t + 0.37, 0.084, x, 0.55)
        break
      case 'sunken-crown':
        p.clip('bubbles', t, 0.092, x, 0.54 + Math.random() * 0.29)
        p.tone(t, 83, 0.028, 3.71, -x, 0.59, [0.78, 1, 1.02, 0.97])
        return 4 + Math.random() * 4
      case 'verdant-rift':
        p.clip('stone', t, 0.086, x, 0.4, 1.8)
        p.clip('rock', t + 0.4, 0.066, x, 0.46)
        break
      case 'diamond-phoenix':
        p.clip('roll', t, 0.062, x, 1.41)
        p.air(t, 612, 132, 2.52, 0.119, -x, 0.428)
        break
      case 'silent-violin':
        // The breeze over an open string, and water under the wood.
        for (const [i, f] of [146.8, 220, 440].entries())
          p.tone(t + 0.2 * i, f, 0.012 / (1 + i), 4.2, x, 1.5, [0.997, 1, 1.002, 0.999])
        p.clip('splash', t + 1.3, 0.05 * this.waveGain, -x, 0.52, 1.4)
        break
      case 'porcelain-spring':
        p.air(t, 2509, 850, 1.97, 0.068, x, 0.39)
        break
      case 'hare-hill':
        // Surf, far below the cliffs, and now and then a curlew on the other shore.
        p.air(t, 430, 150, 3.4, 0.08 * this.waveGain, x, 1.2)
        if (Math.random() < 0.4)
          for (let i = 0; i < 7; i++)
            p.tone(t + 1.1 + 0.17 * i, 1120 + 74 * i, 0.0045, 0.21, -x, 0.03, [0.84, 1, 1.21])
        break
      case 'fourth-shore':
        // A drop falls into a basin, and its mirror image answers from the other side.
        p.tone(t, 988, 0.013, 0.42, x, 0.004, [1, 1.32, 1.5])
        p.tone(t + 0.62, 988, 0.008, 0.42, -x, 0.004, [1.5, 1.32, 1])
        break
      case 'unseen-village': {
        // Rain on roofs that are not there, drops from the eaves, and in the
        // snow nothing but a soft weight that slips now and then.
        const [, , rain = 0, snow = 0, fog = 0] = this.feeling
        if (rain > 0.2) {
          for (let i = 0; i < 16; i++) {
            const at = t + Math.random() * 1.1,
              pan = Math.random() * 1.7 - 0.85
            p.air(at, 2100 + Math.random() * 3600, 1200, 0.09, 0.03 * rain, pan, 0.002)
            if (i % 5 === 0)
              p.tone(
                at,
                690 + Math.random() * 820,
                0.011 * rain,
                0.11,
                pan,
                0.004,
                [0.84, 1.28, 1.6],
              )
          }
          return 1.05
        }
        if (snow > 0.5) p.clip('snow', t, 0.07, x, 0.5)
        else if (fog > 0.5) p.tone(t, 147, 0.02, 2.6, x, 0.7, [0.98, 1, 1, 0.99])
        else p.clip('hinge', t, 0.032, x, 1.4)
        return 5 + Math.random() * 7
      }
      case 'paper-harbour':
        // A leaf stirs, and somewhere a thread takes the strain.
        p.clip('paper', t, 0.047, x, 1.27, 0.34)
        p.clip('hinge', t + 0.46, 0.021, -x, 1.71, 0.22)
        break
      case 'modelmakers-isle':
        // Somebody files a tiny thing, sets it down, and looks at it.
        for (let i = 0; i < 3; i++) p.clip('brush', t + 0.31 * i, 0.03, x, 1.9, 0.2)
        p.clip('pin', t + 1.3, 0.033, x, 0.84)
        break
      case 'arcades-of-elsewhere': {
        // What one hears in an empty square: at dawn a train far off, at noon
        // the shutters, then drops, ice, and at night a drop into the basin.
        const [world = 0] = this.feeling
        if (world === 0) {
          for (const n of [67, 70]) p.tone(t, hz(n), 0.007, 1.9, x, 0.3, [0.97, 1, 1, 0.98])
          p.air(t + 0.2, 900, 300, 1.8, 0.02, x, 0.4)
        } else if (world === 1) {
          p.clip('hinge', t, 0.034, x, 0.83, 0.5)
          p.clip('board', t + 0.52, 0.04, x, 0.92)
        } else if (world === 2) {
          for (let i = 0; i < 16; i++) {
            const at = t + Math.random() * 1.6
            p.air(
              at,
              1700 + Math.random() * 3000,
              820,
              0.11,
              0.028,
              Math.random() * 1.8 - 0.9,
              0.002,
            )
          }
          return 1.5
        } else if (world === 3) {
          p.clip('ice', t, 0.05, x, 0.46)
          p.tone(t + 0.1, 1870, 0.006, 1.6, x, 0.01, [1, 0.99, 0.98])
        } else {
          p.tone(t, 720, 0.017, 0.2, x, 0.004, [0.8, 1.2, 1.7])
          p.tone(t + 0.31, 910, 0.01, 0.17, x, 0.004, [0.8, 1.2, 1.7])
        }
        break
      }
      case 'mantis-court':
        // Condensation comes off a pane, drop by drop, and somewhere the ironwork cools.
        for (let i = 0; i < 3; i++) {
          const at = t + 0.37 * i + 0.2 * Math.random()
          p.tone(at, 940 + 260 * Math.random(), 0.013, 0.13, x, 0.003, [0.8, 1.3, 1.7])
          p.clip('splash', at + 0.02, 0.012, x, 1.9, 0.2)
        }
        if (Math.random() < 0.4) p.clip('iron', t + 1.6, 0.024, -x, 0.6)
        break
      case 'thousand-lamps':
        // A horn on another mountain, and a prayer wheel that reaches its bell.
        p.tone(t, 73.4, 0.019, 5.2, x, 1.6, [0.96, 1, 1.002, 0.98])
        p.tone(t + 0.4, 110.3, 0.008, 4.6, x, 1.7)
        p.clip('bell', t + 2.6, 0.026, -x, 1.38, 0.9)
        return 11 + Math.random() * 12
      default:
        return 10
    }
    return 6.5 + Math.random() * 13
  }

  perspective(pan: number, near: number, wind: number, inside: boolean) {
    const t = this.ctx.currentTime
    if (t - this.lastMix < 0.083 && this.close === inside) return
    this.lastMix = t
    this.close = inside
    this.pan = pan
    this.panning.forEach((p, i) => p.setTargetAtTime((i ? 0.47 : -0.47) + 0.44 * pan, t, 0.19))
    this.weather.frequency.setTargetAtTime(inside ? 1390 : 11900, t, 0.22)
    this.field.out.gain.setTargetAtTime(
      (inside ? 0.32 : 1) * (0.83 + 0.51 * near + 0.37 * wind),
      t,
      0.22,
    )
  }

  // For islands whose music and weather change while they are played: numbers
  // for the score, and how loud each recording of the landscape is just now.
  mood(feeling: readonly number[], swell: Partial<Record<Field, number>> = {}) {
    this.feeling = feeling
    this.swell = swell
    const t = this.ctx.currentTime
    for (const { key, amp, level } of this.beds)
      amp.setTargetAtTime(level * (swell[key] ?? 1), t, 0.4)
  }

  duck(duration: number, amount = 0.39) {
    const t = this.ctx.currentTime
    const control = this.focus.gain
    const hold = Math.max(this.heldUntil, t + duration)
    this.heldUntil = hold
    control.cancelScheduledValues(t)
    control.setTargetAtTime(amount, t, 0.038)
    control.setTargetAtTime(1, hold, 0.42)
  }

  point(pan: number) {
    this.atPoint = this.ctx.currentTime + 0.135
    this.contactPan = pan
  }

  play(kind: Cue, value = 0) {
    const t = this.ctx.currentTime
    const instrument = kind === 'wire' || kind === 'key'
    const pitched =
      instrument || ['chime', 'lantern', 'glass', 'horn', 'bow', 'overtone'].includes(kind)
    if (!pitched && t - (this.last.get(kind) ?? -1) < 0.041) return
    this.last.set(kind, t)
    // The score steps back for as long as the ending of the island lasts.
    if (kind === 'finale')
      this.duck(
        Math.max(4.22, ...this.score.coda.map(([, , delay, seconds]) => delay + seconds)),
        0.159,
      )
    else if (pitched || kind === 'answer')
      this.duck(instrument ? 2.54 : 1.14, instrument ? 0.217 : 0.45)
    const pan = t < this.atPoint ? this.contactPan : this.pan * 0.38
    effect(this.fx, this.place, kind, value, t + 0.008, pan)
  }

  detail(
    name: Clip,
    volume: number,
    rate = 1,
    pan = this.ctx.currentTime < this.atPoint ? this.contactPan : this.pan,
    delay = 0,
    length = Infinity,
  ) {
    const now = this.ctx.currentTime
    if (!delay && now - (this.last.get(name) ?? -1) < 0.054) return
    this.last.set(name, now)
    this.fx.clip(
      name,
      now + delay + 0.005,
      volume,
      pan,
      rate * (0.95 + 0.098 * Math.random()),
      length,
    )
  }

  // Scrapes follow the material of the object being dragged. Pitched
  // instruments already fire at their detents and need no extra sound.
  drag(key: string, speed: number) {
    const time = this.ctx.currentTime
    if (speed < 0.6 || time - (this.last.get('motion') ?? -1) < 0.217) return
    const clip = dragSounds[key.split('-')[0]!]
    if (!clip) return
    this.last.set('motion', time)
    const effort = Math.min(1, speed / 21)
    this.detail(clip, 0.077 + 0.126 * effort, 0.74 + 0.44 * effort, undefined, 0, 0.342)
  }

  fade() {
    window.clearInterval(this.timer)
    // End on the audio clock, even if the renderer delays timer cleanup.
    const now = this.ctx.currentTime
    this.group.gain.setTargetAtTime(0, now, 0.053)
    this.group.gain.setValueAtTime(0, now + 0.3)
  }
  stop() {
    window.clearInterval(this.timer)
    for (const bus of [this.fx, this.orchestra, this.field]) bus.stop()
    this.group.disconnect()
    this.local.disconnect()
  }
}

export class Mixer {
  readonly library: Library
  readonly master: GainNode
  private uiSend: GainNode
  private ui: Players
  private retiring = new Map<SceneAudio, number>()
  scene?: SceneAudio
  constructor(readonly ctx: AudioContext) {
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -14
    compressor.knee.value = 10
    compressor.ratio.value = 5
    compressor.attack.value = 0.004
    compressor.release.value = 0.24
    compressor.connect(ctx.destination)
    this.master = gain(ctx, 0, gain(ctx, 1.48, compressor))
    this.library = new Library(ctx)
    this.uiSend = ctx.createGain()
    this.uiSend.gain.value = 0.17
    this.ui = new Players(ctx, this.library, this.master)
    this.ui.out.connect(this.uiSend)
  }
  place(name: string) {
    if (this.scene?.place === name) return
    if (this.scene) {
      const old = this.scene
      old.fade()
      this.retiring.set(
        old,
        window.setTimeout(() => {
          old.stop()
          this.retiring.delete(old)
        }, 320),
      )
    }
    const id = Object.hasOwn(scores, name) ? (name as Place) : 'observatory'
    this.scene = new SceneAudio(this.ctx, this.library, id, this.master)
    this.uiSend.disconnect()
    this.uiSend.connect(this.scene.room)
    this.scene.start()
  }
  menu(kind: MenuCue) {
    menu(this.ui, kind, this.ctx.currentTime + 0.006)
  }
  stop() {
    this.scene?.stop()
    this.scene = undefined
    this.ui.cancel()
    this.uiSend.disconnect()
    for (const [old, timer] of this.retiring) {
      window.clearTimeout(timer)
      old.stop()
    }
    this.retiring.clear()
  }
}
