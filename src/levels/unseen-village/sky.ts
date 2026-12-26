import * as T from 'three'
import { glide } from '../../world/isles/travel'
import { clamp } from '../../world/motion'
import { coming, water, weather } from './air'
import { pouring } from './canal'
import type { rules } from './places'
import site from './layout.json' with { type: 'json' }

type Night = ReturnType<typeof rules.initial>
const { low, high } = site.canal
// Long enough to see what happens, short enough to do again for the fun of it.
export const turning = 1.7

// Turns one weather into the next. It always starts from whatever the sky is
// doing at that moment, so the next wish can come at any time.
export function sky() {
  const from = new T.Vector4(),
    to = new T.Vector4()
  const trend = new T.Vector4(1, 1, 1, 1)
  let past = 1,
    levels = [low, low],
    frost = [0, 0]
  const show = () => {
    const f = glide(past)
    weather.value.lerpVectors(from, to, f)
    // Water needs a little longer to come and to go than the light.
    const g = glide(clamp(past * 1.12 - 0.12, 0, 1))
    water.level.value = T.MathUtils.lerp(levels[0]!, levels[1]!, g)
    water.ice.value = T.MathUtils.lerp(frost[0]!, frost[1]!, f)
    pouring.value = weather.value.y
  }
  return {
    // Loud and quiet: rain runs, wind sinks in the snow, birds like the sun.
    get beds() {
      const { x, y, z, w } = weather.value
      return {
        wind: 0.5 * x + 1.2 * y + 0.7 * z + 0.2 * w,
        stream: 0.12 * x + 1.5 * y + 0.12 * w,
        birds: x + 0.25 * w,
      }
    },
    get past() {
      return past
    },
    set(s: Night) {
      this.turn(s)
      past = 1
      coming.value.set(1, 1, 1, 1)
      show()
    },
    turn(s: Night) {
      from.copy(weather.value)
      to.set(0, 0, 0, 0).setComponent(s.sky, 1)
      levels = [water.level.value, s.high ? high : low]
      frost = [water.ice.value, s.sky === 2 ? 1 : 0]
      trend.set(0, 0, 0, 0).setComponent(s.sky, 1)
      past = 0
    },
    tick(dt: number) {
      if (past >= 1) return false
      past = Math.min(1, past + dt / turning)
      // Somebody may change their mind half way, so this must not jump either.
      coming.value.lerp(trend, 1 - Math.exp(-14 * dt))
      show()
      return true
    },
  }
}
