import * as T from 'three'
import { posesOf } from './repeated'

// Move all corners of a mesh to world space at once. Neighbouring triangles share
// most of them. The models pack theirs into short integers between other data.
// The list is reused, so finish with it before asking for the next.
let moved = new Float64Array(3 * 65536)
export function corners(pos: T.BufferAttribute | T.InterleavedBufferAttribute, matrix: T.Matrix4) {
  const { count, normalized } = pos
  if (moved.length < count * 3) moved = new Float64Array(count * 3)
  const m = matrix.elements
  const packed = pos instanceof T.InterleavedBufferAttribute
  const raw = pos.array,
    stride = packed ? pos.data.stride : pos.itemSize,
    offset = packed ? pos.offset : 0
  const plain = !normalized || raw instanceof Int16Array
  for (let i = 0; i < count; i++) {
    const at = i * stride + offset
    let x, y, z
    if (plain) {
      x = raw[at]!
      y = raw[at + 1]!
      z = raw[at + 2]!
      if (normalized) {
        x = Math.max(x / 32767, -1)
        y = Math.max(y / 32767, -1)
        z = Math.max(z / 32767, -1)
      }
    } else {
      x = pos.getX(i)
      y = pos.getY(i)
      z = pos.getZ(i)
    }
    moved[i * 3] = m[0]! * x + m[4]! * y + m[8]! * z + m[12]!
    moved[i * 3 + 1] = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!
    moved[i * 3 + 2] = m[2]! * x + m[6]! * y + m[10]! * z + m[14]!
  }
  return moved
}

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
    const { data, scale, n } = this
    const facing = -0.00042 * (256 / n) ** 2
    data.fill(0)
    root.traverseVisible((node) => {
      if (!(node instanceof T.Mesh)) return
      if (node instanceof T.InstancedMesh && !node.userData.catchesWeather) return
      if (!catchers.includes(node.material) || (include && !include(node))) return
      const geom = node.geometry as T.BufferGeometry
      const idx = geom.index,
        pos = geom.getAttribute('position')
      if (!idx || !pos) return
      const order = idx.array,
        length = idx.count
      const poses = posesOf(node)
      const count = node instanceof T.InstancedMesh ? node.count : (poses?.count ?? 1)
      for (let i = 0; i < count; i++) {
        if (node instanceof T.InstancedMesh) {
          node.getMatrixAt(i, instance)
          instance.premultiply(node.matrixWorld)
        } else if (poses) instance.fromArray(poses.array, i * 16).premultiply(node.matrixWorld)
        else instance.copy(node.matrixWorld)
        const points = corners(pos, instance)
        for (let k = 0; k < length; k += 3) {
          const a = order[k]! * 3,
            b = order[k + 1]! * 3,
            c = order[k + 2]! * 3
          const px = points[a]!,
            py = points[a + 1]!,
            pz = points[a + 2]!
          const qx = points[b]!,
            qy = points[b + 1]!,
            qz = points[b + 2]!
          const rx = points[c]!,
            ry = points[c + 1]!,
            rz = points[c + 2]!
          const ax = qx - px,
            az = qz - pz,
            bx = rx - px,
            bz = rz - pz
          const det = ax * bz - bx * az
          if (det > facing || Math.max(py, qy, ry) < 0.015) continue
          const x0 = Math.max(0, Math.floor((Math.min(px, qx, rx) + 10) * scale))
          const x1 = Math.min(n - 1, Math.ceil((Math.max(px, qx, rx) + 10) * scale))
          const z0 = Math.max(0, Math.floor((Math.min(pz, qz, rz) + 10) * scale))
          const z1 = Math.min(n - 1, Math.ceil((Math.max(pz, qz, rz) + 10) * scale))
          for (let j = z0; j <= z1; j++) {
            const z = (j + 0.5) / scale - 10 - pz
            for (let i = x0; i <= x1; i++) {
              const x = (i + 0.5) / scale - 10 - px
              const s = (x * bz - z * bx) / det,
                t = (ax * z - az * x) / det
              if (s < 0 || t < 0 || s + t > 1) continue
              const at = i + j * n
              data[at] = Math.max(data[at]!, py + s * (qy - py) + t * (ry - py))
            }
          }
        }
      }
    })
  }
}
