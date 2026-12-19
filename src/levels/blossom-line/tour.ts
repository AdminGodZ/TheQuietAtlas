import type { Framing } from '../../game/types'

export const opening: Framing = {
  target: [1.207, 4.033, 1.18],
  width: 25.31,
  height: 18.21,
  pitch: 0.398,
  yaw: 0.418,
}

// Camera keys specify framing, not a position baked for one aspect ratio.
// This lets the portrait and landscape cameras keep the same subject in shot.
const keys = [
  [0, ...opening.target, opening.width, opening.height, opening.yaw, opening.pitch],
  [4.8, -1.19, 5.135, 0.511, 15.73, 11.158, 0.628, 0.487],
  [9.6, -1.967, 6.518, -0.06, 7.98, 5.196, 0.652, 0.397],
  [14.4, -0.117, 6.698, -0.141, 4.28, 3.035, 0.294, 0.292],
  [19.2, -0.389, 5.818, 0.071, 8.133, 5.391, 0.045, 0.231],
  [24, -0.978, 2.052, 2.618, 8.089, 6.546, -0.161, 0.163],
  [28.8, -0.382, 2.036, 1.836, 6.784, 4.927, 0.081, 0.088],
  [33.6, 0.735, 3.796, 1.484, 17.121, 12.536, 0.258, 0.321],
  [38.4, ...opening.target, opening.width, opening.height, opening.yaw, opening.pitch],
]
const interval = 4.8
export function tour(seconds: number): Framing | undefined {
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
