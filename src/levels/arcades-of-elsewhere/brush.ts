import * as T from 'three'
import { sequence } from '../../world/random'

// A tile of brushwork. Nothing on this island is a clean flat colour: every
// wall was laid on with a wide bristle brush, stroke over stroke.
//   r  long strokes lying flat      g  short scrubbed ones in all directions
//   b  the ridges of the bristles   a  bare patches where the brush ran dry
export function brushwork(size = 512) {
  const random = sequence(1888)
  const layers = [new Float32Array(size * size), new Float32Array(size * size)] as const
  const ridge = new Float32Array(size * size).fill(0.5),
    bare = new Float32Array(size * size)
  const bristle = Array.from({ length: 1024 }, random)
  const hair = (x: number, seed: number) => {
    const i = Math.floor(x),
      f = x - i
    return bristle[(i + seed) & 1023]! * (1 - f) + bristle[(i + seed + 1) & 1023]! * f
  }
  function stroke(layer: Float32Array, long: number, wide: number, angle: number, strong: number) {
    const cx = random() * size,
      cy = random() * size
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const tone = 0.5 + (random() + random() - 1) * 0.95
    const seed = Math.floor(random() * 1000),
      bend = (random() - 0.5) * 0.5
    const reach = Math.ceil(long / 2 + wide)
    for (let y = -reach; y <= reach; y++)
      for (let x = -reach; x <= reach; x++) {
        const u = (x * c + y * s) / (long / 2)
        if (u < -1.15 || u > 1.15) continue
        const v = (y * c - x * s) / (wide / 2) + bend * u * u
        if (v < -1 || v > 1) continue
        const h = hair((v + 1) * wide * 0.42, seed)
        // Each bristle lifts off at a different moment.
        const end = 1 - Math.max(0, Math.min(1, (Math.abs(u) - 0.55 - 0.4 * h) / 0.22))
        const side = 1 - Math.max(0, (Math.abs(v) - 0.72) / 0.28)
        const a = strong * end * side * (0.55 + 0.45 * h)
        if (a <= 0) continue
        const i = (((cy + y) & (size - 1)) * size + ((cx + x) & (size - 1))) | 0
        layer[i]! += (tone + (h - 0.5) * 0.3 - layer[i]!) * a
        if (layer === layers[0]) {
          ridge[i]! += (h - ridge[i]!) * a
          bare[i]! += ((u > 0.35 && h < 0.42 ? 1 : 0) - bare[i]!) * a
        }
      }
  }
  layers[0].fill(0.5)
  layers[1].fill(0.5)
  for (let i = 0; i < 900; i++)
    stroke(layers[0], 80 + 130 * random(), 14 + 20 * random(), (random() - 0.5) * 0.5, 0.85)
  for (let i = 0; i < 1100; i++)
    stroke(layers[1], 26 + 44 * random(), 12 + 16 * random(), random() * 6.3, 0.8)
  const data = new Uint8Array(size * size * 4)
  const byte = (x: number) => Math.max(0, Math.min(255, x * 255))
  for (let i = 0; i < size * size; i++) {
    data[i * 4] = byte(layers[0][i]!)
    data[i * 4 + 1] = byte(layers[1][i]!)
    data[i * 4 + 2] = byte(ridge[i]!)
    data[i * 4 + 3] = byte(bare[i]!)
  }
  const map = new T.DataTexture(data, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}
