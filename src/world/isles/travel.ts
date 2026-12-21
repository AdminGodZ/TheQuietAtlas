import type { Visit } from './stage'
import { clamp } from '../motion.ts'

export const glide = (f: number) => f * f * f * (10 + f * (-15 + 6 * f))
export const phase = (t: number, start: number, end: number) =>
  glide(clamp((t - start) / (end - start), 0, 1))

// Save decisions at the moment they are made. When a second gesture arrives
// mid-move, the world finishes the first motion before showing the second.
export function journey<T>(
  visit: Visit,
  rule: {
    initial: () => T
    pack: (state: T, finished?: boolean) => string
    unpack: (text: string) => T
    complete: (state: T) => boolean
  },
  duration: (from: T, to: T) => number,
  arrive?: (from: T, to: T) => void,
  mergeInstant = false,
) {
  type Trip = { from: T; to: T; elapsed: number; span: number }
  let state = rule.initial()
  const moves: Trip[] = []
  function save() {
    visit.save(rule.pack(state), rule.complete(state) ? rule.pack(state, true) : '')
  }
  return {
    get state() {
      return state
    },
    get from() {
      return moves[0]?.from ?? state
    },
    get to() {
      return moves[0]?.to ?? state
    },
    get progress() {
      const m = moves[0]
      return m ? m.elapsed / m.span : 1
    },
    ready: () => moves.length === 0,
    reset(text: string) {
      moves.length = 0
      state = rule.unpack(text)
      if (rule.complete(state)) save()
    },
    change(next: T) {
      if (next === state || visit.ending) return false
      const span = duration(state, next)
      // A projection can be adjusted many times during a single physical
      // movement. Only its latest pose needs to follow the moving body.
      const last = moves.at(-1)
      if (mergeInstant && span === 0 && last) last.to = next
      else if (moves.length >= 10) return false
      else if (!visit.world.still && (moves.length || span > 0))
        moves.push({ from: state, to: next, elapsed: 0, span: Math.max(0.001, span) })
      else arrive?.(state, next)
      state = next
      save()
      return true
    },
    tick(dt: number) {
      const m = moves[0]
      if (!m) return
      m.elapsed += dt
      if (m.elapsed >= m.span) {
        moves.shift()
        arrive?.(m.from, m.to)
      }
    },
    settle() {
      moves.length = 0
    },
  }
}
