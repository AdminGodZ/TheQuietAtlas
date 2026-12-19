import type R from '@dimforge/rapier3d'
import type { Vector3, Quaternion } from 'three'
import { step } from '../world/motion.ts'
import { Physics, pointOn, vec, position, rotation } from './world.ts'

type Guide = (point: Vector3, toWorld: Quaternion, toLocal: Quaternion, center: Vector3) => void
// A unilateral constraint only pulls. A short compliant zone absorbs
// the snatch before the inextensible Rapier limit engages.
export class Tether {
  readonly points = Array.from({ length: 33 }, () => vec())
  readonly body: R.RigidBody
  readonly pin: Vector3
  readonly hook: Vector3
  readonly length: number
  // Optional local guides deflect a sagging line around hard edges. Length
  // is solved after projection, not by clamping a finished rope mesh.
  private guide?: Guide
  constructor(
    solver: Physics,
    body: R.RigidBody,
    pin: Vector3,
    hook: Vector3,
    length: number,
    guide?: Guide,
  ) {
    this.guide = guide
    this.body = body
    this.pin = pin
    this.hook = hook
    this.length = length
    solver.line(body, pin, hook, length)
    this.trace()
  }
  pull() {
    const tip = pointOn(this.body, this.hook)
    const dir = this.pin.clone().sub(tip),
      d = dir.length()
    if (d < this.length - 0.104) return
    dir.divideScalar(d)
    const outward = -dir.dot(this.body.velocityAtPoint(tip))
    const stretch = d - (this.length - 0.104)
    const force = this.body.mass() * Math.max(0, 143 * stretch + 12 * outward)
    this.body.applyImpulseAtPoint(dir.multiplyScalar(force * step), tip, true)
  }
  trace() {
    const tip = pointOn(this.body, this.hook),
      v = tip.clone().sub(this.pin)
    const n = this.points.length - 1
    const center = position(this.body),
      toWorld = rotation(this.body),
      toLocal = toWorld.clone().invert()
    // Solve for gravity sag using the actual drawn segments, so the
    // length stays constant even when the attachment heights disagree.
    const cost = (drop: number) => {
      let len = 0
      this.points[0]!.copy(this.pin)
      for (let i = 1; i <= n; i++) {
        const t = i / n
        const p = this.points[i]!.copy(this.pin).addScaledVector(v, t)
        p.y -= 4 * t * (1 - t) * drop
        if (i < n) this.guide?.(p, toWorld, toLocal, center)
        len += p.distanceTo(this.points[i - 1]!)
      }
      return len
    }
    let lo = 0,
      hi = this.length * 0.5
    for (let i = 0; i < 23; i++) {
      const x = (lo + hi) * 0.5
      if (cost(x) < this.length) lo = x
      else hi = x
    }
    cost(lo)
    return this.points
  }
}
