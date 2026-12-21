import * as T from 'three'
import { cos, sin, v } from './craft'
import { observatory } from './observatory'
import { firelight } from './materials'
import { bamboo, understory } from './understory'
import type { Builder } from '../game/types'

export const build: Builder = function* (world) {
  const { root, sound } = world
  const title = observatory(root)
  yield
  understory(root, true)
  yield
  bamboo(root, true)
  let rotation = 0,
    rotateSpeed = 0,
    boat = 0,
    wind = 0,
    offset = 0
  const torches: T.Group[] = []
  root.traverse((o) => {
    if (o.userData.action === 'torch') torches.push(o as T.Group)
  })
  return {
    open() {
      rotateSpeed = boat = wind = offset = 0
    },
    hit(key, point) {
      switch (key) {
        case 'kingfisher':
          title.bird.hop(world.still)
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
    drag({ key }, dx) {
      if (key === 'atlas') {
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
      title.flow(t)
      title.bird.step(t, dt, world.still)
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
      wind *= Math.exp(-1.02 * dt)
      boat *= Math.exp(-0.93 * dt)
    },
  }
}
