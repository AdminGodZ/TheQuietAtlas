import * as T from 'three'
import { sequence } from '../../world/random'
import { clamp } from '../../world/motion'

// The face of the moon as everybody knows it, drawn once when the island opens: the dark
// seas where they really lie, the young craters with their rays, and hundreds of old ones.
const { sin, cos, asin, atan2, sqrt, exp, floor, min, max, abs, PI } = Math
const rad = PI / 180
const ramp = (a: number, b: number, x: number) => {
  const u = clamp((x - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}
// Degrees east and north, half width and height, and how dark.
const seas = [
  [-17, 34, 17, 13, 1],
  [-6, 26, 8, 8, 0.8],
  [-29, 30, 9, 10, 0.8],
  [18, 27, 10, 8.4, 1],
  [27, 17, 6, 5, 0.6],
  [29, 8.5, 11, 8.4, 1.05],
  [40, 5, 7, 7, 0.9],
  [59, 17, 7.6, 5.6, 1.05],
  [49, -2, 6, 6, 0.8],
  [53, -9, 6.4, 8, 0.85],
  [34.5, -15.5, 5, 5, 0.85],
  [31, -4, 4.4, 5, 0.7],
  [-15, -20, 9, 7.4, 0.95],
  [-9, -14, 6, 5, 0.6],
  [-23, -11, 8, 6, 0.9],
  [-39, -24, 6, 6, 1.05],
  [-34, -12, 6, 6, 0.6],
  [-59, 24, 11, 13, 1],
  [-54, 8, 12, 12, 1],
  [-45, -4, 13, 9, 0.95],
  [-28, 1, 11, 7, 0.85],
  [-45, 37, 9, 8, 0.8],
  [-13, 6, 6, 4, 0.5],
  [-30, 56, 12, 3.2, 0.7],
  [-4, 57.5, 12, 2.6, 0.66],
  [20, 56, 12, 2.8, 0.66],
  [34, 53, 6, 3, 0.5],
  [3.6, 13, 5, 4, 0.8],
  [0, 3, 5, 2.4, 0.6],
  [-32, 45, 4.4, 3.4, 0.8],
  [-56, 50, 9, 5, 0.8],
  [-9.3, 51.6, 1.7, 1.4, 1.2],
  [-68, -5.5, 2.6, 3.2, 1.2],
  [25, 38, 7, 2.4, 0.4],
] as const
// Degrees east and north, radius, how bright, and how far the rays reach.
const young = [
  [-11.4, -43.3, 1.7, 1, 46],
  [-20, 9.6, 1.9, 0.8, 15],
  [-38, 8.1, 0.9, 0.8, 9],
  [-47.5, 23.7, 0.9, 1.2, 6],
  [46.8, 16.1, 0.8, 0.8, 7],
  [54, -32.5, 1.3, 0.7, 13],
  [61, -9, 2, 0.4, 5],
] as const
const old = [
  [-14.4, -58.4, 3.9],
  [-1.9, -9.3, 2.7],
  [26.4, -11.4, 1.9],
  [30, 32, 1.8],
  [-2.8, -13.5, 2],
  [-6, -33, 2],
  [5, -33, 2.2],
  [60, -25, 2.6],
  [39, -45, 2.3],
  [-60, -50, 2.6],
] as const

export function moonFace(size: number) {
  const r = sequence(1969)
  const grid = Float32Array.from({ length: 4096 }, () => r() * 2 - 1)
  const at = (i: number, j: number) => grid[((i & 63) << 6) | (j & 63)]!
  function noise(x: number, y: number) {
    const i = floor(x),
      j = floor(y)
    let f = x - i,
      g = y - j
    f = f * f * (3 - 2 * f)
    g = g * g * (3 - 2 * g)
    return (
      (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g
    )
  }
  const n = size * size
  const light = new Float32Array(n),
    sea = new Float32Array(n)
  const spot = (i: number) => ((i + 0.5) / size) * 2 - 1
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = spot(i),
        y = spot(j),
        q = x * x + y * y
      if (q > 1.03) continue
      const z = sqrt(max(0, 1 - q)),
        lat = asin(clamp(y, -1, 1)) / rad,
        lon = atan2(x, z) / rad
      const a = noise(x * 4 + 9, y * 4),
        b = noise(x * 9, y * 9 + 5),
        c = noise(x * 21, y * 21),
        d = noise(x * 47 + 3, y * 47),
        e = noise(x * 110, y * 110 + 7)
      // Lava ran together wherever two basins lay close.
      const east_ = lon + 3.4 * a + 2.6 * b + 1.3 * c + 0.5 * d,
        north_ = lat + 2.6 * noise(x * 5, y * 5 + 21) + 1.8 * noise(x * 11 + 4, y * 11) + 0.9 * c
      const narrow = sqrt(max(0.02, 1 - y * y))
      let flood = 0
      for (const [east, north, wide, high, deep] of seas) {
        const v = (north_ - north) / high
        if (v > 2.1 || v < -2.1) continue
        const u = ((east_ - east) * narrow) / wide,
          far = u * u + v * v
        if (far < 4.4) flood += deep * exp(-1.1 * far)
      }
      const dark = ramp(0.3, 0.41 + 0.05 * a, flood) * (0.8 + 0.2 * ramp(0.4, 1.2, flood))
      const k = j * size + i
      sea[k] = dark
      light[k] =
        (0.68 + 0.08 * a + 0.08 * b + 0.06 * c + 0.06 * d + 0.035 * e) * (1 - dark) +
        (0.23 + 0.04 * a + 0.05 * b + 0.025 * c + 0.02 * d) * dark
    }
  // One crater: a dark near wall, a bright far one, and a floor.
  function dig(east: number, north: number, wide: number, strong: number) {
    const cx = sin(east * rad) * cos(north * rad),
      cy = sin(north * rad),
      cz = cos(east * rad) * cos(north * rad)
    const s = wide * rad,
      low = (v: number) => max(0, floor(((v - 1.7 * s + 1) / 2) * size)),
      high = (v: number) => min(size - 1, floor(((v + 1.7 * s + 1) / 2) * size))
    for (let j = low(cy); j <= high(cy); j++)
      for (let i = low(cx); i <= high(cx); i++) {
        const x = spot(i),
          y = spot(j),
          q = x * x + y * y
        if (q > 1) continue
        const dx = x - cx,
          dy = y - cy,
          dz = sqrt(1 - q) - cz,
          d = sqrt(dx * dx + dy * dy + dz * dz) / s
        if (d > 1.7) continue
        const k = j * size + i
        const lit = (-0.75 * dx + 0.66 * dy) / (s * max(0.25, d))
        const wall = exp(-(((d - 0.84) / 0.2) ** 2)),
          bank = exp(-(((d - 1.14) / 0.17) ** 2))
        light[k]! +=
          strong *
          (1 - 0.62 * sea[k]!) *
          (0.26 * lit * (bank - 1.1 * wall) - 0.07 * +(d < 0.72) + 0.07 * bank)
      }
  }
  const small = size < 500 ? 420 : 2100
  for (let i = 0; i < small; i++) {
    const north = asin(2 * r() - 1) / rad,
      east = (r() * 2 - 1) * 88
    dig(east, north, min(2.6, 0.34 * r() ** -0.52), 0.35 + 0.5 * r())
  }
  for (const [east, north, wide] of old) dig(east, north, wide, 1)
  for (const [east, north, wide, strong, reach] of young) {
    const c = [
      sin(east * rad) * cos(north * rad),
      sin(north * rad),
      cos(east * rad) * cos(north * rad),
    ] as const
    // Rays run out along great circles, broken and of unequal length.
    const rays = Array.from(
      { length: 15 },
      (_, i) => [((i + r() * 0.8) / 15) * 2 * PI, 0.35 + 0.65 * r() ** 1.4, 0.02 + 0.045 * r()] as const,
    )
    const span = sin(min(89, reach) * rad)
    const lo = (v: number) => max(0, floor(((v - span + 1) / 2) * size)),
      hi = (v: number) => min(size - 1, floor(((v + span + 1) / 2) * size))
    for (let j = lo(c[1]); j <= hi(c[1]); j++)
      for (let i = lo(c[0]); i <= hi(c[0]); i++) {
        const x = spot(i),
          y = spot(j),
          q = x * x + y * y
        if (q > 1) continue
        const z = sqrt(1 - q),
          far = Math.acos(clamp(x * c[0] + y * c[1] + z * c[2], -1, 1)) / rad
        if (far > reach) continue
        const a = atan2(y - c[1] * cos(far * rad), x - c[0] * cos(far * rad))
        let ray = 0
        for (const [way, long, thin] of rays) {
          const off = abs(atan2(sin(a - way), cos(a - way)))
          if (off < 4 * thin) ray += exp(-((off / thin) ** 2)) * max(0, 1 - far / (reach * long))
        }
        const broken = 0.55 + 0.45 * noise(x * 17, y * 17) + 0.3 * noise(x * 41, y * 41)
        const halo = exp(-((far / (wide * 2.1)) ** 2))
        light[j * size + i]! +=
          strong * (0.36 * min(1, ray) * max(0, broken) * ramp(wide * 0.9, wide * 1.6, far) + 0.34 * halo)
      }
    dig(east, north, wide, 0.9)
  }
  const bytes = new Uint8Array(n * 4)
  for (let k = 0; k < n; k++) {
    const l = clamp(light[k]!, 0.06, 1.2) / 1.2,
      s = sea[k]!
    // The square root keeps the dark tones smooth in eight bits.
    for (const [c, warm, cold] of [
      [0, 1, 0.9],
      [1, 0.985, 0.97],
      [2, 0.94, 1.1],
    ] as const)
      bytes[k * 4 + c] = Math.round(255 * sqrt(min(1, l * (warm + (cold - warm) * s))))
    bytes[k * 4 + 3] = 255
  }
  const map = new T.DataTexture(bytes, size, size)
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}
