import type { Framing } from '../game/types'

// Smooth camera moves with a common physical framing across aspect ratios.
export function cameraPath(keys: number[][], interval: number) {
  return (seconds: number): Framing | undefined => {
    const i = Math.floor(seconds / interval)
    const current = keys[i],
      next = keys[i + 1]
    if (!current || !next) return
    const prev = keys[i - 1] ?? current,
      after = keys[i + 2] ?? next
    const t = (seconds - current[0]!) / interval,
      tt = t * t
    const channel = (n: number) => {
      const a = current[n]!,
        b = next[n]!
      const from = i === 0 ? 0 : (b - prev[n]!) * 0.5,
        to = i + 2 === keys.length ? 0 : (after[n]! - a) * 0.5
      return a + (b - a) * (3 - 2 * t) * tt + from * t * (t - 1) ** 2 + to * tt * (t - 1)
    }
    return {
      target: [channel(1), channel(2), channel(3)],
      width: channel(4),
      height: channel(5),
      yaw: channel(6),
      pitch: channel(7),
    }
  }
}
