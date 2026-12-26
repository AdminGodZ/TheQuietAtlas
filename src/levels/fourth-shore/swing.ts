import { clamp } from '../../world/motion.ts'

// One turn of the island by hand: it can be held half way, and falls to the side
// it is nearer to once it is let go.
const quarter = Math.PI / 2
const path = 9
export function swing(change: () => void, through: (turning: 0 | 1) => void) {
  let angle = 0,
    speed = 0,
    turning: 0 | 1 = 0,
    goal = 0,
    held: { x: number; z: number; from: number } | undefined
  const rest = () => {
    const done = goal === 1
    angle = speed = goal = 0
    held = undefined
    if (done) through(turning)
    change()
  }
  return {
    get angle() {
      return angle
    },
    get turning() {
      return turning
    },
    busy: () => angle > 0 || !!held,
    // By a button, all the way.
    go(way: 0 | 1, still: boolean) {
      if (angle > 0 || held) return
      turning = way
      goal = 1
      angle = still ? quarter : 0.0001
      if (still) rest()
    },
    // Any edge may be pulled either way: sideways, or inwards.
    pull(x: number, z: number) {
      if (!held) held = { x, z, from: angle }
      if (!angle) {
        const wide = Math.abs(x - held.x),
          deep = Math.abs(z - held.z)
        if (Math.max(wide, deep) < 0.25) return
        turning = deep > wide ? 1 : 0
      }
      const far = Math.abs(turning ? z - held.z : x - held.x)
      const next = clamp(held.from + (far / path) * quarter, 0, quarter * 0.995)
      speed = 0
      if (next === angle) return
      angle = next
      change()
    },
    release(still: boolean) {
      if (!held) return
      held = undefined
      goal = angle > quarter / 2 ? 1 : 0
      if (still) rest()
    },
    set(a: number, way: 0 | 1) {
      angle = a
      turning = way
      held = a ? { x: 0, z: 0, from: a } : undefined
      change()
    },
    tick(dt: number) {
      if (held || angle <= 0) return
      const end = goal * quarter
      // Heavy, and without a bounce at the end.
      const pull = 15
      speed += (pull * (end - angle) - 2 * Math.sqrt(pull) * speed) * dt
      angle += speed * dt
      if (Math.abs(end - angle) < 0.004 && Math.abs(speed) < 0.05) return rest()
      if (angle <= 0 || angle >= quarter) return rest()
      change()
    },
    finish() {
      if (held || angle <= 0) return
      rest()
    },
    reset() {
      angle = speed = goal = 0
      held = undefined
    },
  }
}
