import { clamp } from '../../world/motion.ts'

// One turn of the island by hand: it can be held half way for as long as somebody
// likes, and falls to the side it is nearer to once it is let go.
const quarter = Math.PI / 2
const path = 9
export function swing(hooks: { moved: () => void; through: (way: 0 | 1, lead: number) => void }) {
  let angle = 0,
    speed = 0,
    way: 0 | 1 = 0,
    held: { x: number; z: number; from: number } | undefined
  const rest = () => {
    angle = speed = 0
    held = undefined
  }
  return {
    get angle() {
      return angle
    },
    get way() {
      return way
    },
    get held() {
      return !!held
    },
    // Any edge may be pulled either way: sideways, or inwards. The way counts from
    // where the hand took hold.
    pull(x: number, z: number, grip = { x, z }) {
      if (!held) held = { x: grip.x, z: grip.z, from: angle }
      if (!angle) {
        const wide = Math.abs(x - held.x),
          deep = Math.abs(z - held.z)
        if (Math.max(wide, deep) < 0.25) return
        way = deep > wide ? 1 : 0
      }
      const far = Math.abs(way ? z - held.z : x - held.x)
      const next = clamp(held.from + (far / path) * quarter, 0, quarter * 0.995)
      speed = 0
      if (next === angle) return
      angle = next
      hooks.moved()
    },
    release(still: boolean) {
      if (!held) return
      held = undefined
      const lead = angle / quarter
      if (lead > 0.5) {
        rest()
        hooks.through(way, lead)
      } else if (still) rest()
    },
    set(a: number, which: 0 | 1) {
      angle = a
      way = which
      held = a ? { x: 0, z: 0, from: a } : undefined
    },
    // Back to where it was. Heavy, and without a bounce at the end.
    tick(dt: number) {
      if (held || angle <= 0) return
      const pull = 15
      speed += (-pull * angle - 2 * Math.sqrt(pull) * speed) * dt
      angle += speed * dt
      if (angle < 0.004) rest()
    },
    finish() {
      if (!held) rest()
    },
    reset: rest,
  }
}
