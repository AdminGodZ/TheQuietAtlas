import type { Mixer, SceneAudio } from './audio/mix'
import type { Cue, MenuCue } from './audio/effects'

export type SoundEnvironment = (
  context: AudioContext,
  output: GainNode,
  noise: AudioBuffer,
  scene: SceneAudio,
) => () => void

// The audio graph and recordings are only requested from a sound gesture.
// The atlas keeps playing the same music while individual pages are loaded.
export class Soundscape {
  private context?: AudioContext
  private loading?: Promise<Mixer>
  private mixer?: Mixer
  private name = 'observatory'
  private background?: SoundEnvironment
  private disconnect?: () => void
  private level = 0.5
  private fade?: number
  enabled = false

  private visibility = () => {
    if (!this.context || !this.enabled) return
    if (document.hidden) void this.context.suspend()
    else void this.context.resume()
  }

  place(name: string) {
    if (name === this.name) return
    this.environment()
    this.name = name
    if (this.enabled) this.mixer?.place(name)
  }

  environment(factory?: SoundEnvironment) {
    this.disconnect?.()
    this.disconnect = undefined
    this.background = factory
    const mix = this.mixer
    if (this.enabled && factory && mix?.scene)
      this.disconnect = factory(mix.ctx, mix.scene.local, mix.library.noise, mix.scene)
  }

  async toggle(on: boolean) {
    if (on && typeof AudioContext === 'undefined') return
    this.enabled = on
    window.clearTimeout(this.fade)
    if (!on) {
      this.volume(this.level)
      this.fade = window.setTimeout(() => {
        this.disconnect?.()
        this.disconnect = undefined
        this.mixer?.stop()
        void this.context?.suspend()
      }, 450)
      return
    }
    if (!this.context) {
      this.context = new AudioContext()
      document.addEventListener('visibilitychange', this.visibility)
    }
    const ctx = this.context
    // Resume in the original gesture, before waiting on a module or decoder.
    const resume = ctx.resume()
    this.loading ??= import('./audio/mix').then(({ Mixer }) => new Mixer(ctx))
    const [mix] = await Promise.all([this.loading, resume])
    if (!this.enabled || this.context !== ctx) return
    this.mixer = mix
    this.volume(this.level)
    void mix.library.load()
    mix.place(this.name)
    if (!this.disconnect) this.environment(this.background)
    this.visibility()
  }

  dispose() {
    window.clearTimeout(this.fade)
    this.enabled = false
    this.environment()
    this.mixer?.stop()
    document.removeEventListener('visibilitychange', this.visibility)
    void this.context?.close()
    this.context = undefined
    this.mixer = undefined
    this.loading = undefined
  }

  volume(value: number) {
    this.level = value
    const mix = this.mixer
    if (mix) mix.master.gain.setTargetAtTime(this.enabled ? value : 0, mix.ctx.currentTime, 0.046)
  }
  menu(kind: MenuCue) {
    if (this.enabled) this.mixer?.menu(kind)
  }
  point(pan: number) {
    if (this.enabled) this.mixer?.scene?.point(pan)
  }
  drag(key: string, speed: number) {
    if (this.enabled) this.mixer?.scene?.drag(key, speed)
  }
  cue(kind: Cue, value = 0) {
    if (this.enabled) this.mixer?.scene?.play(kind, value)
  }
}
