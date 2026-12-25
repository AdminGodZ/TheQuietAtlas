import * as T from 'three'
import type { Skin } from './strands'

// The longest hair a coat can ask for, as in art/common/sculpt.py.
const longest = 0.16

// Meshopt stores quantized positions. Convert to floating point before applying
// the node's decode transform, or sub-metre coordinates round off.
export function skinOf(mesh: T.Mesh, part: T.Object3D) {
  const skin = mesh.geometry.clone()
  for (const name of ['position', 'normal']) {
    const from = skin.getAttribute(name)
    const to = new T.BufferAttribute(new Float32Array(from.count * 3), 3)
    for (let j = 0; j < from.count; j++) to.setXYZ(j, from.getX(j), from.getY(j), from.getZ(j))
    skin.setAttribute(name, to)
  }
  return skin.applyMatrix4(new T.Matrix4().copy(part.matrixWorld).invert().multiply(mesh.matrixWorld))
}

// The artist paints the length of a coat into the alpha channel of its skin, and
// the way it lies into the texture coordinates.
export function combed(skin: T.BufferGeometry): Skin {
  const paint = skin.getAttribute('color'),
    lie = skin.getAttribute('uv')
  const corners = paint.count
  const tint = new Float32Array(corners * 4),
    comb = new Float32Array(corners * 3)
  for (let i = 0; i < corners; i++) {
    tint.set([paint.getX(i), paint.getY(i), paint.getZ(i), paint.getW(i) * longest], i * 4)
    let x = lie.getX(i) * 2 - 1,
      y = 1 - lie.getY(i) * 2
    const z = 1 - Math.abs(x) - Math.abs(y)
    if (z < 0) [x, y] = [(1 - Math.abs(y)) * Math.sign(x || 1), (1 - Math.abs(x)) * Math.sign(y || 1)]
    const l = Math.hypot(x, y, z) || 1
    comb.set([x / l, y / l, z / l], i * 3)
  }
  return {
    index: skin.index!.array,
    at: skin.getAttribute('position').array,
    up: skin.getAttribute('normal').array,
    tint,
    comb,
  }
}
