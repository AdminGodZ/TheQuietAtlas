import * as T from 'three'
import { smooth } from './ease'
import { cord } from './tube'

// The loop of gut that ties the tailpiece to the end button. The model has it
// lying slack in the water. This one is pulled out of the sea and over the edge.
const { sin, cos, PI } = Math

export function tailgut(violin: T.Object3D, quay: T.Object3D, material: T.Material) {
  const line = cord(150, 10, 0.062, 9, 0xd49a5a)
  const mesh = new T.Mesh(line.geometry, material)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.visible = false
  mesh.raycast = () => {}
  violin.add(mesh)
  const knots = Array.from({ length: 23 }, () => new T.Vector3())
  const curve = new T.CatmullRomCurve3(knots, false, 'centripetal')
  const a = new T.Vector3()
  return {
    mesh,
    draw(home: number) {
      const tight = smooth(home, 0.45, 1)
      for (const [side, turn] of [
        [1, (k: number) => k],
        [-1, (k: number) => 22 - k],
      ] as const) {
        const lane = 0.12 * side,
          z = 0.21 * side
        const put = (k: number, x: number, y: number, w: number) => knots[turn(k)]!.set(x, y, w)
        // Out of the bone eye, over the edge, down to the button.
        quay.updateMatrix()
        for (const [k, x, y] of [
          [0, 2.45, 0.27],
          [1, 2.79, 0.2],
        ] as const) {
          a.set(x, y, z).applyMatrix4(quay.matrix)
          put(k, a.x, a.y, a.z)
        }
        const eye = knots[turn(1)]!
        const slackAt = [
          [eye.x * 0.62 + 0.8 * 0.38, 0.05 + 0.5 * eye.y * (1 - tight) * home, eye.z * 0.62 + 12.1 * 0.38],
          [2.1 + lane * 0.3, 0.02, 11.98 - lane * 1.2],
          [1.1 + lane * 0.3, 0.04, 12.22 - lane * 1.4],
        ] as const
        const x = -side * 0.19
        const pulled = [
          [x, eye.y * 0.45 + 1.5 * 0.55, eye.z * 0.45 + 11.5 * 0.55],
          [x, 1.47, 11.56],
          [-side * 0.3, 1.05, 11.79],
        ] as const
        for (let k = 0; k < 3; k++) {
          const s = slackAt[k]!,
            p = pulled[k]!
          put(k + 2, s[0] + (p[0] - s[0]) * tight, s[1] + (p[1] - s[1]) * tight, s[2] + (p[2] - s[2]) * tight)
        }
      }
      // Half a turn round the button. The loop rolls over as it is pulled up.
      for (let k = 0; k < 13; k++) {
        const t = -0.35 + (3.85 * k) / 12
        knots[5 + k]!.set(
          0.36 * cos(t + PI * tight),
          0.5 + 0.36 * sin(t + PI * tight),
          11.72 + 0.1 * (0.5 - (t + 0.35) / 3.85),
        )
      }
      for (let k = 0; k <= 150; k++) curve.getPoint(k / 150, line.path[k]!)
      line.lay()
    },
  }
}
