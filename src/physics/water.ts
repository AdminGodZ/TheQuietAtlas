import type R from '@dimforge/rapier3d'
import { Vector3 } from 'three'
import { clamp, g, step } from '../world/motion.ts'
import { type WaveField } from './waves.ts'
import { position, rotation, vec } from './world.ts'

export type Column = { bottom: Vector3; area: number; depth: number }
export const density = 1000
// Quadrature over upright strips of the immersed hull. The same sections
// define both the Blender mesh and the displaced volume at every waterline.
export function hydrostatics(stations: number[][], widthSamples = 8) {
  const probes: Column[] = []
  for (let j = 1; j < stations.length; j++) {
    const prev = stations[j - 1]!,
      now = stations[j]!
    const [z, beam, keel, rim] = now.map((n, i) => 0.5 * (n + prev[i]!)) as [
      number,
      number,
      number,
      number,
    ]
    const area = ((now[0]! - prev[0]!) * 2 * beam) / widthSamples
    for (let k = 0; k < widthSamples; k++) {
      const u = (2 * k + 1) / widthSamples - 1
      const y = keel + (rim - keel) * Math.abs(u) ** 2.18
      probes.push({ bottom: vec(u * beam, y, z), area, depth: rim - y })
    }
  }
  const mass = probes.reduce((m, p) => m + density * p.area * clamp(-p.bottom.y, 0, p.depth), 0)
  return { mass, probes }
}

export function floatHull(hull: R.RigidBody, probes: Column[], lake: WaveField) {
  const rot = rotation(hull),
    center = position(hull)
  const com = vec().copy(hull.worldCom()),
    v0 = vec().copy(hull.linvel()),
    w = vec().copy(hull.angvel())
  const p = vec(),
    arm = vec(),
    vel = vec(),
    force = vec(),
    torque = vec(),
    flow = vec()
  const up = vec(0, 1, 0).applyQuaternion(rot)
  for (const column of probes) {
    p.copy(column.bottom).applyQuaternion(rot).add(center)
    const h = clamp((lake.height(p.x, p.z) - p.y) / Math.max(0.14, up.y), 0, column.depth)
    if (h <= 0) continue
    const volume = h * column.area
    p.addScaledVector(up, 0.5 * h)
    arm.subVectors(p, com)
    vel.crossVectors(w, arm).add(v0)
    const vy = lake.verticalSpeed(p.x, p.z) - vel.y
    // Hydrostatic pressure and dissipative drag at each sample, in N.
    const lift = Math.max(0, g * h + clamp(vy, -2, 2) * Math.min(1, h * 44) * 1.041)
    flow.set(-vel.x * volume * 1.94, lift * column.area, -vel.z * volume * 1.94).multiplyScalar(density)
    force.add(flow)
    torque.add(arm.cross(flow))
  }
  hull.applyImpulse(force.multiplyScalar(step), true)
  hull.applyTorqueImpulse(torque.multiplyScalar(step), true)
}

// The submerged cap of a sphere has volume πh²(r−h/3).
export function floatBall(b: R.RigidBody, r: number, lake: WaveField) {
  const { x, y, z } = b.translation(),
    v = b.linvel()
  const h = clamp(lake.height(x, z) + r - y, 0, r * 2)
  if (h === 0) return
  const displacement = density * Math.PI * h * h * (r - h / 3)
  const damping = Math.min(1, h / r) * b.mass() * 5
  const lift = g * displacement + damping * (lake.verticalSpeed(x, z) - v.y)
  b.applyImpulse(vec(-v.x * damping * 0.47, lift, -v.z * damping * 0.47).multiplyScalar(step), true)
}

type Paddle = { count: number; center: number; span: number; length: number; thickness: number }
// Immersion of a radial paddle on a horizontal axle. Resolve the relative
// flow normal to the blade, apply quadratic drag at the wet area's centre,
// and include the moment of the displaced water. Three strips sample the
// varying waterline across the width. Torque is in N m, positive about X.
export function paddleTorque(
  lake: Pick<WaveField, 'height' | 'verticalSpeed'>,
  anchor: [number, number, number],
  blade: Paddle,
  phase: number,
  omega: number,
  current: number,
) {
  const [x, y, z] = anchor,
    tip = blade.center + blade.length * 0.5
  let torque = 0
  for (let i = 0; i < blade.count; i++) {
    const a = phase + (2 * Math.PI * (i + 0.5)) / blade.count
    const c = Math.cos(a),
      s = Math.sin(a),
      py = y + tip * c
    if (c >= 0 || py > 0.18) continue
    for (let strip = -1; strip <= 1; strip++) {
      const px = x + (strip * blade.span) / 3,
        pz = z + s * tip
      const wet = clamp((lake.height(px, pz) - py) / -c, 0, blade.length)
      if (wet === 0) continue
      const area = (wet * blade.span) / 3,
        r = tip - wet * 0.5
      const slip = current * c - lake.verticalSpeed(px, pz) * s - r * omega
      const drag = 0.5 * 1.19 * density * area * slip * Math.abs(slip)
      const lift = density * g * area * blade.thickness
      torque += r * (drag - s * lift)
    }
  }
  return torque
}
