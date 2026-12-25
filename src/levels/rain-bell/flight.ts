import { g } from '../../world/motion.ts'
import site from './layout.json' with { type: 'json' }
export type Point = [number, number, number]
export const { leaves, vines, pearl, bounce, rotations } = site
export const step = (Math.PI * 2) / rotations
export const heading = (i: number, detent: number) => leaves[i]!.bearing + detent * step
export function normal(i: number, detent: number): Point {
  const a = heading(i, detent),
    b = leaves[i]!.slope
  return [Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b)]
}
const dot = ([x, y, z]: Point, [u, v, w]: Point) => x * u + y * v + z * w
export const add = ([x, y, z]: Point, [u, v, w]: Point, k = 1): Point => [
  x + u * k,
  y + v * k,
  z + w * k,
]
const down: Point = [0, -g, 0]
export type Arc = { start: Point; velocity: Point; at: number; span: number; surface: number }
export function position(a: Arc, t: number) {
  return add(add(a.start, a.velocity, t), down, 0.5 * t * t)
}
// A contact plane is offset from the membrane by one pearl radius.
// Solve for the descending root rather than snapping at a frame boundary.
const upward: Point = [0, 1, 0]
function landing(a: Arc, origin: Point, n = upward) {
  const d = dot(add(a.start, origin, -1), n),
    v = dot(a.velocity, n),
    k = n[1] * g
  const det = v * v + 2 * k * d
  return det < 0 ? -1 : (v + Math.sqrt(det)) / k
}
export function outgoing(a: Arc, n: Point) {
  const v = add(a.velocity, down, a.span)
  return add(v, n, -(1 + bounce) * dot(v, n))
}
export function trace(pose: number[]) {
  const arcs: Arc[] = []
  let start = site.source as Point,
    velocity: Point = [0, 0, 0],
    at = 0,
    mask = 0,
    caught = false
  const normals = pose.map((d, i) => normal(i, d))
  // The wet skin absorbs a second strike. A skipped leaf still participates
  // physically, even if a pearl arriving there cannot complete the circuit.
  for (let j = 0; j <= leaves.length; j++) {
    const a: Arc = { start, velocity, at, span: 0, surface: -1 }
    a.span = landing(a, [0, pearl, 0])
    function test(origin: Point, n: Point, r: number, i: number) {
      const t = landing(a, origin, n)
      if (t < 0.0001 || t > a.span) return
      const delta = add(position(a, t), origin, -1)
      if (dot(delta, delta) > r * r) return
      a.span = t
      a.surface = i
    }
    for (let i = 0; i < leaves.length; i++) {
      const p = leaves[i]!
      test(p.at as Point, normals[i]!, p.edge - 0.273, i)
    }
    test(site.cup as Point, upward, 0.742, leaves.length)
    arcs.push(a)
    at += a.span
    if (a.surface === leaves.length) {
      caught = mask === (1 << leaves.length) - 1
      break
    }
    if (a.surface < 0 || mask & (1 << a.surface)) break
    mask |= 1 << a.surface
    start = position(a, a.span)
    velocity = outgoing(a, normals[a.surface]!)
  }
  return { arcs, mask, caught }
}
