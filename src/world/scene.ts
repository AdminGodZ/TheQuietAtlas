import * as T from 'three'
import {
  skyTime,
  firelight,
  animatedWater,
  grading,
  autumn,
  afternoon,
  sunset,
  morning,
  twilight,
  polarLight,
  skipUnlit,
} from './materials'
import { finish } from './finish'
import { mat, v } from './craft'
import { weather } from './weather'
import { copying } from './repeated'
import { picture } from './detail'
import { groomed } from './groom'
import { pacing } from './pace'
import { lake } from './lake'
import { controls, type Hit } from './view'
import type { Soundscape } from '../sound'
import type { Builder, CameraMove, Island, View, WorldContext } from '../game/types'

const pause = (ms = 0) => new Promise<void>((resume) => setTimeout(resume, ms))

const shared = new Set<T.Material>(Object.values(mat))

// Frames per second. An island nobody has touched for a while settles down to
// the pace of the miniatures in the atlas, and any input wakes it at once.
const lively = 60,
  calm = 30
const patience = 20000
const inputs = ['pointermove', 'pointerdown', 'keydown', 'wheel'] as const

// Three specialises every lit shader for the number of visible lights.
// A cutaway can hide lamps along with an entire wall or hillside. Keep
// their slots dark so the room uses the programs compiled for the island.
function cutawayLights(root: T.Group) {
  const lamps: T.PointLight[] = []
  root.traverse((node) => {
    if (node instanceof T.PointLight && !node.castShadow) lamps.push(node)
  })
  const dark = lamps.map((lamp) => {
    const slot = new T.PointLight(0, 0)
    slot.layers.mask = lamp.layers.mask
    root.add(slot)
    return slot
  })
  return () => {
    for (let i = 0; i < lamps.length; i++) {
      let node: T.Object3D | null = lamps[i]!
      while (node && node.visible) node = node.parent
      dark[i]!.visible = !!node
    }
  }
}

function release(root: T.Object3D) {
  root.traverse((node) => {
    if (node instanceof T.InstancedMesh) node.dispose()
    if (
      node instanceof T.Mesh ||
      node instanceof T.Points ||
      node instanceof T.Line ||
      node instanceof T.Sprite
    ) {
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
    !canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      powerPreference: 'high-performance',
    })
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
  // On a software rasterizer a six-sided probe and full shadow map can
  // take several seconds. Keep the same object poses, picking and physics.
  const contextGL = renderer.getContext()
  const info = contextGL.getExtension('WEBGL_debug_renderer_info')
  const software =
    !!info &&
    /swiftshader|llvmpipe|lavapipe|softpipe|software rasterizer|microsoft basic render/i.test(
      contextGL.getParameter(info.UNMASKED_RENDERER_WEBGL),
    )
  copying.allowed = !software
  if (!software) skipUnlit()
  // Reading the logs of a program makes the browser wait for its compiler.
  renderer.debug.checkShaderErrors = import.meta.env.DEV
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const camera = new T.PerspectiveCamera(32, 1, 0.08, 155)
  picture.eye = camera
  const scene = new T.Scene()
  scene.fog = new T.FogExp2(0x557fa0, 0.006)
  const sun = new T.DirectionalLight(0xffeaca, 7.95)
  sun.position.set(-8.8, 10, 3.1)
  sun.shadow.mapSize.setScalar(software ? 768 : 2048)
  sun.shadow.camera.near = 0.2
  sun.shadow.normalBias = 0.014
  sun.shadow.bias = -0.00014
  sun.shadow.radius = 3
  sun.castShadow = true
  const rim = new T.DirectionalLight(0xa2daff, 1.27)
  rim.position.set(5, 6, -8)
  const fill = new T.DirectionalLight(0xf9debc, 0.56)
  fill.position.set(3, 4, 8)
  const sky = new T.HemisphereLight(0xbbdee8, 0x756450, 0.9)
  scene.add(sun, rim, fill, sky)
  function light(style: Island['light']) {
    animatedWater.value = style ? 1 : 0
    const lighting = typeof style === 'object' ? style : undefined
    grading.terrain.value = lighting ? 1 : 0
    grading.glassy.value = lighting?.glassy ?? 0
    const soft = style === 'afternoon',
      winter = style === 'twilight'
    morning.value = style === 'morning' ? 1 : 0
    sunset.value = style === 'sunset' ? 1 : 0
    twilight.value = winter ? 1 : 0
    autumn.value = style === 'autumn' ? 1 : 0
    polarLight.value = 0
    afternoon.value = soft ? 1 : 0
    const reach = lighting
      ? (lighting.extent ?? 16.7)
      : morning.value
        ? 14.8
        : sunset.value
          ? 14.1
          : winter
            ? 13.1
            : soft
              ? 13.7
              : 9
    sun.position.set(-8.8, 10, 3.1).multiplyScalar(soft ? 1.41 : 1)
    sun.intensity = soft ? 10.78 : 7.95
    sun.color.set(soft ? 0xffe5bc : 0xffeaca)
    rim.intensity = soft ? 1.71 : 1.27
    rim.color.set(soft ? 0xc5edff : 0xa2daff)
    fill.intensity = soft ? 0.63 : 0.56
    sky.intensity = soft ? 0.97 : 0.9
    rim.position.set(5, 6, -8)
    fill.color.set(0xf9debc)
    sky.groundColor.set(0x756450)
    sky.color.set(0xbbdee8)
    scene.fog = new T.FogExp2(winter ? 0x385471 : 0x557fa0, winter ? 0.008 : 0.006)
    if (winter) {
      sun.position.set(-14.08, 16, 4.96)
      sun.intensity = 4.89
      sun.color.set(0xaedaff)
      rim.position.set(4, 7, -7)
      rim.intensity = 2.57
      rim.color.set(0x72e4ff)
      fill.color.set(0xceebff)
      fill.intensity = 0.294
      sky.color.set(0xb4dcff)
      sky.groundColor.set(0x7289a1)
      sky.intensity = 0.744
    }
    if (autumn.value) {
      sun.color.set(0xffe6c3)
      sun.intensity = 8.261
      sun.position.set(-10.296, 11.7, 3.627)
      rim.color.set(0xb1dcfb)
      rim.intensity = 1.864
      fill.color.set(0xffdfb6)
      fill.intensity = 0.822
      sky.color.set(0xb0d5ce)
      sky.groundColor.set(0x7d614c)
      sky.intensity = 0.84
      scene.fog = new T.FogExp2(0x385651, 0.00798)
    }
    if (soft) {
      sun.position.set(-14.3, 15.8, 6.49)
      sun.color.set(0xffdda2)
      sun.intensity = 6.733
      rim.position.set(4.72, 9.137, -10.27)
      rim.color.set(0xffb389)
      rim.intensity = 2.687
      fill.intensity = 0.852
      fill.color.set(0xc6d9f7)
      sky.color.set(0xffe5ea)
      sky.groundColor.set(0x6e94a3)
      sky.intensity = 0.981
      scene.fog = new T.FogExp2(0x955761, 0.00687)
    }
    if (morning.value) {
      sun.position.set(-15.31, 18.44, 9.37)
      sun.intensity = 6.371
      sun.color.set(0xffebc4)
      rim.position.set(6, 9, -11)
      rim.intensity = 2.476
      rim.color.set(0xffedc2)
      fill.intensity = 1.16
      fill.color.set(0xbcdfe8)
      sky.color.set(0xd2eff9)
      sky.groundColor.set(0x69aeaa)
      sky.intensity = 1.314
      scene.fog = new T.FogExp2(0x86ccc7, 0.0058)
    }
    if (sunset.value) {
      sun.position.set(-14.24, 13.6, 8.39)
      sun.intensity = 5.42
      sun.color.set(0xffcb95)
      rim.position.set(9, 8, -9)
      rim.intensity = 2.679
      rim.color.set(0xffb692)
      fill.color.set(0x9fbcf3)
      fill.intensity = 1.128
      sky.color.set(0xead9ff)
      sky.groundColor.set(0x70a4be)
      sky.intensity = 1.026
      scene.fog = new T.FogExp2(0x816475, 0.006)
    }
    if (lighting) {
      const {
        key,
        edge,
        fill: ambient,
        sky: dome,
        fog,
        sea,
        shafts,
        shadows,
        saturation,
      } = lighting
      sun.position.fromArray(key)
      sun.intensity = key[3]
      sun.color.set(key[4])
      rim.position.fromArray(edge)
      rim.intensity = edge[3]
      rim.color.set(edge[4])
      fill.intensity = ambient[0]
      fill.color.set(ambient[1])
      sky.color.set(dome[0])
      sky.groundColor.set(dome[1])
      sky.intensity = dome[2]
      if (scene.fog instanceof T.FogExp2) {
        scene.fog.color.set(fog[0])
        scene.fog.density = fog[1]
      } else scene.fog = new T.FogExp2(...fog)
      grading.seaNear.value.set(sea[0])
      grading.seaFar.value.set(sea[1])
      grading.glitter.value.set(sea[2])
      grading.shafts.value.set(shafts)
      grading.shade.value.set(shadows)
      grading.vibrance.value = saturation
    }
    sun.shadow.normalBias = lighting?.bias ?? 0.014
    Object.assign(sun.shadow.camera, {
      left: -reach,
      right: reach,
      bottom: -reach,
      top: reach,
      far: lighting ? 58 : morning.value ? 54 : sunset.value ? 48 : winter ? 47 : soft ? 42 : 33,
    })
    sun.shadow.camera.updateProjectionMatrix()
  }
  const grade = finish(renderer, camera, sun, software)
  const water = lake(scene, renderer, software)
  const reflectionMap = () =>
    new T.WebGLCubeRenderTarget(128, {
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    })
  let probe: T.WebGLCubeRenderTarget | undefined
  let blank: T.WebGLCubeRenderTarget | undefined
  const blackout = () => (blank ??= reflectionMap()).texture
  function environment(at?: [number, number, number]) {
    scene.environment = null
    probe?.dispose()
    probe = undefined
    if (!at || software) return
    const target = reflectionMap()
    const lens = new T.CubeCamera(0.12, 120, target)
    lens.position.set(...at)
    // Nothing reflects anything yet. A black probe says so to the very programs
    // that every later frame uses, where none at all would need a second set.
    scene.environment = blackout()
    lens.update(renderer, scene)
    scene.environment = target.texture
    scene.environmentIntensity = 0.403
    probe = target
  }
  const root = new T.Group()
  scene.add(root)
  const breeze = weather(scene)
  let film: { elapsed: number; path: NonNullable<Island['tour']>; done: () => void } | undefined
  let island: Island | undefined
  let syncLights: (() => void) | undefined
  let directCut = false
  let current: Builder | undefined
  let warmed = false
  let wanted: Builder | undefined
  let queue: Promise<void> = Promise.resolve()
  let mode: View = 'title'
  let checkpoint: WorldContext['checkpoint'] | undefined
  let t = 0,
    active = false,
    still = false,
    changed = true,
    dirtyShadow = true
  let frame = 0,
    prevMirror = -1,
    overdue = false,
    deadline = 0,
    prevFrame = 0,
    wind = 0
  // When somebody last used the page, and when the camera last moved.
  let touched = 0,
    turned = 0,
    thrifty = false,
    resting = false
  const mirrored = v()
  function stir() {
    touched = performance.now()
    if (resting) deadline = 0
  }

  function request(shadows = false) {
    changed = true
    if (shadows) dirtyShadow = true
    if (active && !frame) frame = requestAnimationFrame(render)
  }
  const context: WorldContext = {
    root,
    lake: water.field,
    software,
    sound,
    get still() {
      return still
    },
    invalidate: request,
    setLight: light,
    ripple(x, z) {
      water.ripple(x, z, t)
    },
    get camera() {
      return camera.position
    },
    get target() {
      return view.target
    },
    inspect(spec) {
      stopTour()
      view.inspect(spec, still)
      if (mode === 'play') sound.menu('focus')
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
    if (sound.enabled) sound.point(point.lengthSq() ? point.clone().project(camera).x : 0)
    if (key === 'lake') {
      water.ripple(point.x, point.z, t)
      if (island?.waterSound) island.waterSound(point)
      else sound.cue('water')
    } else island?.hit(key, point)
    request()
  }
  function drag(hit: Hit, dx: number, dy: number) {
    if (!island?.drag(hit, dx, dy)) return false
    if (sound.enabled) {
      sound.point(hit.point.clone().project(camera).x)
      sound.drag(hit.key, Math.hypot(dx, dy))
    }
    request()
    return true
  }
  function center() {
    if (mode === 'play') sound.menu('focus')
    island?.overview?.()
    view.reset()
    request(true)
  }
  const view = controls(canvas, camera, scene, {
    touched: hit,
    move: drag,
    press: (hit) => island?.press?.(hit),
    invalidate() {
      turned = performance.now()
      request()
    },
    center,
    release: (over) => island?.release?.(over),
    constrainCamera: (eye, pivot) => island?.constrainCamera?.(eye, pivot),
    dragNormal: (key) => island?.dragNormal?.(key),
    noticed: (hit, held) => island?.notice?.(hit?.key ?? '', hit?.point ?? new T.Vector3(), held),
    rested: (hit) => island?.rest?.(hit.key, hit.point) ?? false,
    pressed: (code) => island?.key?.(code) ?? false,
  })
  let width = 0,
    height = 0
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const maxPixels = software ? 394000 : mode === 'atlas' ? 1000000 : 2900000
    const full = Math.min(
      Math.max(devicePixelRatio, mode === 'atlas' ? 1.65 : 1.18),
      software ? 0.85 : 2,
      Math.sqrt(maxPixels / (w * h)),
    )
    const ratio = Math.max(full * pace.scale, Math.min(full, 0.8))
    if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio)
    if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio))
      renderer.setSize(w, h, false)
    picture.height = canvas.height
    // An observer always reports once on attachment. Re-fitting an unchanged
    // view schedules another full draw, even with reduced motion enabled.
    if (w !== width || h !== height) {
      width = w
      height = h
      view.fit()
    }
  }
  const pace = pacing()
  const observer = new ResizeObserver(resize)
  function stopTour() {
    if (!film) return
    const { done } = film
    film = undefined
    view.reset()
    done()
  }
  function render(ms: number) {
    frame = 0
    if (!active || !island) return
    // Allow a little jitter in the browser's timestamps at 60 Hz. A faster
    // screen would ask for more frames than a full island can deliver evenly.
    const early = ms < deadline - 3.8
    if (!still || early) frame = requestAnimationFrame(render)
    if (early) return
    resting = thrifty && !film && mode !== 'atlas' && ms - touched > patience
    const interval = 1000 / (resting || (mode === 'atlas' && ms - turned > 250) ? calm : lively)
    deadline = (Math.abs(ms - deadline) > 6 ? ms : deadline) + interval
    if (!still && !software && !resting && pace.frame(ms - prevFrame, interval)) resize()
    // Software rasterizers can spend longer on two views than the whole
    // half-second fade. Finish the camera move in one frame in that case,
    // and keep the old view off until this transition has ended.
    if (!island.cutaway?.weight) directCut = false
    else if (software && ms - prevFrame >= 250) directCut = true
    const dt = still ? 0 : Math.min(Math.max(0, ms - prevFrame) / 1000, island.maxDelta ?? 0.06)
    prevFrame = ms
    t += dt
    skyTime.value = t
    if (film) {
      film.elapsed += dt
      const pose = film.path(film.elapsed)
      if (pose && !still) view.pose(pose)
      else stopTour()
    } else view.advance(directCut ? 2 : still ? 1 : dt)
    breeze.step(
      t,
      dt,
      wind,
      mode === 'title',
      !island.ownWeather,
      island.light === 'twilight',
      !!island.clearAir || island.light === 'autumn',
    )
    wind *= Math.exp(-dt * 1.02)
    island.animate(t, dt)
    if (!software && island.probe && !probe) {
      syncLights?.()
      environment(island.probe)
      dirtyShadow = true
    }
    // On the slow arc, alternate the two expensive offscreen passes.
    // The previous mirror projection stays paired with its texture. The
    // wave mesh and camera still advance every frame. Keep both passes
    // current when entering the orbit or after a long frame.
    const cruising =
      film && film.path === island.orbit && film.elapsed > dt && dt < 0.027 && !software
    // The same goes for a camera that is dragged around the island, unless it
    // moved so far that an old reflection would no longer fit the new view.
    const swift = dt > 0 && dt < 0.027 && !software
    const fresh = t - prevMirror < 1 / 30 - 0.004
    const near = 0.15 * camera.position.distanceTo(view.target)
    const wanting = changed || dirtyShadow || overdue || t - prevMirror > (software ? 0.821 : 0.077)
    const mirror = cruising
      ? !fresh
      : wanting && !(swift && fresh && camera.position.distanceTo(mirrored) < near)
    if (cruising ? !mirror : dirtyShadow) renderer.shadowMap.needsUpdate = true
    overdue = !cruising && wanting && !mirror
    if (mirror) {
      prevMirror = t
      mirrored.copy(camera.position)
    }
    const miniature = mode === 'atlas'
    grade.begin(
      camera.position.distanceTo(view.target),
      miniature,
      island.framing?.width,
      island.optics,
    )
    const layer = island.cutaway
    if (layer?.weight && !directCut) {
      layer.previous()
      syncLights?.()
      grade.reveal(scene, layer.weight)
      layer.current()
      if (dirtyShadow) renderer.shadowMap.needsUpdate = true
    }
    syncLights?.()
    water.draw(camera, view.target, t, mirror, miniature, island.submerged)
    grade.end()
    changed = false
    dirtyShadow = false
  }
  // Replace the island on the stage. The caller shows it with attach().
  async function build(builder: Builder) {
    island?.dispose?.()
    island = undefined
    syncLights = undefined
    directCut = false
    current = undefined
    warmed = false
    environment()
    release(root)
    firelight.value.forEach((light) => light.set(0, 0, 0, 0))
    const plan = builder(context)
    if ('next' in plan) {
      let slice = performance.now(),
        step = plan.next()
      while (!step.done) {
        if (performance.now() - slice > 8) {
          await pause()
          slice = performance.now()
        }
        step = plan.next()
      }
      island = step.value
    } else island = plan
    await groomed()
    light(island.light)
    syncLights = island.cutaway ? cutawayLights(root) : undefined
    syncLights?.()
    current = builder
    t = wind = 0
    prevMirror = -1
  }
  // Shaders compile on the driver's own threads and textures upload in short
  // slices. Drawing without this makes the page wait for all of it at once.
  async function warm(builder: Builder) {
    const superseded = () => wanted !== builder
    const compile = () => {
      const destination = renderer.getRenderTarget()
      grade.compile(scene)
      renderer.setRenderTarget(destination)
    }
    // The first frame replaces this stand-in by a probe of the same kind.
    if (island!.probe && !software) scene.environment = blackout()
    compile()
    scene.environment = null
    await pause()
    if (superseded()) return
    const surfaces = new Set<T.Material>()
    root.traverse((node) => {
      if (!(node instanceof T.Mesh)) return
      if (Array.isArray(node.material)) node.material.forEach((m) => surfaces.add(m))
      else surfaces.add(node.material)
    })
    const textures = new Set<T.Texture>()
    for (const surface of surfaces)
      for (const value of Object.values(surface))
        if (value instanceof T.Texture && !value.isRenderTargetTexture) textures.add(value)
    let slice = performance.now()
    for (const texture of textures) {
      if (superseded()) return
      renderer.initTexture(texture)
      if (performance.now() - slice < 6) continue
      await pause()
      slice = performance.now()
    }
    const patience = performance.now() + 15000
    while (!superseded() && performance.now() < patience && !grade.compiled()) await pause(8)
    if (!superseded()) warmed = true
  }
  function animate(on: boolean, reduced: boolean, saver = false) {
    active = on
    thrifty = saver
    resting = false
    touched = performance.now()
    if (!active) island?.release?.()
    still = reduced
    cancelAnimationFrame(frame)
    frame = 0
    if (active) {
      deadline = prevFrame = performance.now()
      request()
    }
  }
  function detach() {
    stopTour()
    observer.disconnect()
    for (const type of inputs) removeEventListener(type, stir, true)
    animate(false, still)
    sound.environment()
    canvas.remove()
    checkpoint = undefined
  }
  return {
    // Build an island and ready its shaders and textures while the page stays
    // responsive. An island always finishes building, so it can be disposed of
    // properly. Any that were passed over while waiting are never started.
    prepare(builder: Builder) {
      wanted = builder
      const turn = queue.then(async () => {
        if (wanted === builder && builder !== current) {
          await build(builder)
          await pause()
        }
        if (wanted === builder && !warmed) await warm(builder)
      })
      queue = turn.catch(() => {})
      return turn
    },
    attach(
      host: HTMLElement,
      builder: Builder,
      next: View,
      state: string,
      save: WorldContext['checkpoint'],
    ) {
      mode = next
      checkpoint = save
      if (builder !== current) throw new Error('Prepare an island before showing it.')
      if (mode === 'play') sound.environment(island!.ambience)
      else sound.environment()
      island!.open(mode === 'play' ? state : '')
      water.horizon.visible = !island!.ownHorizon
      water.setReflections(mode === 'play' ? island!.reflections : undefined)
      canvas.setAttribute(
        'aria-label',
        mode === 'atlas'
          ? 'Island preview. Drag or use arrow keys to rotate.'
          : 'Explore the island. Drag to orbit. Scroll to zoom. Double-click to inspect. Space resets the view.',
      )
      host.append(canvas)
      observer.observe(host)
      for (const type of inputs) addEventListener(type, stir, { capture: true, passive: true })
      view.reset(mode, island!.framing ?? null)
      pace.restart()
      resize()
      request(true)
    },
    detach,
    animate,
    dispose() {
      detach()
      island?.dispose?.()
      release(scene)
      water.dispose()
      environment()
      blank?.dispose()
      grade.dispose()
      sun.shadow.dispose()
      renderer.dispose()
    },
    get cinematic() {
      return !!island?.tour
    },
    get hasOrbit() {
      return !!island?.orbit
    },
    startTour(done: () => void, move: CameraMove = 'tour') {
      const path = island?.[move]
      if (mode !== 'play' || !path || still) return false
      center()
      film = { elapsed: 0, path, done }
      return true
    },
    stopTour,
    get zoomed() {
      return view.zoomed
    },
    recenter: center,
    reset(state = '') {
      island?.open(state)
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
