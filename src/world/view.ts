import type { View } from '../game/types'
import * as T from 'three'
import { v, PI } from './craft'

export interface Hit {
  key: string
  point: T.Vector3
  label: string
}
export function controls(
  canvas: HTMLCanvasElement,
  camera: T.PerspectiveCamera,
  scene: T.Scene,
  touched: (hit: Hit) => void,
  move: (hit: Hit, dx: number, dy: number) => boolean,
  invalidate: () => void,
) {
  let mode: View = 'title'
  let yaw = 0,
    pitch = 0,
    range = 0,
    base = 0,
    zoom = 1
  const target = v(),
    home = v(0, 2.39, 0.16)
  const ray = new T.Raycaster()
  const pointers = new Map<number, T.Vector2>()
  let hold: Hit | undefined,
    dragged = false,
    start = new T.Vector2()
  const clamp = T.MathUtils.clamp
  function apply() {
    camera.position.setFromSphericalCoords(range, PI / 2 - pitch, yaw).add(target)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    invalidate()
  }
  function fit() {
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1
    camera.clearViewOffset()
    camera.aspect = w / h
    const mobile = w / h <= 0.8
    const menu = mode === 'title'
    const span = menu
      ? Math.max(13.95, (mobile ? 16.1 : 24.15) / camera.aspect)
      : mode === 'atlas'
        ? Math.max(13.4, 17.8 / camera.aspect)
        : Math.max(12.2, 17.5 / camera.aspect)
    if (menu) camera.setViewOffset(w, h, mobile ? 0 : -0.197 * w, mobile ? 0.259 * h : 0, w, h)
    // Keep portrait cameras inside the distant treeline, including at maximum zoom out.
    camera.fov = Math.max(25, (360 / PI) * Math.atan(span / 54))
    camera.updateProjectionMatrix()
    base = span / (2 * Math.tan((camera.fov * PI) / 360))
    range = base * zoom
    apply()
  }
  function reset(next: View = mode) {
    mode = next
    pointers.clear()
    hold = undefined
    canvas.style.cursor = 'grab'
    yaw = 0.403
    pitch = 0.39
    zoom = 1
    target.copy(home)
    if (mode === 'atlas') {
      yaw = 0.48
      pitch = 0.49
      target.y = 2.13
    }
    if (mode === 'title') {
      yaw = -0.53
      pitch = 0.423
      target.set(0, 3.42, 0)
    }
    fit()
  }
  function pick(e: MouseEvent) {
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        1 - ((e.clientY - rect.top) / rect.height) * 2,
      ),
      camera,
    )
    for (const hit of ray.intersectObjects(
      scene.children.filter((o) => o.visible),
      true,
    )) {
      if (hit.object instanceof T.Sprite || hit.object instanceof T.Points || !hit.object.visible)
        continue
      let obj: T.Object3D | null = hit.object
      while (obj) {
        if (obj.userData.action)
          return { key: obj.userData.action, point: hit.point, label: obj.userData.label } as Hit
        obj = obj.parent
      }
      return { key: hit.object.name === 'Lake' ? 'lake' : '', point: hit.point, label: '' }
    }
    return undefined
  }
  function dolly(factor: number) {
    range = clamp(range * factor, 3.4, Math.min(35, base * 1.55))
    zoom = range / base
    apply()
  }
  function pan(dx: number, dy: number) {
    const k = (range * Math.tan((camera.fov * PI) / 360) * 2) / canvas.clientHeight
    target.addScaledVector(v().setFromMatrixColumn(camera.matrixWorld, 0), -dx * k)
    target.addScaledVector(v().setFromMatrixColumn(camera.matrixWorld, 1), dy * k)
    target.clamp(v(-5, 0.3, -3.4), v(5, 6.5, 3.6))
    apply()
  }
  function turn(dx: number, dy: number) {
    yaw -= dx * (mode === 'atlas' ? 0.011 : 0.0066)
    pitch =
      mode === 'atlas' ? clamp(pitch + dy * 0.005, 0.22, 0.76) : clamp(pitch + dy * 0.005, 0.042, 1.44)
    apply()
  }
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onwheel = (e) => {
    if (mode === 'atlas') return
    e.preventDefault()
    dolly(Math.exp(clamp(e.deltaY, -150, 150) * 0.00165))
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    canvas.focus({ preventScroll: true })
    start.set(e.clientX, e.clientY)
    pointers.set(e.pointerId, start.clone())
    dragged = pointers.size > 1
    hold = mode !== 'atlas' && e.button === 0 && !e.shiftKey ? pick(e) : undefined
  }
  canvas.onpointermove = (e) => {
    const p = pointers.get(e.pointerId)
    if (!p) {
      if (mode === 'atlas') return
      if (e.pointerType !== 'mouse') return
      const hit = pick(e)
      canvas.style.cursor = hit?.key && hit.key !== 'lake' ? 'pointer' : 'grab'
      return
    }
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y
    if (!dragged && start.distanceTo(p) < 3 && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 4)
      return
    dragged = true
    canvas.style.cursor = 'grabbing'
    if (pointers.size > 1) {
      if (mode === 'atlas') return
      const other = [...pointers.values()].find((x) => x !== p)!
      const distance = p.distanceTo(other)
      p.set(e.clientX, e.clientY)
      dolly(distance / Math.max(1, p.distanceTo(other)))
      pan(dx / 2, dy / 2)
      return
    }
    p.set(e.clientX, e.clientY)
    if (mode !== 'atlas' && (e.buttons === 4 || e.shiftKey)) pan(dx, dy)
    else if (!hold || !move(hold, dx, dy)) turn(dx, dy)
  }
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    pointers.delete(e.pointerId)
    hold = undefined
  }
  canvas.onpointerup = (e) => {
    if (!dragged && hold) touched(hold)
    hold = undefined
    pointers.delete(e.pointerId)
    canvas.style.cursor = 'grab'
  }
  canvas.ondblclick = (e) => {
    if (mode === 'atlas') return
    const hit = pick(e)
    if (!hit || hit.key === 'lake' || hit.key.startsWith('lamp-')) return
    target.copy(hit.point).clamp(v(-5, 0.3, -3.4), v(5, 6.5, 3.6))
    dolly(6.8 / range)
  }
  function key(e: KeyboardEvent) {
    if (mode === 'atlas' && (e.code === 'Equal' || e.code === 'Minus')) return
    switch (e.code) {
      case 'ArrowLeft':
        turn(15, 0)
        break
      case 'ArrowRight':
        turn(-15, 0)
        break
      case 'ArrowUp':
        turn(0, 17)
        break
      case 'ArrowDown':
        turn(0, -17)
        break
      case 'Minus':
        dolly(1.15)
        break
      case 'Equal':
        dolly(0.87)
        break
      case 'Space':
      case 'Home':
        reset()
        break
      default:
        return
    }
    e.preventDefault()
  }
  canvas.onkeydown = key
  reset()
  return { fit, reset, target }
}
