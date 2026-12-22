import * as T from 'three'
import { cos, sin, v } from './craft'
import { observatory } from './observatory'
import { firelight, hearths } from './materials'
import { bamboo, understory } from './understory'
import { lanterns, nightfall } from './nightfall'
import { shoreline } from './weather'
import type { Builder } from '../game/types'

export const build: Builder = function* (world) {
  const { root, sound } = world
  const title = observatory(root)
  yield
  understory(root, true)
  yield
  bamboo(root, true)
  shoreline(root)
  nightfall(root)
  lanterns(root, title.skiff)
  let tilt = -0.51,
    rotation = 0,
    rotateSpeed = 0,
    boat = 0,
    wind = 0,
    offset = 0
  const torches: T.Group[] = []
  root.traverse((o) => {
    if (o.userData.action === 'torch') torches.push(o as T.Group)
  })
  return {
    ownHorizon: true,
    light: {
      extent: 12,
      key: [-11, 16, 7, 4.56, 0xc6dfff],
      edge: [9, 8, -7, 4.7, 0x78deff],
      fill: [0.81, 0xffc9a6],
      sky: [0xa5b5ff, 0x65799c, 0.83],
      fog: [0x2e4a83, 0.0048],
      sea: [0x0e4152, 0x142743, 0x427687],
      shafts: 0x749bda,
      shadows: 0xb5d3ff,
      saturation: 1.13,
    },
    optics: { bloom: 0.89, defocus: 0.54, haze: 0.46 },
    open() {
      world.lake.reset()
      hearths.value[0]!.set(-1.69, 2.12, 1.96, 0.5)
      hearths.value[1]!.set(-3.89, 2.12, -0.01, 0.54)
      hearths.value[2]!.set(-0.58, 5.24, 0.21, 0.56)
      hearths.value[3]!.set(-0.58, 0.69, 3.86, 0.46)
      rotateSpeed = boat = wind = offset = 0
    },
    dispose() {
      hearths.value.forEach((h) => h.set(0, 0, 0, 0))
      world.lake.reset()
    },
    hit(key, point) {
      switch (key) {
        case 'kingfisher':
          title.bird.hop(world.still)
          sound.note(1318.51)
          sound.note(1567.98, 0.095)
          break
        case 'telescope':
          tilt = tilt < -0.7 ? -0.38 : -1
          sound.note(880)
          sound.note(1174.66, 0.14)
          break
        case 'atlas':
          rotation += 0.37
          rotateSpeed = 2.2
          sound.note(440)
          sound.note(659.25, 0.19)
          break
        case 'torch': {
          const distance = (o: T.Group) => o.getWorldPosition(v()).distanceToSquared(point)
          const torch = torches.reduce((a, b) => (distance(a) < distance(b) ? a : b))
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
        case 'boat':
          boat = world.still && boat ? 0 : 1
          world.ripple(point.x, point.z)
          sound.note(146.83)
          break
        case 'maple':
          wind = 1
          world.shake()
          sound.note(493.88)
          sound.note(659.25, 0.17)
          break
      }
    },
    drag({ key }, dx, dy) {
      if (key === 'telescope') {
        tilt = T.MathUtils.clamp(tilt + dy * 0.009, -1.05, -0.19)
      } else if (key === 'atlas') {
        rotation += dx * 0.016
        rotateSpeed = dx * 0.1
      } else if (key === 'boat') {
        offset = T.MathUtils.clamp(offset + dx * 0.012, 0, 2.24)
        boat = 0.56
      } else return false
      return true
    },
    animate(t, dt) {
      torches.forEach((torch, i) => {
        const p = torch.position
        firelight.value[i]!.set(
          p.x - 0.58,
          p.y + 0.36,
          p.z - 0.2,
          torch.userData.out ? 0 : 0.68 + 0.085 * sin(t * 3.4 + p.z),
        )
      })
      world.lake.time = t
      title.flow(t)
      title.bird.step(t, dt, world.still)
      rotateSpeed *= Math.exp(-dt * 1.66)
      rotation += dt * (0.091 + rotateSpeed)
      title.spin(rotation)
      title.scope.rotation.x = world.still
        ? tilt
        : T.MathUtils.damp(title.scope.rotation.x, tilt, 6, dt)
      const x = 2.82 + offset + boat * 0.24,
        z = 4.65 + 0.08 * cos(t)
      title.skiff.position.set(x, world.lake.height(x, z), z)
      title.skiff.rotation.set(
        0.024 * cos(t),
        1.13 + 0.043 * sin(t * 0.65),
        (0.04 + boat * 0.2) * sin(2.61 * t),
      )
      title.blossom.rotation.z = 0.012 * wind * sin(t * 12)
      wind *= Math.exp(-1.02 * dt)
      boat *= Math.exp(-0.93 * dt)
    },
  }
}
