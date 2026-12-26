import type { View, Framing, Opening } from '../game/types'
import * as T from 'three'
import { boardView } from './board'
import { v, PI } from './craft'

export interface Hit {
  key: string
  point: T.Vector3
  label: string
  target?: T.Vector3
}
export function controls(
  canvas: HTMLCanvasElement,
  camera: T.PerspectiveCamera,
  scene: T.Scene,
  {
    touched,
    move,
    press,
    invalidate,
    center,
    release,
    constrainCamera,
    dragNormal,
    pressed,
    noticed,
    rested,
  }: {
    touched: (hit: Hit) => void
    move: (hit: Hit, dx: number, dy: number) => boolean
    press: (hit: Hit) => void
    invalidate: () => void
    center: () => void
    release: (over?: () => Hit | undefined) => void
    constrainCamera: (eye: T.Vector3, target: T.Vector3) => void
    dragNormal: (key: string) => T.Vector3 | undefined
    noticed?: (hit: Hit | undefined, held?: boolean) => void
    rested?: (hit: Hit) => boolean
    pressed: (code: string) => boolean
  },
) {
  let mode: View = 'title'
  let framing: Opening | undefined
  let zoomed = false
  let detail: Framing | undefined
  let lastViewClick: { x: number; y: number; time: number } | undefined
  // Removing a wall can expose another control at exactly the same pixel.
  // A double-click on the house should never operate the newly exposed prop.
  function sameViewClick(e: MouseEvent) {
    return (
      lastViewClick &&
      e.timeStamp - lastViewClick.time < 425 &&
      Math.hypot(e.clientX - lastViewClick.x, e.clientY - lastViewClick.y) < 6
    )
  }
  let flight:
    | {
        start: T.Vector3
        spec: Framing
        fromYaw: number
        fromPitch: number
        fromRange: number
        arc: number
        u: number
      }
    | undefined
  let yaw = 0,
    pitch = 0,
    range = 0,
    base = 0,
    zoom = 1
  const target = v(),
    home = v(0, 2.39, 0.16)
  const ray = new T.Raycaster()
  const dragPlane = new T.Plane(new T.Vector3(0, 1, 0))
  const candidates: T.Mesh[] = []
  const pointers = new Map<number, T.Vector2>()
  let hold: Hit | undefined,
    dragged = false,
    start = new T.Vector2()
  const clamp = T.MathUtils.clamp
  const near = 2.6
  function clampTarget() {
    const [low, high] = framing?.panBounds ?? [[-8, 0.3, -5] as const, [8, 10, 6] as const]
    target.clamp(v(...low), v(...high))
  }
  function apply() {
    camera.position.setFromSphericalCoords(range, PI / 2 - pitch, yaw).add(target)
    constrainCamera(camera.position, target)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    invalidate()
  }
  function framedRange(spec: Framing) {
    const span = Math.max(spec.height, spec.width / camera.aspect)
    return span / (2 * Math.tan((camera.fov * PI) / 360))
  }
  // The height of the page, as of the last fit.
  let tall = Infinity
  const board = () => boardView(framing, camera.aspect, tall)
  function fit() {
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1
    const before = board()
    const free = mode === 'play' && !zoomed && !detail && !flight
    const previousClose = free && before && framedRange(before)
    camera.clearViewOffset()
    camera.aspect = w / h
    tall = h
    const after = board()
    if (mode === 'play' && !zoomed && detail && detail !== after) {
      // Turning the phone brings the other view of the board.
      detail = after
      flight = undefined
      target.set(...after!.target)
      yaw = after!.yaw
      pitch = after!.pitch
    }
    const portrait = w <= h
    const menu = mode === 'title'
    const span = menu
      ? portrait
        ? Math.max(32, 16.6 / camera.aspect)
        : Math.max(15.4, 25.2 / camera.aspect)
      : mode === 'atlas'
        ? Math.max(13.4, 17.8 / camera.aspect)
        : Math.max(12.2, 17.5 / camera.aspect)
    const framed = framing
      ? Math.max(framing.height, framing.width / camera.aspect) * (mode === 'atlas' ? 1.17 : 1)
      : span
    if (menu) {
      // Centre the model in the space above or beside the menu, including
      // its reflections and the boat, which sits to the right of the pier.
      camera.setViewOffset(w, h, portrait ? 0 : -0.186 * w, portrait ? 0.261 * h : 0.014 * h, w, h)
    }
    // Keep portrait cameras inside the distant treeline, including at maximum zoom out.
    camera.fov = Math.max(
      25,
      (360 / PI) * Math.atan(framed / (framing ? 2 * (framing.distance ?? 30) : 54)),
    )
    camera.updateProjectionMatrix()
    const fitted = framed / (2 * Math.tan((camera.fov * PI) / 360))
    if (after && previousClose && range < base) {
      // Rotation changes the relative sizes of the board and the full island.
      // Preserve close zoom or the current position between those two views.
      const close = framedRange(after)
      range =
        range <= previousClose
          ? Math.max(near, close * (range / previousClose))
          : T.MathUtils.mapLinear(range, previousClose, base, close, fitted)
    } else range = detail && !flight ? framedRange(detail) : fitted * zoom
    base = fitted
    zoom = range / base
    apply()
  }
  function reset(next: View = mode, layout: Opening | null | undefined = framing) {
    lastViewClick = undefined
    framing = layout ?? undefined
    zoomed = false
    detail = next === 'play' ? board() : undefined
    flight = undefined
    mode = next
    pointers.clear()
    release()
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
      yaw = -0.445
      pitch = 0.306
      target.set(0, 4.32, 0)
    }
    const start = detail ?? framing
    if (start) {
      target.set(...start.target)
      yaw = start.yaw
      pitch = start.pitch + (mode === 'atlas' ? 0.065 : 0)
    }
    fit()
  }
  function inspect(spec: Framing | undefined, instant: boolean) {
    if (!framing) return
    if (spec && spec === framing.playView) spec = board()!
    zoomed = !!spec && spec !== board()
    detail = spec
    const to = spec ?? framing
    const shortest = Math.atan2(Math.sin(to.yaw - yaw), Math.cos(to.yaw - yaw))
    flight = {
      start: target.clone(),
      spec: to,
      fromYaw: to.yaw - shortest,
      fromPitch: pitch,
      fromRange: range,
      arc: framing.flyover ? clamp((Math.abs(shortest) - 1.109) / 1.541, 0, 1) : 0,
      u: 0,
    }
    advance(instant ? 2 : 0)
  }
  function pose(spec: Framing) {
    target.set(...spec.target)
    yaw = spec.yaw
    pitch = spec.pitch
    range = framedRange(spec)
    zoom = range / base
    apply()
  }
  function advance(dt: number) {
    if (!flight) {
      if (!detail?.follow || !dt) return
      const to = v(...detail.target)
      if (target.distanceToSquared(to) < 1e-6) return
      target.lerp(to, 1 - Math.exp(-3.4 * dt))
      apply()
      return
    }
    flight.u = clamp(flight.u + dt / (0.95 + 0.561 * flight.arc), 0, 1)
    const { spec, u } = flight
    const k = u * u * u * (u * (u * 6 - 15) + 10)
    target.lerpVectors(flight.start, v(...spec.target), k)
    yaw = T.MathUtils.lerp(flight.fromYaw, spec.yaw, k)
    // Back away during long turns around tall islands to keep the sides
    // out of the lens. The original framing is exact at either endpoint.
    const arc = flight.arc * Math.sin(Math.PI * u) ** 2
    pitch = T.MathUtils.lerp(flight.fromPitch, spec.pitch, k) + arc * 0.207
    const fitted = framedRange(spec)
    range = T.MathUtils.lerp(flight.fromRange, fitted, k) + arc * (framing?.flyover ?? 0)
    zoom = range / base
    if (u >= 1) flight = undefined
    apply()
  }
  function aim(e: MouseEvent) {
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        1 - ((e.clientY - rect.top) / rect.height) * 2,
      ),
      camera,
    )
  }
  function pick(e: MouseEvent) {
    aim(e)
    candidates.length = 0
    scene.traverseVisible((object) => {
      if (object instanceof T.Mesh) candidates.push(object)
    })
    const hits = ray.intersectObjects(candidates, false)
    candidates.length = 0
    for (const hit of hits) {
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
    flight = undefined
    detail = undefined
    // A wide island can start beyond the original lake's 39 metre
    // limit. The first scroll must not jump in when it asks to zoom out.
    const far = Math.min(Math.max(39, base * 1.12), base * 1.55)
    const next = clamp(range * factor, framing ? near : 3.4, far)
    const home = board()
    if (mode === 'play' && !zoomed && framing && home) {
      // Pull back to the whole island only beyond the board. Apply the
      // difference so manual panning and orbiting survive a zoom gesture.
      const close = framedRange(home)
      const weight = (r: number) => T.MathUtils.smoothstep(r, close, base)
      const delta = weight(next) - weight(range)
      if (delta) {
        target.addScaledVector(v(...framing.target).sub(v(...home.target)), delta)
        clampTarget()
        yaw += (framing.yaw - home.yaw) * delta
        pitch = clamp(pitch + (framing.pitch - home.pitch) * delta, 0.042, 1.44)
      }
    }
    range = next
    zoom = range / base
    apply()
  }
  function pan(dx: number, dy: number) {
    const k = (range * Math.tan((camera.fov * PI) / 360) * 2) / canvas.clientHeight
    target.addScaledVector(v().setFromMatrixColumn(camera.matrixWorld, 0), -dx * k)
    target.addScaledVector(v().setFromMatrixColumn(camera.matrixWorld, 1), dy * k)
    clampTarget()
    apply()
  }
  function turn(dx: number, dy: number) {
    yaw -= dx * (mode === 'atlas' ? 0.011 : 0.0066)
    pitch =
      mode === 'atlas'
        ? clamp(pitch + dy * 0.005, 0.22, 0.76)
        : clamp(pitch + dy * 0.005, 0.042, 1.44)
    apply()
  }
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onwheel = (e) => {
    if (mode === 'atlas') return
    e.preventDefault()
    dolly(Math.exp(clamp(e.deltaY, -150, 150) * 0.00165))
  }
  let resting = 0
  canvas.onpointerdown = (e) => {
    window.clearTimeout(resting)
    canvas.setPointerCapture(e.pointerId)
    canvas.focus({ preventScroll: true })
    start.set(e.clientX, e.clientY)
    pointers.set(e.pointerId, start.clone())
    dragged = pointers.size > 1
    if (dragged) release()
    hold = !dragged && mode !== 'atlas' && e.button === 0 && !e.shiftKey ? pick(e) : undefined
    if (hold) {
      dragPlane.normal.copy(dragNormal(hold.key) ?? v(0, 1, 0))
      // At a grazing angle use the screen plane to avoid unstable ray
      // intersections far beyond the scene. Keep it fixed for this grab.
      if (Math.abs(dragPlane.normal.dot(ray.ray.direction)) < 0.14)
        camera.getWorldDirection(dragPlane.normal)
      dragPlane.setFromNormalAndCoplanarPoint(dragPlane.normal, hold.point)
      press(hold)
      resting = window.setTimeout(() => {
        if (hold && !dragged && rested?.(hold)) dragged = true
      }, 380)
    }
    // A finger cannot hover, but it can rest before it lifts.
    if (e.pointerType !== 'mouse' && mode !== 'atlas') noticed?.(hold, true)
  }
  canvas.onpointermove = (e) => {
    const p = pointers.get(e.pointerId)
    if (!p) {
      if (mode === 'atlas') return
      if (e.pointerType !== 'mouse') return
      const hit = pick(e)
      canvas.style.cursor = hit?.key && hit.key !== 'lake' ? 'pointer' : 'grab'
      noticed?.(hit)
      return
    }
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y
    if (
      !dragged &&
      start.distanceTo(p) < 3 &&
      Math.hypot(e.clientX - start.x, e.clientY - start.y) < 4
    )
      return
    if (!dragged) noticed?.(undefined)
    dragged = true
    if (flight) detail = undefined
    flight = undefined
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
    if (hold) {
      aim(e)
      hold.target = ray.ray.intersectPlane(dragPlane, hold.target ?? new T.Vector3()) ?? undefined
    }
    if (mode !== 'atlas' && (e.buttons === 4 || e.shiftKey)) pan(dx, dy)
    else if (!hold || !move(hold, dx, dy)) turn(dx, dy)
  }
  canvas.onblur = () => {
    window.clearTimeout(resting)
    release()
    pointers.clear()
    hold = undefined
  }
  canvas.onpointerleave = () => noticed?.(undefined)
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    window.clearTimeout(resting)
    release()
    pointers.delete(e.pointerId)
    hold = undefined
    canvas.style.cursor = 'grab'
  }
  canvas.onpointerup = (e) => {
    window.clearTimeout(resting)
    if (!dragged && hold && !sameViewClick(e)) {
      const previous = detail
      touched(hold)
      if (previous !== detail) lastViewClick = { x: e.clientX, y: e.clientY, time: e.timeStamp }
    }
    // Only resolve a drop when the island requests one. An interrupted
    // drag or a pinch only releases its grip.
    release(dragged && hold && pointers.size === 1 ? () => pick(e) : undefined)
    hold = undefined
    pointers.delete(e.pointerId)
    if (e.pointerType !== 'mouse') noticed?.(undefined)
    canvas.style.cursor = 'grab'
  }
  canvas.ondblclick = (e) => {
    if (mode === 'atlas' || flight || sameViewClick(e)) return
    const hit = pick(e)
    // Browsers can synthesize dblclick after two taps. Keep the camera
    // still when the player is operating a control repeatedly.
    if (!hit || hit.key) return
    if (framing) zoomed = true
    target.copy(hit.point)
    clampTarget()
    dolly(6.8 / range)
  }
  function key(e: KeyboardEvent) {
    if (mode === 'atlas' && (e.code === 'Equal' || e.code === 'Minus')) return
    const plain = !e.metaKey && !e.ctrlKey && !e.altKey
    if (mode === 'play' && plain && pressed(e.code)) return e.preventDefault()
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
        center()
        break
      default:
        return
    }
    e.preventDefault()
  }
  canvas.onkeydown = key
  reset()
  return {
    fit,
    reset,
    target,
    inspect,
    advance,
    pose,
    get zoomed() {
      return zoomed
    },
  }
}
