import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import site from './layout.json' with { type: 'json' }
import { beats } from './rules'
import type { Voice } from './voice'

const { clamp, smoothstep } = T.MathUtils
const { across } = site.moon
// A finger on the moon turns the hour, and with it the whole night: shadows, stars and
// ghosts. Let go of a later hour and it returns. A touch lets the night pass by itself, once.
const film = 0.34,
  hold = 0.5
export const hourOf = (way: T.Vector3) =>
  ((Math.atan2(way.x, -way.z) / ((across * Math.PI) / 180) + 1) / 2) * beats

export function look(v: Visit, voice: Voice, beat: () => number) {
  let hand: number | undefined,
    grip = 0,
    // Seconds since the night has been shown, or steps of it without motion.
    show = -1,
    // One hour that somebody has asked to see.
    goal = -1,
    // How far the picture still is from the real hour.
    off = 0,
    span = 1,
    left = 0,
    last = 0,
    speed = 0
  const way = new T.Vector3()
  // The moon rests a little at every beat.
  const notched = (h: number) => h - (0.72 * Math.sin(2 * Math.PI * h)) / (2 * Math.PI)
  const length = () => (goal >= 0 ? 2.9 : film * (beats - beat()) + hold + 0.9)
  function pass(from: number) {
    if (goal >= 0)
      return v.world.still
        ? goal
        : from + (goal - from) * smoothstep(show, 0, 0.6) * (1 - smoothstep(show, 2.2, 2.9))
    if (v.world.still) return Math.min(beats, from + show)
    const long = film * (beats - from)
    if (show < long) return from + notched(show / film)
    if (show < long + hold) return beats
    return beats + (from - beats) * smoothstep(show, long + hold, long + hold + 0.9)
  }
  function shown() {
    const now = beat()
    if (hand !== undefined) return hand
    if (show >= 0) return pass(now)
    return now + off * (1 - smoothstep(1 - left / span, 0, 1))
  }
  function leave() {
    if (hand === undefined && show < 0) return
    settle(shown())
    hand = undefined
    show = goal = -1
  }
  // Back to the real hour, from wherever the picture is.
  function settle(from: number) {
    off = v.world.still ? 0 : from - beat()
    left = span = 0.28 + 0.06 * Math.abs(off)
  }
  return {
    get busy() {
      return hand !== undefined || show >= 0 || (left > 0 && Math.abs(off) > 0.01)
    },
    get held() {
      return hand
    },
    reset() {
      hand = undefined
      show = goal = -1
      off = left = speed = 0
      last = beat()
    },
    leave,
    now(real: number) {
      return hand === undefined && show < 0 && left <= 0
        ? { hour: real, rush: 0 }
        : { hour: shown(), rush: speed }
    },
    tick(dt: number) {
      if (show >= 0) {
        show += dt
        if (show > length()) {
          show = goal = -1
          left = 0
        }
      }
      left = Math.max(0, left - dt)
      const hour = shown()
      speed += (clamp((hour - last) / Math.max(dt, 1e-3) / 3.2, -1.3, 1.3) - speed) * Math.min(1, dt * 9)
      if (hand === undefined && show >= 0 && Math.round(hour) !== Math.round(last))
        voice.hour(Math.round(hour))
      last = hour
    },
    // Shows what the rest of the night will bring.
    pass() {
      const now = beat()
      if (now >= beats) return
      hand = undefined
      if (goal >= 0) leave()
      if (v.world.still) show = show < 0 ? 1 : now + show >= beats ? -1 : show + 1
      else if (show >= 0) leave()
      else show = 0
      if (v.world.still) voice.hour(shown())
    },
    visit(hour: number) {
      hand = undefined
      goal = hour
      show = 0
      voice.hour(hour)
    },
    grab(from: T.Vector3) {
      const now = shown()
      show = goal = -1
      left = 0
      hand = now
      grip = now - hourOf(way.copy(from).sub(v.world.camera))
    },
    turn(to: T.Vector3) {
      if (hand === undefined) return
      const old = Math.round(hand)
      hand = notched(clamp(hourOf(way.copy(to).sub(v.world.camera)) + grip, 0, beats))
      if (Math.round(hand) !== old) voice.hour(Math.round(hand))
    },
    // Returns the beat at which the hand has let go.
    drop() {
      if (hand === undefined) return
      const at = Math.round(hand)
      const from = hand
      hand = undefined
      return { at, ease: () => settle(from) }
    },
  }
}
