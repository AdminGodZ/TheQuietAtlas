import * as T from 'three'
import { unpacked } from '../../world/modelFiles.ts'
import { notes, sand, left, far, step } from './rules.ts'
import { strew } from './crowd.ts'
import file from '../../assets/silent-violin/plate.bin?url'

// Everything that is known about the belly: how it swings on each note, where
// the sand piles up, and its arch. Made by the script art/silent-violin/plate.py.
// Lengths are metres in the violin's own frame.
export const reachX = 7.2,
  reachZ = 11.6
export const wide = 289,
  long = 465
const coarse = { wide: sand[0]![0]!.length, long: sand[0]!.length }
const vault = { wide: (wide + 1) / 2, long: (long + 1) / 2 }
export const grains = 52000
export const tallest = 0.3849
// The sea round the instrument, from north to south and from west to east.
export const waters = { left: -10, right: 10, far: -30, near: 16, wide: 101, long: 231, reach: 4 }
const low = 1.2726,
  high = 2.38

const padded = (n: number) => (n + 3) & ~3
export async function loadPlate() {
  return makePlate(await unpacked(file))
}

export type Plate = ReturnType<typeof makePlate>
export function makePlate(data?: ArrayBuffer) {
  let at = 0
  const take = (bytes: number) => {
    const start = at
    at += padded(bytes)
    return start
  }
  const cells = wide * long,
    nodes = coarse.wide * coarse.long,
    knots = vault.wide * vault.long
  const swings = data ? new Int8Array(data, take(nodes * notes), nodes * notes) : new Int8Array(nodes * notes)
  const piles = data
    ? new Uint8Array(data, take(cells * notes), cells * notes)
    : new Uint8Array(cells * notes)
  const arch = data ? new Uint16Array(data, take(knots * 2), knots) : new Uint16Array(knots)
  const edge = data ? new Uint8Array(data, take(knots), knots) : new Uint8Array(knots)
  const banks = waters.wide * waters.long
  const coast = data ? new Uint8Array(data, take(banks), banks) : new Uint8Array(banks)

  const space = data ? new Uint8Array(data, take(knots), knots) : new Uint8Array(knots)

  function layers(source: Uint8Array, w: number, h: number) {
    const t = new T.DataArrayTexture(source as Uint8Array<ArrayBuffer>, w, h, notes)
    t.format = T.RedFormat
    t.type = T.UnsignedByteType
    t.minFilter = T.LinearFilter
    t.magFilter = T.LinearFilter
    t.unpackAlignment = 1
    t.needsUpdate = true
    return t
  }
  // The graphics card only filters positive bytes everywhere.
  const swing = layers(
    Uint8Array.from(swings, (v) => v + 128),
    coarse.wide,
    coarse.long,
  )
  const pile = layers(piles, wide, long)
  pile.generateMipmaps = true
  pile.minFilter = T.LinearMipmapLinearFilter
  const heights = Float32Array.from(arch, (v) => low + (v / 65535) * (high - low))
  // The rim is glued to the ribs and holds still. Further in, the wood is free.
  const slack = Float32Array.from(edge, (v) => T.MathUtils.smoothstep(v / 100, 0.62, 2.1))
  const half = new Uint16Array(knots * 2)
  for (let i = 0; i < knots; i++) {
    half[i * 2] = T.DataUtils.toHalfFloat(heights[i]!)
    half[i * 2 + 1] = T.DataUtils.toHalfFloat(slack[i]!)
  }
  const vaulting = new T.DataTexture(half, vault.wide, vault.long, T.RGFormat, T.HalfFloatType)
  vaulting.minFilter = vaulting.magFilter = T.LinearFilter
  vaulting.unpackAlignment = 1
  vaulting.needsUpdate = true

  // Where two notes meet. Filled in anew for every pair that is compared.
  const quiet = new Uint8Array(nodes)
  const calm = new T.DataTexture(quiet, coarse.wide, coarse.long, T.RedFormat)
  calm.minFilter = calm.magFilter = T.LinearFilter
  calm.unpackAlignment = 1
  calm.needsUpdate = true
  function hush(spots: readonly { x: number; z: number }[]) {
    quiet.fill(0)
    const wide_ = 4
    for (const { x, z } of spots) {
      const c = Math.round((x - left) / step),
        r = Math.round((z - far) / step)
      for (let j = -wide_; j <= wide_; j++)
        for (let i = -wide_; i <= wide_; i++) {
          const k = (r + j) * coarse.wide + c + i
          const v = 1 - T.MathUtils.smoothstep(Math.hypot(i, j) * step, 0.42, 0.8)
          if (quiet[k] !== undefined) quiet[k] = Math.max(quiet[k], v * 255)
        }
    }
    calm.needsUpdate = true
  }

  // How calm a point keeps while two notes are compared, from 0 to 1.
  function stillness(x: number, z: number) {
    const c = Math.round((x - left) / step),
      r = Math.round((z - far) / step)
    return (quiet[r * coarse.wide + c] ?? 0) / 255
  }

  const shore = new T.DataTexture(coast as Uint8Array<ArrayBuffer>, waters.wide, waters.long, T.RedFormat)
  shore.minFilter = shore.magFilter = T.LinearFilter
  shore.unpackAlignment = 1
  shore.needsUpdate = true

  function sample(from: ArrayLike<number>, w: number, h: number, x: number, z: number, start = 0) {
    const u = T.MathUtils.clamp(((x + reachX) / (2 * reachX)) * (w - 1), 0, w - 1.0001),
      v = T.MathUtils.clamp(((z + reachZ) / (2 * reachZ)) * (h - 1), 0, h - 1.0001)
    const i = Math.floor(u),
      j = Math.floor(v),
      f = u - i,
      g = v - j,
      k = start + j * w + i
    return (
      (from[k]! * (1 - f) + from[k + 1]! * f) * (1 - g) + (from[k + w]! * (1 - f) + from[k + w + 1]! * f) * g
    )
  }
  return {
    swing,
    pile,
    vaulting,
    shore,
    calm,
    hush,
    stillness,
    // Where each grain rests on a note, as fractions of the whole table.
    crowd: (note: number) =>
      strew(
        grains,
        { wide, long },
        (i) => piles[note * cells + i]! / 255,
        (i) => {
          const c = Math.round(((((i % wide) / (wide - 1)) * 2 - 1) * reachX - left) / step),
            r = Math.round(((Math.floor(i / wide) / (long - 1)) * 2 - 1) * reachZ - far) / step
          return (swings[(note * coarse.long + Math.round(r)) * coarse.wide + c] ?? 0) / 127
        },
        (i) => space[(Math.floor(i / wide) >> 1) * vault.wide + ((i % wide) >> 1)]! > 1,
        907 + note,
      ),
    // Height of the bare wood, and of the sand on top of it.
    floor: (x: number, z: number) => sample(heights, vault.wide, vault.long, x, z),
    // How far it is to the next hole or edge, up to two metres.
    room: (x: number, z: number) => (sample(space, vault.wide, vault.long, x, z) / 255) * 2,
    // The nearest point that keeps a distance from the holes and the edge.
    firm: (x: number, z: number, keep: number): [number, number] => {
      const free = (a: number, b: number) => (sample(space, vault.wide, vault.long, a, b) / 255) * 2
      const e = 0.1
      for (let k = 0; k < 14; k++) {
        const short = keep - free(x, z)
        if (short <= 0.005) break
        const gx = free(x + e, z) - free(x - e, z),
          gz = free(x, z + e) - free(x, z - e)
        const g = Math.hypot(gx, gz)
        if (g < 1e-4) break
        x += (gx / g) * Math.min(short, 0.12)
        z += (gz / g) * Math.min(short, 0.12)
      }
      return [x, z]
    },
    // How strongly it swings on a note, from -1 to 1.
    swinging: (note: number, x: number, z: number) => {
      const c = Math.round((x - left) / step),
        r = Math.round((z - far) / step)
      const v = swings[(note * coarse.long + r) * coarse.wide + c] ?? 0
      return (v / 127) * sample(slack, vault.wide, vault.long, x, z)
    },
    drift: (note: number, x: number, z: number) =>
      (sample(piles, wide, long, x, z, note * cells) / 255) * tallest,
    dispose() {
      for (const t of [swing, pile, vaulting, shore, calm]) t.dispose()
    },
  }
}
