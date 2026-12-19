import * as T from 'three'
import { skyTime, firelight } from './materials'
import { finish } from './finish'
import { mat, v } from './craft'
import { weather } from './weather'
import { lake } from './lake'
import { controls, type Hit } from './view'
import type { Soundscape } from '../sound'
import type { Builder, Island, View, WorldContext } from '../game/types'

const shared = new Set<T.Material>(Object.values(mat))

function release(root: T.Object3D) {
  root.traverse((node) => {
    if (node instanceof T.InstancedMesh) node.dispose()
    if (node instanceof T.Mesh || node instanceof T.Points || node instanceof T.Sprite) {
      if (!(node instanceof T.Sprite)) node.geometry.dispose()
      const surfaces: T.Material[] = Array.isArray(node.material) ? node.material : [node.material]
      for (const m of surfaces) if (!shared.has(m)) m.dispose()
    }
  })
  root.clear()
}

// The shell owns one WebGL context. The atlas and the playable level reuse
// the same geometry. Moving to a different island releases its predecessor.
export function makeStage(sound: Soundscape) {
  const canvas = document.createElement('canvas')
  if (
    !canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'high-performance' })
  ) {
    throw new Error('This game needs WebGL 2. Check that hardware acceleration is enabled.')
  }
  canvas.id = 'world-canvas'
  canvas.tabIndex = 0
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const camera = new T.PerspectiveCamera(32, 1, 0.08, 155)
  const scene = new T.Scene()
  scene.fog = new T.FogExp2(0x557fa0, 0.006)
  const sun = new T.DirectionalLight(0xffeaca, 7.95)
  sun.position.set(-8.8, 10, 3.1)
  sun.shadow.mapSize.setScalar(2048)
  Object.assign(sun.shadow.camera, { left: -9, right: 9, bottom: -9, top: 9, near: 0.2, far: 33 })
  sun.shadow.normalBias = 0.014
  sun.shadow.bias = -0.00014
  sun.shadow.radius = 3
  sun.castShadow = true
  const rim = new T.DirectionalLight(0xa2daff, 1.27)
  rim.position.set(5, 6, -8)
  const fill = new T.DirectionalLight(0xf9debc, 0.56)
  fill.position.set(3, 4, 8)
  scene.add(sun, rim, fill, new T.HemisphereLight(0xbbdee8, 0x756450, 0.9))
  const grade = finish(renderer, camera, sun)
  const water = lake(scene, renderer)
  const root = new T.Group()
  scene.add(root)
  const breeze = weather(scene)
  let island: Island | undefined
  let current: Builder | undefined
  let mode: View = 'title'
  let checkpoint: WorldContext['checkpoint'] | undefined
  let t = 0,
    active = false,
    still = false,
    changed = true,
    dirtyShadow = true
  let frame = 0,
    prevMirror = -1,
    deadline = 0,
    prevFrame = 0,
    wind = 0

  function request(shadows = false) {
    changed = true
    if (shadows) dirtyShadow = true
    if (active && !frame) frame = requestAnimationFrame(render)
  }
  const context: WorldContext = {
    root,
    sound,
    get still() {
      return still
    },
    invalidate: request,
    ripple(x, z) {
      water.ripple(x, z, t)
    },
    shake() {
      wind = 1
      breeze.shake()
    },
    checkpoint(state, complete) {
      if (mode === 'play') checkpoint?.(state, complete)
    },
  }
  function hit({ key, point }: Hit) {
    if (mode === 'atlas') return
    if (key === 'lake') {
      water.ripple(point.x, point.z, t)
      sound.note(329.63)
    } else island?.hit(key, point)
    request()
  }
  function drag(hit: Hit, dx: number, dy: number) {
    if (!island?.drag(hit, dx, dy)) return false
    request()
    return true
  }
  const view = controls(canvas, camera, scene, hit, drag, request)
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const maxPixels = mode === 'atlas' ? 1000000 : 2900000
    const ratio = Math.min(
      Math.max(devicePixelRatio, mode === 'atlas' ? 1.65 : 1.18),
      2,
      Math.sqrt(maxPixels / (w * h)),
    )
    if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio)
    if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio))
      renderer.setSize(w, h, false)
    view.fit()
  }
  const observer = new ResizeObserver(resize)
  function render(ms: number) {
    frame = 0
    if (!active || !island) return
    if (!still) frame = requestAnimationFrame(render)
    // Allow a little jitter in the browser's timestamps at 60 Hz.
    if (!changed && ms < deadline - 3.8) return
    deadline = (Math.abs(ms - deadline) > 6 ? ms : deadline) + 1000 / (mode === 'atlas' ? 30 : 60)
    const dt = still ? 0 : Math.min(Math.max(0, ms - prevFrame) / 1000, 0.06)
    prevFrame = ms
    t += dt
    skyTime.value = t
    breeze.step(t, dt, wind, mode === 'title')
    wind *= Math.exp(-dt * 1.02)
    island.animate(t, dt)
    if (dirtyShadow) renderer.shadowMap.needsUpdate = true
    const mirror = changed || t - prevMirror > 0.077 || dirtyShadow
    if (mirror) prevMirror = t
    grade.begin(camera.position.distanceTo(view.target), mode === 'atlas')
    water.draw(camera, view.target, t, mirror)
    grade.end()
    changed = false
    dirtyShadow = false
  }
  function animate(on: boolean, reduced: boolean) {
    active = on
    still = reduced
    cancelAnimationFrame(frame)
    frame = 0
    if (active) {
      deadline = prevFrame = performance.now()
      request()
    }
  }
  function detach() {
    observer.disconnect()
    animate(false, still)
    canvas.remove()
    checkpoint = undefined
  }
  return {
    attach(
      host: HTMLElement,
      builder: Builder,
      next: View,
      state: string,
      save: WorldContext['checkpoint'],
    ) {
      mode = next
      checkpoint = save
      if (builder !== current) {
        island = undefined
        current = undefined
        release(root)
        firelight.value.forEach((light) => light.set(0, 0, 0, 0))
        island = builder(context)
        current = builder
        t = wind = 0
      }
      island!.open(mode === 'play' ? state : '')
      water.setReflections(mode === 'play' ? island!.reflections : undefined)
      canvas.setAttribute(
        'aria-label',
        mode === 'atlas'
          ? 'Island preview. Drag or use arrow keys to rotate.'
          : 'Explore the island. Drag to orbit. Scroll to zoom. Double-click to inspect. Space resets the view.',
      )
      host.append(canvas)
      observer.observe(host)
      view.reset(mode)
      resize()
      request(true)
    },
    detach,
    animate,
    dispose() {
      detach()
      release(scene)
      water.dispose()
      grade.dispose()
      sun.shadow.dispose()
      renderer.dispose()
    },
    recenter() {
      view.reset()
    },
    reset() {
      island?.open('')
      view.reset()
      water.setReflections(island?.reflections)
      request(true)
    },
    focus(key: string, visible: boolean) {
      island?.focus?.(key, visible)
      request()
    },
    interact(key: string) {
      hit({ key, point: v(), label: '' })
    },
  }
}

export type Stage = ReturnType<typeof makeStage>
