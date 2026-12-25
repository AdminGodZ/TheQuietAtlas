import * as T from 'three'
import { action, v } from '../../world/craft'
import { clamp } from '../../world/motion'
import { lamp, tint, touch } from '../../world/isles/shapes'
import type { Hit } from '../../world/view'
import type { Visit } from '../../world/isles/stage'
import { marks } from './rules'
import site from './layout.json' with { type: 'json' }

const { at, low, step } = site.moon
const [x, , z] = at as [number, number, number]
const lift = (tide: number) => low + step * tide
// How far the moon in the sky climbs for one step of the tide.
const climb = 0.045

// A moon to hold in your hand, and the real one that follows it.
export function moonrise(visit: Visit) {
  const { root } = visit.world,
    { piece } = visit.parts
  action(piece('MoonMast'), 'moon', 'Moon')
  const cradle = action(piece('Cradle'), 'moon', 'Moon')
  const pearl = action(piece('Moon', cradle), 'moon', 'Moon')
  const [face] = tint(pearl, 'Moonstone') as [T.MeshStandardMaterial]
  face.emissive.setHex(0xe9edff)
  face.color.setHex(0x8f97ad)
  face.emissiveMap = face.map
  touch(cradle, new T.BoxGeometry(1.7, 1.75, 0.9), 'moon', 'Moon', [0, -0.12, 0])
  // Anywhere on the mast will do, above the moon to raise it and below to lower it.
  touch(root, new T.BoxGeometry(1.74, step * marks + 1.6, 0.5), 'moon', 'Moon', [x, lift(marks / 2), z])
  const glow = lamp(root, [x, low, z + 1.4], 0xc9d8ff, 9, 9)
  const sky = root.getObjectByName('Distant sky') as T.Mesh<T.BufferGeometry, T.ShaderMaterial>
  const disk = sky.material.uniforms.direction!.value as T.Vector3
  const flat = v(disk.x, 0, disk.z).normalize()
  const far = touch(root, new T.SphereGeometry(3.4, 16, 10), 'luna', 'Moon', [0, 0, 0])
  far.frustumCulled = false
  let now = lift(0),
    speed = 0,
    grip: { from: number; scale: number } | undefined
  const wish = v()
  return {
    get y() {
      return now
    },
    get held() {
      return !!grip
    },
    // The tide a hand is asking for. It has to mean it, so that a trembling
    // finger between two marks does not send the sea back and forth.
    pull(h: Hit, tide: number) {
      if (!h.target) return tide
      grip ??= { from: now, scale: h.key === 'luna' ? step / (50 * climb) : 1 }
      wish.subVectors(h.target, h.point)
      now = clamp(grip.from + wish.y * grip.scale, lift(0) - 0.12, lift(marks) + 0.12)
      speed = 0
      const goal = (now - low) / step
      return Math.abs(goal - tide) > 0.62 ? clamp(Math.round(goal), 0, marks) : tide
    },
    release() {
      grip = undefined
    },
    reset(tide: number) {
      grip = undefined
      now = lift(tide)
      speed = 0
    },
    tick(dt: number, tide: number) {
      if (grip) return
      speed += (90 * (lift(tide) - now) - 15 * speed) * dt
      now += speed * dt
    },
    draw(t: number, ending: number) {
      const still = visit.world.still
      cradle.position.set(x, now, z + site.moon.radius + 0.19)
      cradle.rotation.z = still ? 0 : 0.02 * Math.sin(1.3 * t) - 0.05 * clamp(speed, -2, 2)
      pearl.rotation.y = 0.4 + 0.12 * t
      const shine = 0.62 + 0.03 * Math.cos(1.7 * t) + 0.5 * ending + (grip ? 0.14 : 0)
      face.emissiveIntensity = shine
      glow.position.y = now
      glow.intensity = 11 * shine
      disk.copy(flat)
      disk.y = 0.085 + (climb * (now - low)) / step
      disk.normalize()
      far.position.copy(disk).multiplyScalar(50)
    },
  }
}
