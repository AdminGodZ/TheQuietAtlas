export type SoundEnvironment = (
  context: AudioContext,
  output: GainNode,
  noise: AudioBuffer,
) => () => void

// A quiet drone, filtered lake noise and short notes. Ambient recordings
// are loaded by individual islands only after a player enables sound.
export class Soundscape {
  private context?: AudioContext
  private master?: GainNode
  private noise?: AudioBuffer
  private bed?: GainNode
  private bedLevel = 1
  private background?: SoundEnvironment
  private disconnect?: () => void
  private level = 0.5
  enabled = false

  private create() {
    const audio = new AudioContext()
    const out = audio.createGain()
    out.gain.value = 0
    out.connect(audio.destination)
    this.master = out
    this.context = audio

    const buffer = audio.createBuffer(1, audio.sampleRate * 5, audio.sampleRate)
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1
    this.noise = buffer
    const bed = audio.createGain()
    this.bed = bed
    bed.connect(out)
    const lake = audio.createBufferSource()
    lake.buffer = buffer
    lake.loop = true
    const filter = audio.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 570
    const breeze = audio.createOscillator()
    const depth = audio.createGain()
    breeze.frequency.value = 0.094
    depth.gain.value = 220
    breeze.connect(depth).connect(filter.frequency)
    breeze.start()
    const quiet = audio.createGain()
    quiet.gain.value = 0.19
    lake.connect(filter).connect(quiet).connect(bed)
    lake.start()

    for (const [i, hz] of [146.83, 220, 293.66, 369.99, 440.2].entries()) {
      const tone = audio.createOscillator()
      const gain = audio.createGain()
      const swell = audio.createOscillator()
      const amount = audio.createGain()
      tone.frequency.value = hz
      gain.gain.value = 0.021 / (i + 1)
      amount.gain.value = gain.gain.value * 0.88
      swell.frequency.value = 0.035 + i * 0.013
      swell.connect(amount).connect(gain.gain)
      tone.connect(gain).connect(bed)
      tone.start()
      swell.start()
    }
  }

  private visibility = () => {
    if (!this.context || !this.enabled) return
    if (document.hidden) void this.context.suspend()
    else void this.context.resume()
  }

  environment(factory?: SoundEnvironment, level = 1) {
    this.disconnect?.()
    this.disconnect = undefined
    this.background = factory
    this.bedLevel = level
    if (this.context) this.bed?.gain.setTargetAtTime(level, this.context.currentTime, 0.281)
    if (factory && this.enabled && this.context && this.master && this.noise) {
      this.disconnect = factory(this.context, this.master, this.noise)
    }
  }

  async toggle(on: boolean) {
    this.enabled = on
    if (on && !this.context) {
      this.create()
      document.addEventListener('visibilitychange', this.visibility)
    }
    if (!this.context) return
    if (on) {
      await this.context.resume()
      if (!this.disconnect) this.environment(this.background, this.bedLevel)
    }
    this.volume(this.level)
    if (!on)
      window.setTimeout(() => {
        if (!this.enabled) {
          void this.context?.suspend()
          this.disconnect?.()
          this.disconnect = undefined
        }
      }, 500)
  }

  dispose() {
    this.enabled = false
    this.environment()
    document.removeEventListener('visibilitychange', this.visibility)
    void this.context?.close()
    this.context = undefined
  }

  volume(value: number) {
    this.level = value
    if (this.context && this.master) {
      this.master.gain.setTargetAtTime(this.enabled ? value : 0, this.context.currentTime, 0.06)
    }
  }

  note(hz: number, delay = 0) {
    const audio = this.context
    if (!audio || !this.enabled || !this.master) return
    const at = audio.currentTime + delay
    for (const ratio of [1, 2.003, 3.99]) {
      const osc = audio.createOscillator()
      const env = audio.createGain()
      osc.frequency.value = hz * ratio
      env.gain.setValueAtTime(0, at)
      env.gain.linearRampToValueAtTime(0.115 / ratio ** 2, at + 0.015)
      env.gain.exponentialRampToValueAtTime(0.0001, at + 2.8 / ratio)
      osc.connect(env).connect(this.master)
      osc.start(at)
      osc.stop(at + 3)
    }
  }
}
