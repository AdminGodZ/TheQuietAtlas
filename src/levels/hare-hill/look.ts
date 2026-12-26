import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import site from './layout.json' with { type: 'json' }
import { beats } from './rules'
import type { Voice } from './voice'

const { clamp, smoothstep } = T.MathUtils
const { across } = site.moon
// The moon turns the hour, and with it the whole night: shadows, stars, gates and ghosts.
// Wherever it is left it stays, so that one beat can be studied for as long as anybody likes,
// also from close by. The next move brings the real hour back. A touch on the moon lets the
// night pass by itself, once.
const film = 0.34,
  hold = 0.5
export const hourOf = (way: T.Vector3) =>
  ((Math.atan2(way.x, -way.z) / ((across * Math.PI) / 180) + 1) / 2) * beats

export function look(v: Visit, voice: Voice, beat: () => number) {
  let hand: number | undefined,
    grip = 0,
    // A hand that pulls the moon back from the real hour turns back time. One that has been
    // ahead in the same go only looks around.
    turns = false,
    // Seconds since the night has been shown.
    show = -1,
    // The beat that somebody looks at.
    stay: number | undefined,
    // How far the picture still is from where it belongs.
    off = 0,
    span = 1,
    left = 0,
    last = 0,
    speed = 0,
    // Whether a pointer is at the moon, and how clearly its path can be seen.
    near = false,
    clear = 0
  const way = new T.Vector3()
  // The moon rests a little at every beat.
  const notched = (h: number) => h - (0.72 * Math.sin(2 * Math.PI * h)) / (2 * Math.PI)
  const length = () => film * (beats - beat()) + hold + 0.9
  function pass(from: number) {
    const long = film * (beats - from)
    if (show < long) return from + notched(show / film)
    if (show < long + hold) return beats
    return beats + (from - beats) * smoothstep(show, long + hold, long + hold + 0.9)
  }
  function shown(real = beat()) {
    if (hand !== undefined) return hand
    if (show >= 0) return pass(real)
    return (stay ?? real) + (left > 0 ? off * (1 - smoothstep(1 - left / span, 0, 1)) : 0)
  }
  // Glides to a beat, or back to the real one, from wherever the picture is.
  function glide(to: number, from = shown()) {
    hand = undefined
    show = -1
    stay = to === beat() ? undefined : to
    off = v.world.still ? 0 : from - to
    left = span = 0.2 + 0.04 * Math.abs(off)
    if (v.world.still) left = 0
  }
  const aim = () => (hand !== undefined || show >= 0 ? Math.round(shown()) : (stay ?? beat()))
  const active = () => hand !== undefined || show >= 0 || stay !== undefined
  return {
    get busy() {
      return active() || (left > 0 && Math.abs(off) > 0.01)
    },
    // On its way back, while a move already waits.
    get returning() {
      return !active() && left > 0 && Math.abs(off) > 0.01
    },
    get held() {
      return hand
    },
    // How clearly the path of the moon shows, from 0 to 1.
    get path() {
      return v.world.still ? +(active() || near) : clear
    },
    reset() {
      hand = stay = undefined
      show = -1
      off = left = speed = clear = 0
      near = false
      last = beat()
    },
    leave() {
      if (active()) glide(beat())
    },
    now(real: number) {
      return this.busy ? { hour: shown(real), rush: speed } : { hour: real, rush: 0 }
    },
    tick(dt: number) {
      if (show >= 0) {
        show += dt
        if (show > length()) {
          show = -1
          left = 0
        }
      }
      left = Math.max(0, left - dt)
      const hour = shown()
      speed += (clamp((hour - last) / Math.max(dt, 1e-3) / 3.2, -1.3, 1.3) - speed) * Math.min(1, dt * 9)
      if (show >= 0 && Math.round(hour) !== Math.round(last)) voice.hour(Math.round(hour))
      last = hour
      clear = clamp(clear + (active() || near ? 3.4 : -1.3) * dt, 0, 1)
    },
    // Shows what the rest of the night will bring.
    pass() {
      if (show >= 0) return glide(beat())
      // Without motion it goes on by one beat with every touch.
      if (v.world.still) {
        const next = aim() + 1
        glide(next > beats ? beat() : next)
        return voice.hour(aim())
      }
      glide(beat())
      if (beat() < beats) show = left = 0
    },
    // Exactly one beat on or back. Nothing is played by it, and nothing is taken back.
    step(by: number) {
      const to = clamp(aim() + by, 0, beats)
      glide(to)
      voice.hour(to)
    },
    visit(hour: number) {
      glide(hour === stay ? beat() : hour)
      voice.hour(aim())
    },
    grab(from: T.Vector3) {
      turns = !active()
      const now = shown()
      glide(aim())
      left = 0
      hand = now
      grip = now - hourOf(way.copy(from).sub(v.world.camera))
    },
    turn(to: T.Vector3) {
      if (hand === undefined) return
      const old = Math.round(hand)
      hand = notched(clamp(hourOf(way.copy(to).sub(v.world.camera)) + grip, 0, beats))
      const now = Math.round(hand)
      if (now > beat()) turns = false
      if (now !== old) voice.hour(now)
    },
    // Lets go. Returns the beat to which the hand has turned back time, if it did.
    drop() {
      if (hand === undefined) return
      const at = Math.round(hand),
        from = hand
      if (turns && at < beat()) {
        hand = undefined
        return { at, ease: () => glide(beat(), from) }
      }
      glide(at)
    },
    // A pointer has come to the moon, or has gone.
    hover(yes: boolean) {
      const changed = near !== yes
      near = yes
      return changed
    },
  }
}
