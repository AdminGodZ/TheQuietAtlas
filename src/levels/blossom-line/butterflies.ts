import * as T from 'three'
import { action, Craft, mat, sin, tau, panel, v, type Point } from '../../world/craft'

const black = 0x31252b
function butterfly(root: T.Group, tint: number) {
  const body = new Craft(root, 'Swallowtail')
  body.ball([0, 0, 0], [0.0046, 0.0049, 0.023], black)
  body.ball([0, 0.002, 0.018], [0.005, 0.005, 0.006], black)
  const wings: T.Group[] = []
  for (const s of [-1, 1]) {
    body.rod([0, 0.004, 0.018], [s * 0.007, 0.013, 0.034], 0.00066, black, mat.paint)
    const h = new Craft(body.root, 'Folded wing')
    const edge: Point[] = [
      [0.003, 0.001, 0.014],
      [0.032, 0.004, 0.039],
      [0.061, 0.007, 0.049],
      [0.056, 0.003, 0.021],
      [0.049, 0.002, 0.004],
      [0.044, 0.002, -0.012],
      [0.051, 0.004, -0.023],
      [0.044, 0.006, -0.034],
      [0.041, 0.005, -0.031],
      [0.032, 0.002, -0.046],
      [0.029, 0.002, -0.032],
      [0.018, 0.002, -0.034],
      [0.008, 0, -0.026],
      [0.003, 0, -0.013],
    ]
    const base = v(0.004 * s, 0, 0.005)
    for (let i = 0; i < edge.length - 1; i++) {
      const a = v(...edge[i]!),
        b = v(...edge[i + 1]!)
      a.x *= s
      b.x *= s
      const positions = [...base.toArray(), ...a.toArray(), ...b.toArray()]
      h.part(panel(positions, [0, 2, 1]), [0, 0, 0], [1, 1, 1], black, mat.glow)
      const p = base.clone().lerp(a, 0.759).lerp(b, 0.052),
        q = base.clone().lerp(b, 0.811).lerp(a, 0.081)
      for (const offset of [-0.00042, 0.00042]) {
        h.part(
          panel([...base.toArray(), ...p.toArray(), ...q.toArray()], [0, 2, 1]),
          [0, offset, 0],
          [1, 1, 1],
          tint,
          mat.glow,
        )
      }
      if (i % 2) {
        const spot = a.lerp(b, 0.35).lerp(base, 0.11)
        h.ball(spot.toArray(), [0.002, 0.0013, 0.002], i < 5 ? 0xfff6c4 : 0xf2b02f, mat.glow)
      }
    }
    wings.push(h.build())
  }
  const bug = action(body.build(), 'tree', 'Butterfly')
  return { bug, wings }
}
const rooftop: Point[] = [
  [-1.861, 7.36, 0.571],
  [-1.038, 7.697, 1.193],
  [0.714, 7.33, 1.527],
  [1.592, 7.44, 0.241],
  [2.274, 6.919, 0.749],
  [1.612, 6.72, 1.607],
  [0.559, 6.614, 1.755],
  [-1.367, 7.011, 1.513],
  [-2.496, 7.289, 1.02],
  [-1.427, 7.475, 0.268],
  [-0.576, 7.188, 0.803],
  [-0.112, 7.39, 0.718],
  [0.235, 7.253, 0.849],
  [0.447, 7.298, 0.743],
  [0.241, 7.339, 0.671],
  [-0.046, 7.354, 0.889],
  [-0.85, 7.585, 1.09],
  [-1.67, 7.115, 1.263],
  [-2.027, 7.144, 0.736],
]
const bank: Point[] = [
  [-2.934, 2.16, 4.773],
  [-2.766, 2.33, 4.011],
  [-1.53, 2.262, 3.175],
  [-0.729, 1.934, 3.761],
  [0.354, 1.422, 3.982],
  [1.439, 1.613, 4.799],
  [1.783, 1.16, 5.482],
  [0.139, 1.561, 5.139],
  [-1.092, 0.851, 4.701],
  [-1.721, 1.241, 5.219],
  [-2.692, 1.65, 5.52],
]

export function butterflies(root: T.Group) {
  function flight(path: Point[], duration: number, tint: number) {
    const spline = new T.CatmullRomCurve3(
      path.map((p) => v(...p)),
      true,
    )
    const { bug, wings } = butterfly(root, tint)
    const position = v(),
      heading = v()
    let prior = 0
    return (time: number, still: boolean) => {
      const u = (time / duration) % 1
      spline.getPoint(u, position)
      spline.getTangent(u, heading)
      position.y += 0.043 * sin(time * 7.1) + 0.012 * sin(time * 14.94)
      bug.position.copy(position)
      const yaw = Math.atan2(heading.x, heading.z)
      bug.rotation.set(-0.24 - 0.22 * heading.y, yaw, -0.32 * sin(yaw - prior), 'YXZ')
      prior = yaw
      const beat = still ? 0.68 : 0.41 + 0.743 * sin(time * tau * 7.47 + 0.703 * sin(time * 2.96))
      wings[0]!.rotation.z = -beat
      wings[1]!.rotation.z = beat
      return position
    }
  }
  const top = flight(rooftop, 19.2, 0xffbc36),
    low = flight(bank, 10.06, 0xffec9c)
  return (time: number, still: boolean, cutaway: boolean) => {
    low(time, still)
    const p = top(time, still)
    // The sleeping animal notices the visitor as it approaches its muzzle.
    const d = Math.hypot(p.x - 0.296, p.y - 7.297, p.z - 0.361)
    return still || cutaway ? 0 : 1 - T.MathUtils.smoothstep(d, 0.512, 0.968)
  }
}
