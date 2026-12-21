import type { Object3D, Vector3 } from 'three'
import type { RigidBody } from '@dimforge/rapier3d'
import type { Hit } from '../view'
import { Physics, position, vec, yAxis, zAxis, copyPose, turn } from '../../physics/world.ts'
import { Pivot, clamp } from '../motion.ts'

export function hinge(length = 0, limit = 1, low = 0, damping = 14, spring = 83) {
  const p = new Pivot(length, damping, spring, limit, low)
  return {
    p,
    get value() {
      return p.angle
    },
    tick(dt: number) {
      p.advance(dt)
    },
    reset() {
      p.stop(low)
    },
    settle() {
      p.stop(p.target)
    },
    toggle() {
      p.target = p.target > (low + limit) / 2 ? low : limit
    },
    shift(delta: number) {
      p.target = clamp(p.target + delta, low, limit)
    },
  }
}

// Scale a force-limited grab from a hit point on a mesh. Moving a mouse
// never teleports the rigid body. The same path handles touch drags.
export function grips(p: Physics) {
  type Binding = {
    body: RigidBody
    part: Object3D
    normal: Vector3
    limit: number
    speed?: number
    initial: Vector3
    angle: number
  }
  const links = new Map<string, Binding>()
  function bind(
    id: string,
    body: RigidBody,
    part: Object3D,
    normal = zAxis,
    limit = 14,
    speed?: number,
    angle = 0,
  ) {
    links.set(id, { body, part, normal, limit, speed, initial: position(body), angle })
  }
  return {
    bind,
    normal: (id: string) => links.get(id)?.normal ?? yAxis,
    release() {
      p.release()
    },
    reset() {
      p.release()
      for (const { body, normal, angle, initial } of links.values()) {
        body.setTranslation(initial, true)
        body.setRotation(turn(normal, angle), true)
        body.setLinvel(vec(), true)
        body.setAngvel(vec(), true)
        body.resetForces(false)
        body.resetTorques(false)
      }
    },
    drag(hit: Hit) {
      const link = links.get(hit.key)
      if (!link) return false
      if (!hit.target) return true
      const { body, limit, normal, speed } = link
      if (!p.held) {
        const point = hit.point.clone()
        if (normal === yAxis) point.y = Math.min(point.y, body.translation().y + 0.127)
        p.take(body, point, limit, normal, speed)
      }
      p.move(hit.target)
      return true
    },
    draw() {
      for (const { body, part } of links.values()) copyPose(body, part)
    },
  }
}
