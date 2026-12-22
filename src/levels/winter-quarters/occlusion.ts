import * as T from 'three'
import { snow, rock, ice } from './atelier'
import type { SurfaceField } from '../../world/surface'

// Sample the horizon over each snow vertex once. Nearby obstacles block
// more of the sky than a distant ridge of the same height. The attenuation
// lives in the existing vertex colours, without another shadow pass.
export function shadeSnow(root: T.Group, field: SurfaceField) {
  const point = new T.Vector3()
  const directions = Array.from({ length: 10 }, (_, j) => {
    const a = (2 * Math.PI * (j + 0.177)) / 10
    return [Math.cos(a), Math.sin(a)] as const
  })
  const radii = [0.137, 0.361, 0.786, 1.573]
  const limit = [0.97, 0.826, 0.629, 0.421]
  root.traverseVisible((node) => {
    if (
      !(node instanceof T.Mesh) ||
      node instanceof T.InstancedMesh ||
      ![snow, rock, ice].includes(node.material)
    )
      return
    const g = node.geometry as T.BufferGeometry
    const pts = g.getAttribute('position'),
      colour = g.getAttribute('color')
    if (!colour) return
    for (let i = 0; i < pts.count; i++) {
      point.fromBufferAttribute(pts, i).applyMatrix4(node.matrixWorld)
      const { x, y, z } = point
      if (y < 0.01 || y > 4.16 || Math.abs(x) > 10) continue
      let coverage = 0
      for (let k = 0; k < directions.length; k++) {
        const [dx, dz] = directions[k]!
        let horizon = 0
        for (let j = 0; j < 4; j++) {
          const r = radii[j]!
          const rise = field.sample(x + r * dx, z + r * dz) - y - 0.063
          if (rise <= 0) continue
          const blocked = (limit[j]! * rise) / Math.sqrt(rise * rise + r * r)
          if (blocked > horizon) horizon = blocked
        }
        coverage += horizon
      }
      // Open ground keeps its colour.
      if (!coverage) continue
      const f = 1 - (0.79 * coverage) / directions.length
      colour.setXYZ(i, colour.getX(i) * f * f, colour.getY(i) * f ** 1.734, colour.getZ(i) * f ** 1.485)
    }
    colour.needsUpdate = true
  })
}
