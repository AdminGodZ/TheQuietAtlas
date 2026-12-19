import { skyTime, firelight } from './materials'
import { bamboo, understory } from './understory'
import { fox } from './fox'
import { observatory } from './observatory'
import { finish } from './finish'
import { shoreline, weather } from './weather'
import * as T from 'three'
import { v, PI, sin, cos, posts } from './craft'
import { garden, maple } from './garden'
import { house } from './house'
import { harbor, mooring } from './harbor'
import { lake } from './lake'
import { controls, type Hit } from './view'
import type { Soundscape } from '../sound'

export function makeScene(canvas: HTMLCanvasElement, sound: Soundscape, toggle: (i: number) => void) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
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
  const land = new T.Group(),
    isle = new T.Group()
  scene.add(land, isle)
  const title = observatory(isle)
  let menu = true,
    rotation = 0,
    rotateSpeed = 0
  const torches = new Set<T.Group>()
  isle.traverse((o) => {
    if (o.userData.action === 'torch') torches.add(o as T.Group)
  })
  const hut = house(land),
    dock = harbor(land)
  garden(land)
  const tree = maple(land)
  const sleeper = fox(land)
  const tie = mooring(land)
  shoreline(land)
  for (const group of [land, isle]) {
    understory(group, group === isle)
    bamboo(group, group === isle)
  }
  const breeze = weather(scene)
  const windows = hut.shutters.map(() => false)
  const warm = new T.PointLight(0xff9d39, 1.5, 6)
  warm.position.set(0, 1.65, 2.6)
  scene.add(warm)

  let t = 0,
    active = false,
    still = false,
    changed = true,
    solved = false
  let frame = 0,
    dirtyShadow = true,
    prevMirror = -1,
    deadline = 0,
    prevFrame = 0
  let bell = 0,
    knock = 0,
    wind = 0,
    spin = 0,
    wheel = 0,
    boat = 0,
    angle = 0,
    targetAngle = 0,
    offset = 0
  let lampBits = ''
  function hit({ key, point }: Hit) {
    if (key.startsWith('lamp-')) {
      toggle(+key.slice(5))
      return
    }
    if (key.startsWith('shutter-')) {
      const i = +key.slice(8)
      windows[i] = !windows[i]
      dirtyShadow = true
      sound.note(windows[i] ? 164.81 : 220)
    }
    switch (key) {
      case 'kingfisher':
        title.bird.hop(still)
        sound.note(1318.51)
        sound.note(1567.98, 0.095)
        break
      case 'atlas':
        rotation += 0.37
        rotateSpeed = 2.2
        sound.note(440)
        sound.note(659.25, 0.19)
        break
      case 'torch': {
        const torch = [...torches].sort(
          (a, b) =>
            a.getWorldPosition(v()).distanceToSquared(point) -
            b.getWorldPosition(v()).distanceToSquared(point),
        )[0]!
        torch.userData.out = !torch.userData.out
        torch.children.forEach((o) => {
          if (o instanceof T.Sprite) o.visible = !torch.userData.out
          if (
            o instanceof T.Mesh &&
            o.material instanceof T.MeshStandardMaterial &&
            !o.material.vertexColors
          )
            o.material.emissiveIntensity = torch.userData.out ? 0 : 1.82
        })
        sound.note(329.63)
        break
      }
      case 'lake':
        water.ripple(point.x, point.z, t)
        sound.note(329.63)
        break
      case 'boat':
        boat = still && boat ? 0 : 1
        water.ripple(point.x, point.z, t)
        sound.note(146.83)
        break
      case 'fox':
        sleeper.wake(still)
        dirtyShadow = true
        break
      case 'door':
        knock = still && knock ? 0 : 1
        sound.note(82.41)
        sound.note(110, 0.132)
        break
      case 'bell':
        bell = still && bell ? 0 : 1
        sound.note(880)
        sound.note(1318.51, 0.27)
        break
      case 'maple':
        breeze.shake()
        wind = 1
        sound.note(493.88)
        sound.note(659.25, 0.17)
        break
      case 'vane':
        targetAngle += PI * 0.67
        wind = 0.74
        sound.note(392)
        break
      case 'wheel':
        if (still) wheel += PI / 6
        spin += 2.4
        water.ripple(4.4, -0.4, t)
        sound.note(110)
        break
    }
    request()
  }
  function drag({ key }: Hit, dx: number, dy: number) {
    if (key === 'atlas') {
      rotation += dx * 0.016
      rotateSpeed = dx * 0.1
    } else if (key === 'boat') {
      offset = T.MathUtils.clamp(offset + dx * 0.012, 0, 2.24)
      boat = 0.56
    } else if (key === 'wheel') {
      wheel += (dx + dy) * 0.014
      spin = (dx + dy) * 0.12
    } else if (key === 'vane') {
      targetAngle += dx * 0.024
      wind = 0.65
    } else return false
    request()
    return true
  }
  const view = controls(canvas, camera, scene, hit, drag, request)
  const lamps = dock.lamps
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio, 1.18), 2, Math.sqrt(2900000 / (w * h))))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    view.fit()
  }
  new ResizeObserver(resize).observe(canvas)
  function render(ms: number) {
    frame = 0
    if (!active) return
    if (!still) frame = requestAnimationFrame(render)
    // Keep a stable 60 Hz deadline. Browser timestamps on adjacent frames can
    // vary by a couple of milliseconds even when vsync itself is regular.
    if (!changed && ms < deadline - 3.8) return
    deadline = (Math.abs(ms - deadline) > 6 ? ms : deadline) + 1000 / 60
    const dt = still ? 0 : Math.min((ms - prevFrame) / 1000, 0.06)
    prevFrame = ms
    t += dt
    skyTime.value = t
    const ease = still ? 1 : 1 - Math.exp(-dt * 6.8)
    const move = (a: number, b: number) => a + (b - a) * ease
    angle = move(angle, targetAngle)
    dock.vane.rotation.y = angle
    dock.bell.rotation.z = still ? bell * 0.41 : (0.035 + bell * 0.91) * sin(t * 8.1)
    hut.knocker.rotation.x = -knock * (still ? 0.88 : Math.abs(sin(t * 14)) * 1.44)
    breeze.step(t, dt, wind, menu)
    if (menu) {
      let j = 0
      for (const torch of torches) {
        const p = torch.position
        firelight.value[j++]!.set(
          p.x - 0.58,
          p.y + 0.36,
          p.z - 0.2,
          torch.userData.out ? 0 : 0.68 + 0.085 * sin(t * 3.4 + p.z),
        )
      }
      title.flow(t)
      title.bird.step(t, dt, still)
      rotateSpeed *= Math.exp(-dt * 1.66)
      rotation += dt * (0.091 + rotateSpeed)
      title.rings.rotation.set(0.14 + sin(rotation) * 0.22, rotation, 0.34)
      title.skiff.position.set(2.82 + offset + boat * 0.24, 0.021 * sin(t * 1.94), 4.54 + 0.08 * cos(t))
      title.skiff.rotation.set(
        0.024 * cos(t),
        1.13 + 0.043 * sin(t * 0.65),
        (0.04 + boat * 0.2) * sin(2.61 * t),
      )
      title.blossom.rotation.z = 0.012 * wind * sin(t * 12)
    }
    if (!menu) sleeper.step(t, dt, still)
    tree.rotation.z = 0.013 * wind * sin(t * 12)
    spin *= Math.exp(-dt * 1.19)
    const previousWheel = wheel
    wheel += spin * dt
    if (!menu && Math.floor(previousWheel * 4) !== Math.floor(wheel * 4)) water.ripple(4.36, -0.61, t)
    dock.wheel.rotation.x = wheel
    dock.gear(wheel)
    dock.skiff.position.set(
      6.28 + offset + 0.13 * sin(t * 0.78) + boat * 0.33,
      0.019 * sin(t * 1.94),
      1.82 + 0.064 * cos(t),
    )
    dock.skiff.rotation.set(
      0.024 * cos(1.96 * t),
      0.43 + 0.044 * sin(t * 0.65),
      (0.039 + boat * 0.19) * sin(2.61 * t),
    )
    tie(dock.skiff)
    bell *= Math.exp(-1.32 * dt)
    knock *= Math.exp(-2.76 * dt)
    wind *= Math.exp(-1.02 * dt)
    boat *= Math.exp(-0.93 * dt)
    const opening = solved ? -2.28 : 0
    if (Math.abs(opening - hut.door.rotation.y) > 0.003) dirtyShadow = true
    hut.door.rotation.y = move(hut.door.rotation.y, opening)
    warm.intensity = solved ? 9 : 1.28 + 0.146 * cos(t * 3.5)
    hut.shutters.forEach((pair, i) => {
      for (const shutter of pair) {
        const goal = shutter.userData.side * (windows[i] ? 0.02 : 2.94)
        if (Math.abs(shutter.rotation.y - goal) > 0.002) dirtyShadow = true
        shutter.rotation.y = move(shutter.rotation.y, goal)
      }
      hut.windows[i]!.flare.visible = !windows[i]
      hut.windows[i]!.flare.material.opacity = 0.78 + 0.098 * sin(i + t * 1.81)
    })
    for (const [i, l] of lamps.entries()) {
      const on = lampBits[i] === '1'
      const flame = still ? 1 : 1 + 0.058 * sin(t * 7.6 + i * 9) + 0.072 * sin(t * 2.7 + i)
      if (!menu) {
        firelight.value[i]!.set(posts[i]!, 0.93, 3.29, on ? flame : 0)
        l.pane.emissiveIntensity = on ? flame * 3.55 : 0
      }
      l.aura.material.opacity = on ? flame * 1.08 : 0
      l.footlight.material.opacity = on ? 0.61 : 0
    }
    if (dirtyShadow) renderer.shadowMap.needsUpdate = true
    const mirror = changed || t - prevMirror > 0.077 || dirtyShadow
    if (mirror) prevMirror = t
    grade.begin(camera.position.distanceTo(view.target))
    water.draw(camera, view.target, t, mirror)
    grade.end()
    changed = false
    dirtyShadow = false
  }
  function request() {
    changed = true
    if (active && !frame) frame = requestAnimationFrame(render)
  }
  resize()
  return {
    title(show: boolean) {
      menu = show
      land.visible = warm.visible = !show
      isle.visible = show
      water.title(show)
      view.reset(show)
      dirtyShadow = true
      boat = offset = 0
      request()
    },
    animate(on: boolean, reduced: boolean) {
      active = on
      still = reduced
      cancelAnimationFrame(frame)
      frame = 0
      if (active) {
        deadline = prevFrame = performance.now()
        resize()
        request()
      }
    },
    update(bits: string, complete: boolean) {
      lampBits = bits
      solved = complete
      lamps.forEach((l, i) => {
        l.pane.emissive.set(bits[i] === '1' ? 0xff8717 : 0)
        l.pane.emissiveIntensity = bits[i] === '1' ? 2.3 : 0
      })
      request()
    },
    focus(i: number, show: boolean) {
      lamps[i]!.focus.visible = show
      request()
    },
    recenter() {
      view.reset()
      request()
    },
    reset() {
      sleeper.reset()
      windows.fill(false)
      view.reset()
      spin = wheel = boat = offset = angle = targetAngle = wind = bell = knock = 0
      dirtyShadow = true
      request()
    },
    keyboard(key: string) {
      hit({ key, point: v(), label: '' })
      request()
    },
  }
}
