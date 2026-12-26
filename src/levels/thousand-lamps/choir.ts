import * as T from 'three'
import { sequence } from '../../world/craft'
import type { Models } from '../../world/models'
import { copies } from './bowls'
import { fires } from './flames'
import site from './layout.json' with { type: 'json' }

const { at, rows, wide, rear, front, deep, rise, space } = site.choir
const middle = site.frame.middle,
  floor = 5.3
// The small lamps of the prayer hall. They stand on steps around the great
// one, nobody counts them, and a novice is still lighting the last.
export function choir(root: T.Object3D, parts: Models, novice: number[]) {
  const r = sequence(1000)
  const spots: T.Vector3[] = []
  const line = (x0: number, z0: number, x1: number, z1: number, y: number) => {
    const n = Math.floor(Math.hypot(x1 - x0, z1 - z0) / space)
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n
      spots.push(
        new T.Vector3(x0 + (x1 - x0) * f + 0.02 * (r() - 0.5), y, z0 + (z1 - z0) * f + 0.02 * (r() - 0.5)),
      )
    }
  }
  for (let k = 0; k < rows; k++) {
    const y = floor + rise * (k + 1),
      out = wide + deep * (k + 0.45),
      back = rear - deep * (k + 0.45)
    line(middle - out, back, middle + out, back, y)
    for (const s of [-1, 1]) line(middle + s * out, back + space, middle + s * out, front, y)
  }
  const cups = copies(parts, 'Candle', spots.length, root)
  const fire = fires(root, spots.length + 1, 'Small flames')
  const pose = new T.Matrix4(),
    hand = new T.Vector3().fromArray(novice)
  spots.forEach((p, i) => {
    const size = 0.9 + 0.35 * r()
    pose.makeScale(size, size, size).setPosition(p)
    cups.set(i, pose)
    // The ones within reach are still dark.
    const waiting = Math.hypot(p.x - hand.x, p.z - hand.z) < 0.62 && p.z < hand.z - 0.1
    fire.set(i, p.x, p.y + 0.078 * size, p.z, 0.085 + 0.03 * r(), waiting ? 0 : 0.8 + 0.2 * r())
  })
  fire.set(spots.length, middle + 0.02, floor + 1.7, at, 0.86, 1)
  fire.flush()
}
