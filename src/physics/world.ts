import type R from '@dimforge/rapier3d'
import { Vector3, Quaternion, type Object3D } from 'three'
import { g, step } from '../world/motion.ts'

// The WASM instance is shared. Each live island owns a disposable world.
let loading: Promise<void> | undefined
export let engine: typeof R
// Vite streams the external WASM in parallel with the GLB. Node's test
// runner uses Rapier's self-contained binding at the identical version.
export const ready = () =>
  (loading ??= import('#rapier')
    .then(async ({ default: r }) => {
      if ('init' in r && typeof r.init === 'function') await r.init()
      engine = r
    })
    .catch((error) => {
      loading = undefined
      throw error
    }))
export type Position = [number, number, number]
export const vec = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
export const xAxis = vec(1, 0, 0),
  yAxis = vec(0, 1, 0),
  zAxis = vec(0, 0, 1)
export const turn = (axis: Vector3, angle: number) => new Quaternion().setFromAxisAngle(axis, angle)
export const position = (b: R.RigidBody) => vec().copy(b.translation())
export const rotation = (b: R.RigidBody) => new Quaternion().copy(b.rotation())
export const pointOn = (b: R.RigidBody, point: Vector3) =>
  point.clone().applyQuaternion(rotation(b)).add(position(b))
export function copyPose(b: R.RigidBody, mesh: Object3D) {
  mesh.position.copy(b.translation())
  mesh.quaternion.copy(b.rotation())
}
export const box = (x: number, y: number, z: number, r = 0) =>
  r
    ? engine.ColliderDesc.roundCuboid(x / 2 - r, y / 2 - r, z / 2 - r, r)
    : engine.ColliderDesc.cuboid(x / 2, y / 2, z / 2)
export const cylinder = (radius: number, length: number) =>
  engine.ColliderDesc.cylinder(length / 2, radius)

export interface Impact {
  a: string
  b: string
  speed: number
  point: Vector3
}
type Grab = {
  body: R.RigidBody
  local: Vector3
  target: Vector3
  max: number
  plane: Vector3
  speedLimit?: number
}

export class Physics {
  readonly world = new engine.World({ x: 0, y: -g, z: 0 })
  readonly fixed = this.world.createRigidBody(engine.RigidBodyDesc.fixed())
  readonly bodies = new Map<string, R.RigidBody>()
  readonly parts = new Map<number, string>()
  private grab?: Grab
  private readonly events = new engine.EventQueue(true)
  private disposed = false
  private lastHit = new Map<string, number>()
  private readonly rainRay = new engine.Ray(vec(), vec(0, -1, 0))
  onImpact?: (hit: Impact) => void
  time = 0
  constructor() {
    this.world.timestep = step
    this.world.numSolverIterations = 10
    this.world.maxCcdSubsteps = 6
    this.world.integrationParameters.numInternalPgsIterations = 2
    this.world.integrationParameters.normalizedAllowedLinearError = 0.00028
  }
  body(
    name: string,
    at: Position,
    orientation = new Quaternion(),
    linear = 0.16,
    angular = 0.31,
    sleep = true,
  ) {
    if (this.bodies.has(name)) throw new Error('Duplicate rigid body ' + name)
    const b = this.world.createRigidBody(
      engine.RigidBodyDesc.dynamic()
        .setTranslation(...at)
        .setRotation(orientation)
        .setCanSleep(sleep)
        .setCcdEnabled(true)
        .setSoftCcdPrediction(0.052)
        .setLinearDamping(linear)
        .setAngularDamping(angular),
    )
    this.bodies.set(name, b)
    b.userData = name
    return b
  }
  shape(
    name: string,
    b: R.RigidBody,
    desc: R.ColliderDesc,
    offset: Position = [0, 0, 0],
    orientation = new Quaternion(),
  ) {
    // A thin contact skin keeps the visible surfaces clear despite solver tolerances.
    desc
      .setTranslation(...offset)
      .setRotation(orientation)
      .setContactSkin(0.0025)
    if (b !== this.fixed)
      desc.setActiveEvents(engine.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(0.5)
    const collider = this.world.createCollider(desc, b)
    this.parts.set(collider.handle, name)
    return collider
  }
  solid(name: string, desc: R.ColliderDesc, at: Position, orientation?: Quaternion) {
    return this.shape(name, this.fixed, desc, at, orientation)
  }
  hinge(b: R.RigidBody, axis: Vector3, limits?: [number, number], local = vec(), base = this.fixed) {
    const anchor = pointOn(b, local).sub(position(base)).applyQuaternion(rotation(base).invert())
    const joint = this.world.createImpulseJoint(
      engine.JointData.revolute(anchor, local, axis),
      base,
      b,
      true,
    ) as R.RevoluteImpulseJoint
    if (limits) joint.setLimits(...limits)
    joint.configureMotorModel(engine.MotorModel.AccelerationBased)
    return joint
  }
  slide(b: R.RigidBody, axis: Vector3, travel: number) {
    const connection = engine.JointData.prismatic(position(b), vec(), axis)
    const joint = this.world.createImpulseJoint(
      connection,
      this.fixed,
      b,
      true,
    ) as R.PrismaticImpulseJoint
    joint.setLimits(0, travel)
    joint.configureMotorModel(engine.MotorModel.AccelerationBased)
    return joint
  }
  line(b: R.RigidBody, pin: Vector3, hook: Vector3, length: number) {
    if (pointOn(b, hook).distanceTo(pin) > length + 0.001) throw new Error('Short mooring at rest')
    return this.world.createImpulseJoint(engine.JointData.rope(length, pin, hook), this.fixed, b, true)
  }
  // Pull from the actual hit point with a bounded damped spring. Even a
  // cursor jump of several metres must go through the solver and CCD.
  take(body: R.RigidBody, point: Vector3, max = 12, plane = yAxis, speedLimit?: number) {
    const local = point.clone().sub(position(body)).applyQuaternion(rotation(body).invert())
    this.grab = { body, local, target: point.clone(), max, plane, speedLimit }
  }
  move(to: Vector3) {
    this.grab?.target.copy(to)
  }
  release() {
    this.grab = undefined
  }
  get held() {
    return this.grab?.body
  }
  // Contact height for light debris. The ray is reused across particles.
  surface(x: number, z: number) {
    const origin = this.rainRay.origin
    origin.x = x
    origin.z = z
    origin.y = 8
    const hit = this.world.castRay(this.rainRay, 9, true, engine.QueryFilterFlags.EXCLUDE_FIXED)
    return hit ? 8 - hit.timeOfImpact : 0
  }
  advance(substeps = 1) {
    if (this.grab) {
      const { body, local, target, max, plane, speedLimit } = this.grab
      const p = pointOn(body, local)
      const velocity = vec().copy(body.velocityAtPoint(p))
      const acc = target.clone().sub(p).multiplyScalar(58).addScaledVector(velocity, -12)
      acc.projectOnPlane(plane)
      if (speedLimit !== undefined) {
        // Only tangential work reaches a fixed axle. The moment arm is
        // determined by the grabbed surface point. Brake freely, taper
        // further input as the hand reaches its maximum turning speed.
        const tangent = vec()
          .crossVectors(plane, p.clone().sub(position(body)))
          .normalize()
        const speed = plane.dot(body.angvel())
        const strength = acc.dot(tangent)
        const throttle =
          strength * speed <= 0 ? 1 : Math.min(1, Math.max(0, (speedLimit - Math.abs(speed)) / 0.83))
        acc.copy(tangent).multiplyScalar(Math.max(-max, Math.min(max, strength)) * throttle)
      }
      acc.clampLength(0, max).multiplyScalar(step * body.mass())
      body.applyImpulseAtPoint(acc, p, true)
    }
    // Split exceptionally fast motion into smaller CCD intervals. The
    // external clock and accumulated forces still advance at 120 Hz.
    let speed2 = 0
    for (const b of this.bodies.values()) {
      const { x, y, z } = b.linvel()
      speed2 = Math.max(speed2, x * x + y * y + z * z)
    }
    const slices = Math.min(96, Math.max(substeps, Math.ceil((Math.sqrt(speed2) * step) / 0.036)))
    this.world.timestep = step / slices
    for (let i = 0; i < slices; i++) {
      this.world.step(this.events)
      this.contacts()
    }
    this.time += step
  }
  private contacts() {
    this.events.drainContactForceEvents((e) => {
      if (!this.onImpact) return
      const a = e.collider1(),
        b = e.collider2()
      const ca = this.world.getCollider(a),
        cb = this.world.getCollider(b)
      // Recover the normal impulse from this solver slice. Inverse mass
      // converts it to a change in relative speed, so a rolling float and
      // a heavy skiff have comparable thresholds. Ignore resting weight.
      const inv = (ca.parent()?.invMass() ?? 0) + (cb.parent()?.invMass() ?? 0)
      const speed = e.totalForceMagnitude() * this.world.timestep * inv
      if (speed < 0.126) return
      const key = a + ':' + b
      if (this.time - (this.lastHit.get(key) ?? -1) < 0.105) return
      let point: Vector3 | undefined
      this.world.contactPair(ca, cb, (m) => {
        if (point || !m.numSolverContacts()) return
        const center = m.solverContactPoint(0)
        if (center) point = vec().copy(center)
      })
      if (!point) return
      this.lastHit.set(key, this.time)
      this.onImpact({ a: this.parts.get(a)!, b: this.parts.get(b)!, speed, point })
    })
  }
  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.release()
    this.bodies.clear()
    this.parts.clear()
    this.events.free()
    this.world.free()
  }
}
