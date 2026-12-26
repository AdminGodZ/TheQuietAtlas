import * as T from 'three'
import { sequence } from '../../world/craft'

// A tile of packed sand, seen from above: which way each point of a grain faces,
// how high it stands, and a number that belongs to the grain as a whole.
const size = 512,
  across = 48
// The width of the tile in metres.
export const tile = 0.8

function makeGrit() {
  const r = sequence(5521)
  const seeds = Array.from(
    { length: across * across },
    () => [r(), r(), 0.62 + 0.42 * r(), r(), r()] as const,
  )
  const data = new Uint8Array(size * size * 4)
  const wrap = (n: number) => (n + across) % across
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = ((i + 0.5) / size) * across,
        y = ((j + 0.5) / size) * across
      const cx = Math.floor(x),
        cy = Math.floor(y)
      let top = 0,
        nx = 0,
        ny = 0,
        which = 0.5
      for (let b = -1; b <= 1; b++)
        for (let a = -1; a <= 1; a++) {
          const s = seeds[wrap(cy + b) * across + wrap(cx + a)]!
          const dx = x - (cx + a + 0.12 + 0.76 * s[0]),
            dy = y - (cy + b + 0.12 + 0.76 * s[1])
          const d = (dx * dx + dy * dy) / (s[2] * s[2])
          if (d >= 1) continue
          const h = Math.sqrt(1 - d) * s[2] + 0.35 * s[4]
          if (h <= top) continue
          top = h
          nx = dx / s[2]
          ny = dy / s[2]
          which = s[3]
        }
      const k = (j * size + i) * 4
      data[k] = 127.5 + 127 * nx
      data[k + 1] = 127.5 + 127 * ny
      data[k + 2] = which * 255
      data[k + 3] = Math.min(1, top / 1.3) * 255
    }
  const t = new T.DataTexture(data, size, size)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.generateMipmaps = true
  t.minFilter = T.LinearMipmapLinearFilter
  t.magFilter = T.LinearFilter
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}
let made: T.DataTexture | undefined
export const grit = () => (made ??= makeGrit())
