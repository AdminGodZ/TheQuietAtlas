import * as T from 'three'
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js'

export const simplifier = MeshoptSimplifier.ready

// The same shape with fewer triangles, for whatever stays small in the picture. It
// shares every corner with the full one and only leaves some of them out.
export function plainer(shape: T.BufferGeometry, share: number) {
  const at = shape.getAttribute('position'),
    to = shape.getAttribute('normal'),
    tone = shape.getAttribute('color') as T.BufferAttribute | undefined,
    root = shape.getAttribute('root')
  const place = new Float32Array(at.count * 3),
    look = new Float32Array(at.count * 6)
  for (let i = 0; i < at.count; i++) {
    // A vine is stored flat, with its height kept as the place along the stem.
    place.set([at.getX(i), at.getY(i) + (root ? 1.2 * root.getX(i) : 0), at.getZ(i)], 3 * i)
    look.set([to.getX(i), to.getY(i), to.getZ(i)], 6 * i)
    // A draft of the model has no baked colours.
    if (tone) look.set([tone.getX(i), tone.getY(i), tone.getZ(i)], 6 * i + 3)
  }
  const index = Uint32Array.from(shape.index!.array)
  const [fewer] = MeshoptSimplifier.simplifyWithAttributes(
    index,
    place,
    3,
    look,
    6,
    [0.3, 0.3, 0.3, 0.4, 0.4, 0.4],
    null,
    Math.floor((index.length * share) / 3) * 3,
    0.05,
  )
  const g = new T.BufferGeometry()
  for (const [name, a] of Object.entries(shape.attributes)) g.setAttribute(name, a)
  g.setIndex(new T.BufferAttribute(fewer, 1))
  return g
}
