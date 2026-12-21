import { Vector3, Quaternion } from 'three'
import { glide } from '../../world/isles/travel.ts'
import { clamp } from '../../world/motion.ts'
import { points, type Pilgrimage } from './rules.ts'
import city from './layout.json' with { type: 'json' }
const vectors = points.map((p) => new Vector3(...p))
const turn = 0.223,
  stroke = 0.417,
  sole = 0.034
export const rest = (i: number) => (i ? Math.atan2(vectors[i]!.x, vectors[i]!.z) : 0.216)
export function route(from: number, to: number) {
  const a = vectors[from]!,
    b = vectors[to]!,
    delta = b.clone().sub(a)
  const run = Math.hypot(delta.x, delta.z),
    margin = city.radius + 0.046
  const height = (x: number) => a.y + delta.y * clamp((x - margin) / (run - 2 * margin), 0, 1)
  return { run, height, yaw: Math.atan2(delta.x, delta.z), start: a }
}
export const duration = (a: Pilgrimage, b: Pilgrimage) =>
  turn +
  vectors[a.terrace]!.distanceTo(vectors[b.terrace]!) / 4.817 +
  (a.bridges !== b.bridges ? stroke : 0.086)
export function stride(a: Pilgrimage, b: Pilgrimage, elapsed: number, face: number) {
  const idle = a.terrace === b.terrace
  const { run, height, yaw, start } = route(a.terrace, b.terrace)
  const u = idle
    ? 0
    : clamp(
        (elapsed - turn) / (duration(a, b) - turn - (a.bridges !== b.bridges ? stroke : 0.086)),
        0,
        1,
      )
  // Short smooth accelerations at either end of a near constant speed trot.
  const r = 0.169
  const ramp = (f: number) => (0.5 * (f - (r * Math.sin((Math.PI * f) / r)) / Math.PI)) / (1 - r)
  const fraction = u < r ? ramp(u) : u > 1 - r ? 1 - ramp(1 - u) : (u - 0.5 * r) / (1 - r)
  const dist = run * fraction
  const angle = idle
    ? face
    : face +
      Math.atan2(Math.sin(yaw - face), Math.cos(yaw - face)) * glide(clamp(elapsed / turn, 0, 1))
  const anchor = new Vector3(
    start.x + dist * Math.sin(yaw),
    height(dist),
    start.z + dist * Math.cos(yaw),
  )
  const steps = Math.max(1, Math.round(run / 1.171)),
    pace = run / steps
  const cycle = fraction * steps
  const wobble = idle ? 0 : Math.min(1, u * 9, (1 - u) * 9)
  const pitch = -Math.atan2(height(dist + 0.31) - height(dist - 0.31), 0.62)
  const pelvis = new Vector3(0, 0.649 + 0.027 * wobble * Math.cos(cycle * 4 * Math.PI), 0)
  // Diagonal feet share a stance. Stance coordinates are fixed in the
  // world while the shoulder moves forward. Evaluate the sole at both
  // ends to clear the break in slope at either abutment.
  function leg(side: number, front: number) {
    const phase = side === front ? 0 : 0.5
    const j = cycle + phase,
      k = Math.floor(j),
      progress = clamp((j - k - 0.218) / 0.564, 0, 1)
    const t = glide(progress)
    const placement = (k + t - phase) * pace
    const swing = idle ? 0 : Math.sin(t * Math.PI) * Math.min(1, cycle * 3, (steps - cycle) * 3)
    const s = placement + front * 0.283
    const tilt = Math.atan2(height(s + 0.123) - height(s - 0.123), 0.246)
    const soleY = Math.max(
      ...[-0.123, 0, 0.16].map((z) => height(s + z * Math.cos(tilt)) - z * Math.sin(tilt)),
    )
    const foot = new Vector3(side * 0.158, soleY - height(dist) + sole + 0.149 * swing, s - dist)
    const ankle = foot.clone().add(new Vector3(0, 0.08, 0))
    const hip = new Vector3(side * 0.164, -0.014, front * 0.281)
      .applyAxisAngle(new Vector3(1, 0, 0), pitch)
      .add(pelvis)
    const shank = hip.clone().sub(ankle)
    const bend = new Vector3(0, -shank.z, shank.y).normalize()
    const knee = hip
      .clone()
      .lerp(ankle, 0.5)
      .addScaledVector(bend, -front * Math.sqrt(Math.max(0.004, 0.34 ** 2 - 0.25 * shank.lengthSq())))
    return { foot, tilt, ankle, hip, knee, swing }
  }
  return { anchor, angle, pitch, pelvis, cycle, wobble, fraction, leg }
}
const y = new Vector3(0, 1, 0)
export function bone(start: Vector3, end: Vector3) {
  const axis = end.clone().sub(start)
  const length = axis.length()
  return { scale: length / 0.321, rotation: new Quaternion().setFromUnitVectors(y, axis.normalize()) }
}
