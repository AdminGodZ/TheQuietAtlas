import { Vector3 } from 'three'
import layout from './layout.json' with { type: 'json' }
export const s = layout.stage
export type Setting = { x: number; y: number; roll: number; filter: number }
const up = new Vector3(0, 1, 0)
const tau = Math.PI * 2
// Local axes on the wall are right, up and out. The slide is normal to
// the optical axis of each lantern, so a tilted image has real keystoning.
export const signs = s.arcs.map(([u, v]) => ({ u: u!, v: v! }))
export const sources = signs.map(({ u, v }) => new Vector3(u * s.atX, v * s.atY, s.glass))
export function basis(i: number, a: Setting) {
  const o = sources[i]!
  const forward = new Vector3(a.x * s.step, a.y * s.step, 0).sub(o).normalize()
  const across = new Vector3().crossVectors(forward, up).normalize()
  across.applyAxisAngle(forward, (tau * a.roll) / s.stops)
  const vertical = new Vector3().crossVectors(across, forward)
  return { o, forward, across, vertical }
}
export type Frame = ReturnType<typeof basis>
// Pinholes map a flat painted slide to the wall and vice versa. Store the
// two homogeneous film coordinates as slopes, independent of focal length.
export function expose(f: Frame, p: Vector3) {
  const d = p.clone().sub(f.o),
    z = d.dot(f.forward)
  return [d.dot(f.across) / z, d.dot(f.vertical) / z] as const
}
export function onWall(f: Frame, x: number, y: number, out = new Vector3()) {
  out.copy(f.forward).addScaledVector(f.across, x).addScaledVector(f.vertical, y)
  const distance = -f.o.z / Math.min(-0.001, out.z)
  return out.multiplyScalar(distance).add(f.o)
}
// The workshop jig holds each wing over the central body at a different
// angle. Those same contours define the plate, its paper study and the test.
export const cutting = signs.map(({ u, v }, i) =>
  basis(i, { x: u * (v > 0 ? 3 : 2), y: 2 * v, roll: [6, 1, 5, 3][i]!, filter: i }),
)
const proof = cutting.map((frame, i) => {
  const { u, v } = signs[i]!
  return [
    [0.25, 0.33],
    [1.03, 0.67],
    [0.76, 1.367],
  ].map(([x, y]) => {
    const point = new Vector3(x! * u, y! * v, 0)
    return { point, slide: expose(frame, point) }
  })
})
export function error(i: number, a: Setting) {
  const f = basis(i, a),
    p = new Vector3()
  return Math.sqrt(
    proof[i]!.reduce(
      (z, { point, slide }) => Math.max(z, point.distanceToSquared(onWall(f, slide[0], slide[1], p))),
      0,
    ),
  )
}
export const aligned = (a: Setting, i: number) => a.filter === i && error(i, a) < 0.019
export const complete = (state: Setting[]) => state.length === signs.length && state.every(aligned)
