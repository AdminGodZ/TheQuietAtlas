import * as T from 'three'
import { action, PI, sin, cos, v, tau } from '../../world/craft'
import type { Models } from '../../world/models'
import { eastWing } from './design'
import { railway } from './mechanics'

function panda(
  parent: T.Group,
  parts: Models,
  rest: boolean,
  scale: number,
  key: string,
  cap = false,
) {
  const root = action(parts.piece(rest ? 'Napping' : 'Walking', parent), key, 'Red panda')
  root.scale.setScalar(scale)
  const haunch = root.getObjectByName(rest ? 'RestCoat' : 'Flank')!
  const tail = root.getObjectByName(rest ? 'TailNap' : 'Tail')!
  const skull = parts.piece('PandaMask', root)
  const tailHeight = tail.position.y
  if (key === 'cub') {
    tail.scale.set(0.866, 0.867, 0.826)
    tail.position.z = -0.221
  }
  if (rest) skull.position.set(-0.236, 0.369, 0.178)
  else skull.position.set(0, 0.524, 0.225)
  if (cap) {
    const hat = parts.piece('PorterCap', skull)
    hat.position.set(0, 0.189, 0.023)
    hat.rotation.x = -0.094
    hat.rotation.z = 0.087
  }
  const ears = ['EarL', 'EarR'].map((n) => skull.getObjectByName(n)!)
  const eyes = ['IrisL', 'IrisR'].map((n) => skull.getObjectByName(n)!)
  const legs = rest
    ? []
    : ['LFore', 'LRear', 'RFore', 'RRear'].map((id, i) => ({
        bone: root.getObjectByName('Leg' + id)!,
        paw: root.getObjectByName('Paw' + id)!,
        side: i === 1 || i === 2 ? 1 : -1,
      }))
  let response = 0,
    raise = 0
  return {
    root,
    notice(still: boolean) {
      response = still && response ? 0 : 4.1
    },
    reset() {
      response = raise = 0
    },
    step(
      t: number,
      dt: number,
      still: boolean,
      walking = 0,
      travel = 0,
      attention = 0,
      greeting = 0,
      ground?: (z: number) => number,
    ) {
      response = Math.max(0, response - dt)
      const alert = Math.min(1, response + attention + walking)
      raise += (alert - raise) * (still ? 1 : 1 - Math.exp(-dt * 5))
      const breathe = still ? 0 : sin(2.548 * t)
      const stride = (tau * travel) / 0.525
      haunch.scale.y = 1 + 0.028 * breathe + 0.037 * walking * cos(2 * stride)
      skull.position.y =
        (rest ? 0.371 + 0.092 * raise : 0.489 + 0.043 * raise) +
        breathe * 0.006 +
        0.011 * walking * cos(stride * 2)
      skull.rotation.set(
        rest ? 0.237 - 0.396 * raise : 0.188 + 0.16 * sin(t * 0.868) - 0.34 * raise,
        (rest ? 0.174 : 0.433 * sin(t * 0.68)) + 0.23 * raise * sin(t * 1.53),
        0.093 * cos(t * 1.42),
      )
      if (greeting) {
        skull.rotation.y *= 1 - greeting
        skull.rotation.x = T.MathUtils.lerp(
          skull.rotation.x,
          key === 'cub' ? -0.146 : 0.089,
          greeting,
        )
      }
      if (key === 'cub') tail.position.y = tailHeight - 0.028 + walking * 0.078 + 0.059 * greeting
      tail.rotation.y = sin(1.6 * t) * (0.038 + 0.081 * raise)
      ears.forEach((ear, i) => {
        ear.rotation.z =
          (i ? 1 : -1) * (-0.462 + 0.339 * raise - 0.28 * Math.max(0, sin(1.179 * t + i * 2)) ** 38)
      })
      for (const eye of eyes)
        eye.scale.y = Math.max(
          0.007,
          (rest ? raise : 1) * (still ? 1 : 1 - Math.max(0, cos(t * 2.66)) ** 82),
        )
      for (const { bone, paw, side } of legs) {
        // Diagonal paws plant together. During stance their displacement
        // exactly cancels travel along a straight section of the path.
        const phase = (stride / tau + (side < 0 ? 0.5 : 0)) % 1
        const swing = Math.max(0, 2 * phase - 1)
        const z =
          0.525 *
          (phase < 0.5 ? 0.25 - phase : 0.5 * swing * swing * (3 - 2 * swing) - 0.25) *
          walking
        const lift = 0.083 * walking * sin(PI * swing) ** 2
        const angle = -Math.asin(z / 0.237)
        const footZ =
          root.position.z +
          scale *
            ((bone.position.z + z) * cos(root.rotation.y) - bone.position.x * sin(root.rotation.y))
        const height = ground ? (ground(footZ) - root.position.y) / scale : 0
        bone.rotation.x = angle
        bone.position.y = 0.055 + 0.237 * cos(angle) + height + lift
        paw.rotation.x = -angle
      }
    },
  }
}

export function family(parent: T.Group, roof: T.Group, parts: Models) {
  const adult = panda(roof, parts, true, 1.517, 'panda')
  adult.root.position.set(3.05, 3.213, 0.081)
  adult.root.rotation.y = 0.274
  const guardian = panda(parent, parts, false, 1.176, 'panda', true)
  guardian.root.position.set(eastWing + 1.791, railway.landing, 2.187)
  guardian.root.rotation.y = 0.781
  const cub = panda(parent, parts, false, 0.977, 'cub')
  const from = eastWing + railway.left
  const path = new T.CubicBezierCurve3(
    v(from, 0, railway.cableDepth),
    v(from, 0, 2.956),
    v(from, 0, 2.187),
    v(from - 0.439, 0, 2.187),
  )
  const distance = path.getLength()
  const center = v(),
    heading = v()
  return {
    adult,
    guardian,
    cub,
    clear() {
      adult.reset()
      guardian.reset()
      cub.reset()
    },
    step(t: number, dt: number, still: boolean, level: number, arrival: number, attention: number) {
      const d = Math.max(0, Math.min(1, (arrival - 0.86) / 2.28))
      const u = d * d * (3 - 2 * d)
      const walk = Math.min(1, d * 8, (1 - d) * 8)
      const greeting = T.MathUtils.smoothstep(u, 0.69, 1)
      const floor = (z: number) => {
        if (!arrival) return level + 0.016
        const bridge = T.MathUtils.lerp(
          railway.landing,
          level + 0.081,
          T.MathUtils.smoothstep(z, 2.324, 2.44),
        )
        return T.MathUtils.lerp(bridge, level + 0.016, T.MathUtils.smoothstep(z, 3.082, 3.207))
      }
      path.getPointAt(u, center)
      path.getTangentAt(u, heading)
      cub.root.position.set(center.x, floor(center.z), center.z)
      const facing = -PI + Math.atan2(-heading.x, -heading.z)
      cub.root.rotation.y = T.MathUtils.lerp(-0.33, facing, T.MathUtils.smoothstep(arrival, 0, 0.82))
      guardian.root.rotation.y = T.MathUtils.lerp(0.71, PI / 2, u)
      adult.step(t, dt, still, 0, 0, Math.max(attention, arrival > 0.1 ? 0.615 : 0))
      guardian.step(t + 1.22, dt, still, 0, 0, 0.31 + u, greeting)
      cub.step(
        t * 0.973 + 0.562,
        dt,
        still,
        walk,
        (distance * u) / 0.977,
        Math.max(walk, greeting),
        greeting,
        floor,
      )
    },
  }
}
