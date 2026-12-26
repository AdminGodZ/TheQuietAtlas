import * as T from 'three'
import site from './layout.json' with { type: 'json' }
import { clamp } from '../../world/motion'
import { feet } from './circle'
import { den, doorstep, facing, gates, spots, terrace, thread, tracks } from './ground'
import { stones } from './rules'
import { seatTurn } from './stones'

// A map of the hill from above. Red and green hold the distance to the edge of
// the chalk figure and of the paths, so that both stay sharp from close by.
// Blue is bare, trodden ground, and alpha is how tall the grass grows.
export const low = [-17.2, -12.4] as const
export const span = [34.4, 26.4] as const
const wide = 2048,
  high = 1572
// The furthest distance that a channel can tell, in metres.
export const reach = 0.64

export type Field = ReturnType<typeof survey>
export function survey() {
  const count = wide * high
  const figure = new Float32Array(count).fill(-reach),
    path = new Float32Array(count).fill(-reach),
    bare = new Float32Array(count),
    tall = new Float32Array(count).fill(1)
  const sx = wide / span[0],
    sz = high / span[1]
  function each(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    visit: (i: number, x: number, z: number) => void,
  ) {
    const a = Math.max(0, Math.floor((x0 - low[0]) * sx)),
      b = Math.min(wide - 1, Math.ceil((x1 - low[0]) * sx))
    const c = Math.max(0, Math.floor((z0 - low[1]) * sz)),
      d = Math.min(high - 1, Math.ceil((z1 - low[1]) * sz))
    for (let j = c; j <= d; j++)
      for (let i = a; i <= b; i++) visit(j * wide + i, low[0] + (i + 0.5) / sx, low[1] + (j + 0.5) / sz)
  }
  function draw(layer: Float32Array, line: readonly (readonly number[])[], width?: number) {
    for (let k = 1; k < line.length; k++) {
      const [ax, az, aw = 0] = line[k - 1]!,
        [bx, bz, bw = 0] = line[k]!
      const wa = width ?? aw,
        wb = width ?? bw
      const far = Math.max(wa, wb) + reach
      const dx = bx! - ax!,
        dz = bz! - az!,
        l = dx * dx + dz * dz || 1
      each(
        Math.min(ax!, bx!) - far,
        Math.min(az!, bz!) - far,
        Math.max(ax!, bx!) + far,
        Math.max(az!, bz!) + far,
        (i, x, z) => {
          const f = clamp(((x - ax!) * dx + (z - az!) * dz) / l, 0, 1)
          const d = wa + (wb - wa) * f - Math.hypot(x - ax! - dx * f, z - az! - dz * f)
          if (d > layer[i]!) layer[i] = d
        },
      )
    }
  }
  for (const stroke of site.chalk) draw(figure, thread(stroke, 0.09))
  for (const track of tracks) draw(path, track, 0.1)
  // Turf never holds around a stone that everybody leans on.
  feet.forEach(([[x, z], , r], i) => {
    each(x - 2 * r, z - 2 * r, x + 2 * r, z + 2 * r, (at, u, v) => {
      const a = Math.atan2(v - z, u - x)
      const worn =
        r * (1 + 0.16 * Math.sin(2 * a + 2.3 * i) + 0.09 * Math.sin(5 * a + i) + 0.04 * Math.sin(11 * a))
      path[at] = Math.max(path[at]!, worn - Math.hypot(u - x, v - z))
    })
  })
  for (const place of stones) {
    const [x, z] = spots[place]!,
      a = seatTurn(x)
    const end = (d: number) => [
      x + d * Math.cos(a) + 0.08 * Math.sin(a),
      z - d * Math.sin(a) + 0.08 * Math.cos(a),
    ]
    draw(path, [end(-0.4), end(0.4)], 0.66)
  }
  // A hedge that grows on the chalk keeps the turf around its two posts.
  for (const gate of gates) {
    if (!gate) continue
    const [dx, dz] = facing(gate[2])
    for (const side of [-0.7, 0.7]) {
      const px = gate[0] + side * dz,
        pz = gate[1] - side * dx
      each(px - 0.8, pz - 0.8, px + 0.8, pz + 0.8, (at, x, z) => {
        figure[at] = Math.min(figure[at]!, Math.hypot(x - px, z - pz) - 0.2)
      })
    }
  }
  spots.forEach(([x, z], i) => {
    const r = i === 0 ? 0.62 : i === spots.length - 1 ? 0.8 : 0.56
    each(x - r * 1.6, z - r * 1.6, x + r * 1.6, z + r * 1.6, (at, u, v) => {
      const d = Math.hypot(u - x, (v - z) * 1.15) / r
      bare[at] = Math.max(bare[at]!, clamp(1.5 - d, 0, 1))
    })
  })
  const [px, pz, pr] = site.pond as [number, number, number]
  each(px - 3, pz - 3, px + 3, pz + 3, (at, x, z) => {
    const d = Math.hypot(x - px, z - pz) - pr
    bare[at] = Math.max(bare[at]!, 1 - T.MathUtils.smoothstep(d, 0.12, 0.2))
  })
  // The sill of the burrow is swept clean by paws.
  each(den.x - 2.4, den.z - 0.4, den.x + 2.4, den.z + 1.2, (at, x, z) => {
    const d = Math.hypot((x - den.x) / (den.wide - 0.2), Math.max(0, doorstep(x, z)) / 0.6)
    if (doorstep(x, z) > -0.08) bare[at] = Math.max(bare[at]!, clamp(0.5 + 4 * (1 - d), 0, 1))
  })
  // On the steps of the sheep the grass is cropped short, and long on the bank below them.
  const cell = 4,
    cols = Math.ceil(wide / cell) + 1,
    cropped = new Float32Array(cols * (Math.ceil(high / cell) + 1))
  for (let i = 0; i < cropped.length; i++) {
    const [much, f] = terrace(low[0] + ((i % cols) * cell) / sx, low[1] + (Math.floor(i / cols) * cell) / sz)
    if (much > 0)
      cropped[i] = much * T.MathUtils.smoothstep(f, 0.36, 0.52) * (1 - T.MathUtils.smoothstep(f, 0.86, 0.98))
  }
  const crop = (i: number) => {
    const x = (i % wide) / cell,
      y = Math.floor(i / wide) / cell,
      a = Math.floor(x),
      b = Math.floor(y),
      k = b * cols + a,
      u = x - a,
      v = y - b
    return (
      (cropped[k]! * (1 - u) + cropped[k + 1]! * u) * (1 - v) +
      (cropped[k + cols]! * (1 - u) + cropped[k + cols + 1]! * u) * v
    )
  }
  const bytes = new Uint8Array(count * 4)
  const byte = (x: number) => clamp(Math.round(255 * x), 0, 255)
  for (let i = 0; i < count; i++) {
    const short = Math.max(
      0.55 * crop(i),
      T.MathUtils.smoothstep(figure[i]!, -0.05, 0.03),
      0.92 * T.MathUtils.smoothstep(path[i]!, -0.2, 0.05),
      // Short turf between a clearing and its ring.
      0.66 * T.MathUtils.smoothstep(bare[i]!, 0.08, 0.14),
      0.96 * (1 - T.MathUtils.smoothstep(Math.abs(bare[i]! - 0.25), 0.07, 0.11)),
      0.96 * T.MathUtils.smoothstep(bare[i]!, 0.42, 0.5),
    )
    tall[i] = 1 - short
    bytes[i * 4] = byte(0.5 + figure[i]! / (2 * reach))
    bytes[i * 4 + 1] = byte(0.5 + path[i]! / (2 * reach))
    bytes[i * 4 + 2] = byte(bare[i]!)
    bytes[i * 4 + 3] = byte(tall[i]!)
  }
  const map = new T.DataTexture(bytes, wide, high)
  map.magFilter = map.minFilter = T.LinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  const at = (layer: Float32Array, x: number, z: number) =>
    layer[
      clamp(Math.floor((z - low[1]) * sz), 0, high - 1) * wide +
        clamp(Math.floor((x - low[0]) * sx), 0, wide - 1)
    ]!
  return {
    map,
    figure: (x: number, z: number) => at(figure, x, z),
    path: (x: number, z: number) => at(path, x, z),
    tall: (x: number, z: number) => at(tall, x, z),
  }
}
