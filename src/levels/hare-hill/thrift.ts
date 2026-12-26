import * as T from 'three'
import { picture } from '../../world/detail'

// One list of small things that grow all over the hill, in the order of their plants.
export type Spray = { at: number[]; hinge: number[]; part: number[]; out: number[] }
const names = { at: ['at', 3], hinge: ['hinge', 3], part: ['part', 4], out: ['out_', 3] } as const
type Bed = { from: number; to: number; middle: T.Vector3; radius: number; close: boolean }

// A plant that is close by shows every petal and every lobe of a leaf. For all the others
// a plain shape will do, because one of their flowers covers no more than a few pixels.
// Whoever changes sides moves from one mesh to the other, so there are never more than two.
export class Thrift extends T.LOD {
  private readonly beds: Bed[]
  private readonly sources: Record<string, Float32Array>
  constructor(
    spray: Spray,
    starts: number[],
    private readonly fine: T.Mesh,
    private readonly plain: T.Mesh,
    // How large one of them is, and from how many pixels on it needs the full shape.
    private readonly size: number,
    private readonly pixels: number,
  ) {
    super()
    this.add(fine, plain)
    this.sources = Object.fromEntries(Object.entries(spray).map(([k, list]) => [k, new Float32Array(list)]))
    const all = spray.at.length / 3
    const box = new T.Box3(),
      p = new T.Vector3(),
      ball = new T.Sphere()
    this.beds = starts.map((from, i) => {
      const to = starts[i + 1] ?? all
      box.makeEmpty()
      for (let k = from; k < to; k++) box.expandByPoint(p.fromArray(spray.at, k * 3))
      box.getBoundingSphere(ball)
      return { from, to, middle: ball.center.clone(), radius: ball.radius, close: true }
    })
    for (const mesh of [fine, plain])
      for (const [name, size] of Object.values(names))
        mesh.geometry.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(all * size), size))
    this.share()
  }
  private share() {
    for (const [mesh, close] of [
      [this.fine, true],
      [this.plain, false],
    ] as const) {
      const g = mesh.geometry as T.InstancedBufferGeometry
      let n = 0
      for (const bed of this.beds) {
        if (bed.close !== close) continue
        for (const [key, [name, size]] of Object.entries(names)) {
          const to = g.getAttribute(name) as T.InstancedBufferAttribute
          to.array.set(this.sources[key]!.subarray(bed.from * size, bed.to * size), n * size)
          to.needsUpdate = true
        }
        n += bed.to - bed.from
      }
      g.instanceCount = n
      mesh.visible = n > 0
    }
  }
  override update(camera: T.Camera) {
    if (picture.eye && camera !== picture.eye) return
    const e = camera.matrixWorld.elements
    const scale = (this.size * camera.projectionMatrix.elements[5]! * picture.height) / 2
    let changed = false
    for (const bed of this.beds) {
      const { middle, radius } = bed
      const away = Math.hypot(middle.x - e[12]!, middle.y - e[13]!, middle.z - e[14]!) - radius
      const close = scale / Math.max(0.3, away) > this.pixels * (bed.close ? 0.92 : 1)
      if (close !== bed.close) changed = true
      bed.close = close
    }
    if (changed) this.share()
  }
}
