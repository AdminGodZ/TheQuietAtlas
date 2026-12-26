import * as T from 'three'
import { measured } from './measure'
import type { Plate } from './plate'

const p = new T.Vector3()

// How high the cloth lies above the wood. In the middle it covers the sand of the
// first note. Its far corner is buried by it.
export const bed = (plate: Plate, x: number, z: number, d: number) => {
  let high = 0
  for (const [a, b] of [
    [0, 0],
    [0.07, 0],
    [-0.07, 0],
    [0, 0.07],
    [0, -0.07],
  ] as const)
    high = Math.max(high, plate.drift(0, x + a, z + b))
  return (high + 0.03) * (1 - T.MathUtils.smoothstep(d, 0.26, 0.5))
}

// The velvet the rosin was wrapped in. It lies on the vault, is bunched up under
// one side of the cake so that this leans towards the sun, and hangs down where
// it reaches over the edge of the lagoon.
export function drape(
  part: T.Object3D,
  violin: T.Group,
  plate: Plate,
  [x, z]: readonly [number, number],
  bunch: { x: number; z: number; high: number },
) {
  const thick = 0.012
  measured(part, violin).traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const at = o.geometry.getAttribute('position') as T.BufferAttribute
    for (let i = 0; i < at.count; i++) {
      p.fromBufferAttribute(at, i)
      const dx = p.x - x,
        dz = p.z - z,
        d = Math.hypot(dx, dz) || 1e-6
      // Follow the thread outwards until there is no wood under it any more.
      let s = 0
      while (s < d && plate.room(x + (dx / d) * s, z + (dz / d) * s) > 0.02) s += 0.01
      const over = Math.max(0, d - s),
        out = over && 0.05 * (1 - Math.exp(-over / 0.05)) + p.y * 0.6
      const hx = x + (dx / d) * (over ? s + out : d),
        hz = z + (dz / d) * (over ? s + out : d)
      const heap = Math.hypot(hx - bunch.x, hz - bunch.z)
      const pillow =
        bunch.high *
        Math.exp(-((heap / 0.17) ** 2)) *
        (1 + 0.1 * Math.sin(9 * Math.atan2(hz - bunch.z, hx - bunch.x)))
      at.setXYZ(
        i,
        hx,
        plate.floor(hx, hz) +
          thick +
          Math.max(pillow, over ? 0 : bed(plate, hx, hz, d)) +
          p.y -
          (over && over - 0.02),
        hz,
      )
    }
    at.needsUpdate = true
    o.geometry.computeVertexNormals()
    o.geometry.computeBoundingSphere()
    o.geometry.computeBoundingBox()
  })
  return part
}
