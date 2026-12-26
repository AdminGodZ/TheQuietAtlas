import * as T from 'three'
import type { Framing } from '../game/types'

// Only shown on keyboard focus. Pointer exploration has no highlighted
// targets. Parent-space coordinates keep the marker on a moving object.
export function focusGuide(root: T.Group, views: Record<string, Framing>) {
  const mark = new T.Group()
  for (const [width, tint] of [
    [0.235, 0x203437],
    [0.116, 0xffde89],
  ] as const) {
    const rim = new T.Mesh(
      new T.RingGeometry(1 - width, 1 + width, 4),
      new T.MeshBasicMaterial({
        color: tint,
        depthTest: false,
        depthWrite: false,
        transparent: true,
        toneMapped: false,
      }),
    )
    rim.renderOrder = width > 0.2 ? 999 : 1000
    rim.raycast = () => {}
    mark.add(rim)
  }
  root.add(mark)
  mark.visible = false
  const center = new T.Vector3()
  const bounds = new T.Box3()
  let object: T.Object3D | undefined
  return {
    // Returns where the thing is, if it is there at all.
    focus(id: string, enabled: boolean): T.Vector3 | undefined {
      mark.visible = false
      object = undefined
      if (!enabled) return
      const view = views[id]
      if (view) {
        mark.position.set(...view.target)
        mark.visible = true
        return mark.position.clone()
      }
      root.updateMatrixWorld(true)
      root.traverseVisible((node) => {
        if (object || node.userData.action !== id) return
        object = node
        bounds.setFromObject(node)
        bounds.getCenter(center)
        node.worldToLocal(center)
        mark.visible = true
      })
      return (object as T.Object3D | undefined)?.localToWorld(center.clone())
    },
    draw(camera: T.Vector3) {
      if (!mark.visible) return
      if (object) object.localToWorld(mark.position.copy(center))
      mark.lookAt(camera)
      mark.scale.setScalar(0.012 * mark.position.distanceTo(camera))
    },
  }
}
