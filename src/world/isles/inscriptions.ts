import * as T from 'three'
import { Craft, cos, sin, tau } from '../craft'
// Engraved monoline figures, in units of half the cap height.
const digits: number[][][] = [
  [
    [
      0, 1, 0.432, 0.842, 0.606, 0, 0.432, -0.842, 0, -1, -0.432, -0.842, -0.606, 0, -0.432, 0.842, 0,
      1,
    ],
  ],
  [
    [-0.421, 0.689, 0.093, 1, 0.091, 0.412, 0.091, -0.964],
    [-0.41, -0.981, 0.522, -0.981],
  ],
  [
    [
      -0.546, 0.482, -0.411, 0.859, 0.114, 1, 0.531, 0.671, 0.496, 0.101, -0.012, -0.427, -0.564,
      -0.994, 0.386, -0.964, 0.556, -0.781,
    ],
  ],
  [
    [
      -0.491, 0.639, -0.221, 0.952, 0.217, 0.947, 0.48, 0.657, 0.374, 0.239, -0.176, 0.031, 0.343,
      -0.061, 0.556, -0.449, 0.346, -0.891, -0.182, -0.989, -0.556, -0.741,
    ],
  ],
  [
    [0.391, -1, 0.391, 1],
    [-0.616, -0.302, 0.316, 1],
    [-0.682, -0.302, 0.599, -0.302],
  ],
  [
    [0.53, 0.979, -0.421, 0.979],
    [
      -0.421, 0.979, -0.506, 0.16, 0.03, 0.23, 0.523, -0.117, 0.554, -0.584, 0.232, -0.972, -0.282,
      -0.933, -0.537, -0.679,
    ],
  ],
  [
    [
      0.416, 0.957, -0.014, 0.851, -0.426, 0.466, -0.589, -0.28, -0.424, -0.799, 0.094, -1, 0.544,
      -0.691, 0.53, -0.117, 0.178, 0.189, -0.253, 0.174, -0.559, -0.184,
    ],
  ],
  [[-0.543, 0.716, -0.507, 0.947, 0.153, 0.981, 0.601, 0.939, 0.119, 0.041, -0.237, -0.969]],
  [
    [
      0, 0.049, 0.47, 0.392, 0.446, 0.854, -0.079, 1, -0.482, 0.71, -0.368, 0.31, 0.403, -0.218,
      0.552, -0.69, 0.137, -1, -0.404, -0.886, -0.539, -0.493, 0, 0.049,
    ],
  ],
  [
    [
      -0.453, -0.973, 0.037, -0.811, 0.427, -0.331, 0.557, 0.317, 0.424, 0.844, -0.021, 1, -0.492,
      0.757, -0.491, 0.214, -0.056, -0.057, 0.461, 0.102,
    ],
  ],
]
export function numeral(
  parent: T.Object3D,
  value: number,
  x: number,
  y: number,
  z: number,
  size: number,
  color: number,
) {
  const h = new Craft(parent, 'Numeral', [x, y, z])
  const m = new T.MeshBasicMaterial({ vertexColors: true })
  const text = String(value)
  for (let i = 0; i < text.length; i++) {
    for (const path of digits[Number(text[i])]!) {
      const pts = Array.from({ length: path.length / 2 }, (_, k): [number, number, number] => [
        (path[2 * k]! + (i - (text.length - 1) / 2) * 1.78) * size,
        path[2 * k + 1]! * size,
        0,
      ])
      const w = size * 0.113
      h.line(pts, w, color, m, pts.length * 3)
      for (const p of [pts[0]!, pts.at(-1)!]) h.ball(p, [w, w, w], color, m)
    }
  }
  return { node: h.build(), tone: (gain: number) => m.color.setScalar(gain) }
}
export function counter(
  parent: T.Object3D,
  all: number,
  x: number,
  y: number,
  z: number,
  radius: number,
  size: number,
) {
  const m = new T.MeshBasicMaterial()
  const mesh = new T.InstancedMesh(new T.SphereGeometry(size, 9, 6), m, all)
  const pose = new T.Matrix4()
  for (let i = 0; i < all; i++) {
    const a = (tau * i) / all
    mesh.setMatrixAt(i, pose.makeTranslation(x + radius * sin(a), y + radius * cos(a), z))
    mesh.setColorAt(i, new T.Color(0xffc34c))
  }
  mesh.name = 'Hour pearls'
  parent.add(mesh)
  const c = new T.Color()
  return (fill: number, preview: number) => {
    for (let i = 0; i < all; i++)
      mesh.setColorAt(
        i,
        c
          .setHex(i >= fill ? 0x411c17 : i >= fill - preview ? 0xff6f20 : 0xffec87)
          .multiplyScalar(i >= fill ? 0.79 : 1.83),
      )
    mesh.instanceColor!.needsUpdate = true
  }
}
