import * as T from 'three'
import { v } from './craft'

// Rasterise the upper surfaces of designated meshes into a height field.
// A constant-time lookup per particle keeps rain, petals and snow affordable.
export class SurfaceField {
  private readonly n: number
  private readonly data: Float32Array
  private readonly scale: number
  constructor(size = 256) {
    this.n = size
    this.data = new Float32Array(size * size)
    this.scale = size / 20
  }
  sample(x: number, z: number) {
    const i = Math.floor((x + 10) * this.scale),
      j = Math.floor((z + 10) * this.scale)
    if (i < 0 || j < 0 || i >= this.n || j >= this.n) return 0
    return this.data[i + j * this.n]!
  }
  bake(root: T.Group, catchers: T.Material[], include?: (mesh: T.Mesh) => boolean) {
    root.updateMatrixWorld(true)
    const instance = new T.Matrix4()
    const a = v(),
      b = v(),
      c = v()
    const scale = this.scale,
      n = this.n
    this.data.fill(0)
    root.traverseVisible((node) => {
      if (!(node instanceof T.Mesh)) return
      if (node instanceof T.InstancedMesh && !node.userData.catchesWeather) return
      if (!catchers.includes(node.material) || (include && !include(node))) return
      const geom = node.geometry as T.BufferGeometry
      const idx = geom.index,
        pos = geom.getAttribute('position')
      if (!idx || !pos) return
      const count = node instanceof T.InstancedMesh ? node.count : 1
      for (let i = 0; i < count; i++) {
        if (node instanceof T.InstancedMesh) {
          node.getMatrixAt(i, instance)
          instance.premultiply(node.matrixWorld)
        } else instance.copy(node.matrixWorld)
        for (let k = 0; k < idx.count; k += 3) {
          a.fromBufferAttribute(pos, idx.getX(k)).applyMatrix4(instance)
          b.fromBufferAttribute(pos, idx.getX(k + 1)).applyMatrix4(instance)
          c.fromBufferAttribute(pos, idx.getX(k + 2)).applyMatrix4(instance)
          const ax = b.x - a.x,
            az = b.z - a.z,
            bx = c.x - a.x,
            bz = c.z - a.z
          const det = ax * bz - bx * az
          if (det > -0.00042 * (256 / n) ** 2 || Math.max(a.y, b.y, c.y) < 0.015) continue
          const x0 = Math.max(0, Math.floor((Math.min(a.x, b.x, c.x) + 10) * scale))
          const x1 = Math.min(n - 1, Math.ceil((Math.max(a.x, b.x, c.x) + 10) * scale))
          const z0 = Math.max(0, Math.floor((Math.min(a.z, b.z, c.z) + 10) * scale))
          const z1 = Math.min(n - 1, Math.ceil((Math.max(a.z, b.z, c.z) + 10) * scale))
          for (let j = z0; j <= z1; j++) {
            const z = (j + 0.5) / scale - 10 - a.z
            for (let i = x0; i <= x1; i++) {
              const x = (i + 0.5) / scale - 10 - a.x
              const s = (x * bz - z * bx) / det,
                t = (ax * z - az * x) / det
              if (s < 0 || t < 0 || s + t > 1) continue
              const at = i + j * n
              this.data[at] = Math.max(this.data[at]!, a.y + s * (b.y - a.y) + t * (c.y - a.y))
            }
          }
        }
      }
    })
  }
}
