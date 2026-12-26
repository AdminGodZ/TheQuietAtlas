import * as T from 'three'

// Like the wings of a stage. The sea shows a plain twin of everything that has
// one, since its waves swallow the detail. Shadows are thrown by bodies that no
// camera ever sees. Both are put in place while the scene is being collected:
// one prompter stands before all others in the list, one after them.
class Prompter extends T.LOD {
  constructor(private readonly call: (below: boolean) => void) {
    super()
  }
  override update(camera: T.Camera) {
    this.call(camera.matrixWorld.elements[13]! < 0)
  }
}
export function wings(
  root: T.Object3D,
  cast: { fine: T.Object3D[]; plain: T.Object3D[]; dark: T.Object3D[] },
) {
  const { fine, plain, dark } = cast
  const first = new Prompter((below) => {
    for (const o of fine) o.visible = !below
    for (const o of plain) o.visible = below
    for (const o of dark) o.visible = false
  })
  const last = new Prompter(() => {
    for (const o of fine) o.visible = true
    for (const o of plain) o.visible = false
    for (const o of dark) o.visible = true
  })
  root.add(last, first)
  root.children.unshift(root.children.pop()!)
}
