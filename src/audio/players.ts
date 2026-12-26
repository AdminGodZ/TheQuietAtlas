import samples from '../assets/audio/samples.json'

export type Instrument = keyof typeof samples.instruments
export type Clip = keyof typeof samples.effects
export type Field = keyof typeof samples.field
export type Recording = 'effects' | `instruments/${Instrument}` | `field/${Field}`
export const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)
export const midi = (f: number) => 69 + 12 * Math.log2(f / 440)

const files = import.meta.glob<string>('../assets/audio/**/*.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
})

// Every recording is its own download, so a place fetches only what its score
// calls for. Keep one decoded copy of each per context. A failed one can be
// retried on the next sound gesture.
export class Library {
  private ready = new Map<Recording, AudioBuffer>()
  private pending = new Map<Recording, Promise<void>>()
  readonly noise: AudioBuffer
  constructor(private ctx: BaseAudioContext) {
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1
  }

  get(name: Recording) {
    return this.ready.get(name)
  }

  load(names: Recording[]) {
    const read = (name: Recording) => {
      if (this.ready.has(name)) return
      if (!this.pending.has(name)) {
        const request = fetch(files[`../assets/audio/${name}.mp3`]!)
          .then((r) => {
            if (!r.ok) throw Error('Audio unavailable')
            return r.arrayBuffer()
          })
          .then((data) => this.ctx.decodeAudioData(data))
          .then((buffer) => {
            this.ready.set(name, buffer)
          })
          .catch(() => {
            /* Keep the live instruments and noise layers available offline. */
          })
          .finally(() => this.pending.delete(name))
        this.pending.set(name, request)
      }
      return this.pending.get(name)
    }
    return Promise.all(names.map(read))
  }
}

export function gain(ctx: BaseAudioContext, level: number, to: AudioNode) {
  const g = ctx.createGain()
  g.gain.value = level
  g.connect(to)
  return g
}

const sustained = new Set<Instrument>([
  'cello',
  'bass',
  'violin',
  'flute',
  'clarinet',
  'oboe',
  'horn',
  'bassoon',
  'solo',
  'tremolo',
  'mutedHorn',
  'organ',
])

// One bus owns every source it schedules, including notes still in the future.
export class Players {
  readonly out: GainNode
  private live = new Set<AudioScheduledSourceNode>()
  private bodies = new Map<string, GainNode>()
  private desk: GainNode
  constructor(
    readonly ctx: BaseAudioContext,
    readonly library: Library,
    to: AudioNode,
  ) {
    this.desk = this.out = gain(ctx, 1, to)
  }

  // For a body that can only ring once at a time: what it still sounds from the
  // last blow fades while the new one begins.
  instead(body: string, t: number, sound: () => void) {
    this.bodies.get(body)?.gain.setTargetAtTime(0, t, 0.16)
    this.desk = gain(this.ctx, 1, this.out)
    this.bodies.set(body, this.desk)
    sound()
    this.desk = this.out
  }

  private start(source: AudioScheduledSourceNode, pan: number, filter?: BiquadFilterNode) {
    this.live.add(source)
    source.onended = () => this.live.delete(source)
    const position = this.ctx.createStereoPanner()
    position.pan.value = Math.max(-1, Math.min(1, pan))
    position.connect(this.desk)
    const level = gain(this.ctx, 0, position)
    if (filter) source.connect(filter).connect(level)
    else source.connect(level)
    return { level: level.gain, pan: position.pan }
  }

  private sample(
    buffer: AudioBuffer,
    region: number[],
    t: number,
    rate: number,
    volume: number,
    pan: number,
    duration: number,
    attack: number,
    release: number,
  ) {
    const node = this.ctx.createBufferSource()
    node.buffer = buffer
    node.playbackRate.value = rate
    const length = Math.min(duration, region[2]! / samples.rate / rate)
    const { level } = this.start(node, pan)
    const crest = t + Math.min(length * 0.35, attack)
    level.setValueAtTime(0, t)
    level.linearRampToValueAtTime(volume, crest)
    level.setValueAtTime(volume, Math.max(crest, t + length - release))
    level.linearRampToValueAtTime(0, t + length)
    node.start(t, region[1]! / samples.rate, region[2]! / samples.rate)
    node.stop(t + length)
  }

  play(
    name: Instrument,
    note: number,
    t: number,
    length: number,
    strength: number,
    pan: number,
    soft = false,
  ) {
    const buffer = this.library.get(`instruments/${name}`)
    if (!buffer) {
      this.tone(t, hz(note), strength * 0.25, Math.min(length, 2.5), pan, soft ? 0.24 : 0.012)
      return
    }
    const nearest = samples.instruments[name].reduce((a, b) =>
      Math.abs(a[0]! - note) <= Math.abs(b[0]! - note) ? a : b,
    )
    const rate = 2 ** ((note - nearest[0]!) / 12)
    const hold = sustained.has(name)
    this.sample(
      buffer,
      nearest,
      t,
      rate,
      strength,
      pan,
      length,
      soft ? 0.41 : hold ? 0.068 : 0.002,
      soft ? 0.78 : hold ? 0.26 : 0.13,
    )
  }

  clip(name: Clip, t: number, volume: number, pan = 0, rate = 1, limit = Infinity) {
    const buffer = this.library.get('effects')
    if (!buffer) return false
    const group = samples.effects[name]
    const region = group[Math.floor(Math.random() * group.length)]!
    this.sample(buffer, region, t, rate, volume, pan, limit, 0.0015, Math.min(limit * 0.3, 0.065))
    return true
  }

  loop(name: Field, t: number, pan: number, rate: number, offset: number) {
    const source = this.ctx.createBufferSource()
    const [, start, frames] = samples.field[name]
    source.buffer = this.library.get(`field/${name}`)!
    source.loop = true
    source.loopStart = start! / samples.rate
    source.loopEnd = (start! + frames!) / samples.rate
    source.playbackRate.value = rate
    const control = this.start(source, pan)
    source.start(t, source.loopStart + (offset * frames!) / samples.rate)
    return control
  }

  // Modal synthesis keeps the physical pitch of an instrument exact, even
  // when a player slides a bridge between equal-tempered notes.
  tone(
    t: number,
    f: number,
    volume: number,
    length: number,
    pan: number,
    attack = 0.004,
    bends?: number[],
  ) {
    if (f <= 0 || f > this.ctx.sampleRate * 0.47 || volume <= 0) return
    const osc = this.ctx.createOscillator()
    const { level } = this.start(osc, pan)
    osc.frequency.value = f
    bends?.forEach((b, i) =>
      osc.frequency.linearRampToValueAtTime(f * b, t + (length * i) / (bends.length - 1)),
    )
    level.setValueAtTime(0, t)
    level.linearRampToValueAtTime(volume, t + attack)
    level.exponentialRampToValueAtTime(0.00001, t + length)
    osc.start(t)
    osc.stop(t + length)
  }

  // A held voice that glides from one pitch to another and swells on the way.
  slide(t: number, from: number, to: number, volume: number, length: number, pan: number) {
    const osc = this.ctx.createOscillator()
    const { level, pan: side } = this.start(osc, pan)
    osc.frequency.setValueAtTime(from, t)
    osc.frequency.setValueAtTime(from, t + length * 0.14)
    osc.frequency.exponentialRampToValueAtTime(to, t + length * 0.64)
    level.setValueAtTime(0, t)
    level.linearRampToValueAtTime(volume, t + length * 0.17)
    level.setValueAtTime(volume, t + length * 0.66)
    level.exponentialRampToValueAtTime(0.00001, t + length)
    side.setValueAtTime(pan, t + length * 0.14)
    side.linearRampToValueAtTime(-pan, t + length * 0.64)
    osc.start(t)
    osc.stop(t + length)
  }

  air(
    t: number,
    freq: number,
    end: number,
    length: number,
    volume: number,
    pan: number,
    attack = 0.018,
  ) {
    const s = this.ctx.createBufferSource()
    s.buffer = this.library.noise
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(freq, t)
    filter.frequency.exponentialRampToValueAtTime(end, t + length)
    const { level } = this.start(s, pan, filter)
    level.setValueAtTime(0, t)
    level.linearRampToValueAtTime(volume, t + attack)
    level.exponentialRampToValueAtTime(0.0001, t + length)
    s.start(t, Math.random() * 2, length + 0.01)
  }

  cancel() {
    for (const source of this.live) source.stop()
    this.live.clear()
  }

  stop() {
    this.cancel()
    this.out.disconnect()
  }
}
