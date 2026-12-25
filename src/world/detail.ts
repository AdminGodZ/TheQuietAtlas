import * as T from 'three'

// The player's own camera, and the height of the picture in pixels. The stage
// keeps them up to date.
export const picture: { height: number; eye?: T.Camera } = { height: 900 }

const middle = new T.Vector3()
// Shows the full version of something from close by and a plainer one from afar,
// where the difference would be smaller than a pixel. Each camera decides for
// itself, so a reflection can be plainer than what it mirrors. Only the player's
// camera decides for something that casts a shadow, or the shadow would flicker
// between the two versions.
export class Detail extends T.LOD {
  private readonly close = new WeakMap<T.Camera, boolean>()
  private readonly casts: boolean
  constructor(
    private readonly fine: T.Object3D[],
    private readonly plain: T.Object3D[],
    // The size that matters, in metres, and how many pixels of it need the full version.
    private readonly size: () => number,
    private readonly pixels: number,
    // The nearest any part of it comes to the camera, measured from its origin.
    private readonly reach: () => T.Sphere | null = () => null,
  ) {
    super()
    this.casts = fine.some((o) => o.castShadow)
    this.add(...fine, ...plain)
    this.show(true)
  }
  private show(close: boolean) {
    for (const o of this.fine) o.visible = close
    for (const o of this.plain) o.visible = !close
  }
  override update(camera: T.Camera) {
    if (this.casts && picture.eye && camera !== picture.eye) return
    const sphere = this.reach()
    const scale = this.matrixWorld.getMaxScaleOnAxis()
    if (sphere) middle.copy(sphere.center).applyMatrix4(this.matrixWorld)
    else middle.setFromMatrixPosition(this.matrixWorld)
    const eye = camera.matrixWorld.elements
    const away = Math.hypot(middle.x - eye[12]!, middle.y - eye[13]!, middle.z - eye[14]!)
    const distance = Math.max(0.01, away - (sphere ? sphere.radius * scale : 0))
    // The second diagonal of a projection is the cotangent of half the view.
    const size =
      (this.size() * scale * camera.projectionMatrix.elements[5]! * picture.height) / (2 * distance)
    // A little slack keeps something that sways at the limit from flickering.
    const close = size > this.pixels * (this.close.get(camera) ? 0.92 : 1)
    this.close.set(camera, close)
    this.show(close)
  }
}

// Dense foliage repeats one small shape thousands of times. Swap it for a plainer
// one wherever a single copy, "size" metres across, spans fewer pixels than given.
export function thrifty(copies: T.InstancedMesh, plain: T.BufferGeometry, size: number, pixels: number) {
  const twin = new T.InstancedMesh(plain, copies.material, 0)
  twin.instanceMatrix = copies.instanceMatrix
  twin.instanceColor = copies.instanceColor
  twin.count = copies.count
  twin.customDepthMaterial = copies.customDepthMaterial
  twin.castShadow = copies.castShadow
  twin.receiveShadow = copies.receiveShadow
  twin.raycast = () => {}
  copies.computeBoundingSphere()
  twin.boundingSphere = copies.boundingSphere
  return new Detail(
    [copies],
    [twin],
    () => size,
    pixels,
    () => copies.boundingSphere,
  )
}
