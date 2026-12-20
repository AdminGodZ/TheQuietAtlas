import * as T from 'three'
import { Craft, action, mat, PI, sin, cos, tau, sequence, type Point } from '../../world/craft'
import {
  brass,
  bronze,
  ivory,
  iron,
  shell,
  ink,
  cap,
  rock,
  debris,
  white,
  snow,
  rime,
  icicle,
  side,
  wood,
} from './atelier'
import { height } from './terrain'

function cable(h: Craft, centers: Point[], radius: number, color: number) {
  const path = new T.CatmullRomCurve3(centers.map(([x, y, z]) => new T.Vector3(x, y, z)))
  h.part(new T.TubeGeometry(path, 32, radius, 9), [0, 0, 0], [1, 1, 1], color, mat.gold)
  for (let i = 0; i < 28; i++) {
    const start = path.getPointAt(i / 28)
    const end = path.getPointAt(i / 28 + 0.012)
    h.rod(
      start.toArray(),
      end.toArray(),
      radius * 1.106,
      i % 6 === 0 ? bronze : iron,
      mat.gold,
      radius * 1.116,
      9,
    )
  }
}
export function wreck(root: T.Group) {
  const r = sequence(2487)
  const chassis = new Craft(root, 'Broken actuators')
  // Telescoping rods and severed hydraulic lines emerge at the wrist.
  for (const s of [-1, 1]) {
    const x = 6.216 + 1.42 * s
    const piston = new Craft(chassis.root, 'Pushrod', [x, 1.661, 0.387])
    piston.root.rotation.y = 0.196
    piston.root.rotation.x = -0.317
    piston.rod([0, 0, -1.098], [0, 0, 0.593], 0.124, 0x757878)
    piston.rod([0, 0, -0.198], [0, 0, 0.437], 0.208, 0x355554, shell)
    for (let i = 0; i < 5; i++)
      piston.ring([0, 0, -0.182 + 0.153 * i], 0.226, 0.022, i % 2 ? bronze : iron)
    piston.rod([0, 0, -1.283], [0, 0, -0.89], 0.224, iron)
    piston.ring([0, 0, -0.929], 0.227, 0.037, brass)
    cap(piston, [0, 0.209, 0.122], [0.27, 0.092, 0.433])
    piston.build()
  }
  const joint = new Craft(chassis.root, 'Wrist bearing', [7.778, 1.66, 0.132])
  joint.root.rotation.z = -0.101
  joint.rod([-0.344, 0, 0], [0.773, 0, 0], 0.641, 0x284746, shell, 0.734, 28)
  for (let i = 0; i < 6; i++)
    joint.ring([0.022 + 0.131 * i, 0, 0], 0.69, 0.049, i % 2 ? bronze : iron, mat.gold, side)
  joint.rod([0.743, 0, 0], [0.932, 0, 0], 0.554, 0x6a4325, mat.gold, 0.514, 32)
  joint.rod([0.933, 0, 0], [0.984, 0, 0], 0.427, ink)
  joint.ring([0.987, 0, 0], 0.312, 0.029, brass, mat.gold, side)
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9
    joint.rod(
      [0.976, 0.39 * cos(a), 0.39 * sin(a)],
      [1.03, 0.39 * cos(a), 0.39 * sin(a)],
      0.041,
      bronze,
      mat.gold,
      0.037,
      6,
    )
  }
  for (let j = 0; j < 7; j++) cap(joint, [j * 0.151 - 0.197, 0.629, 0.051], [0.213, 0.167, 0.471])
  joint.build()
  cable(
    chassis,
    [
      [6.384, 2.628, 0.826],
      [6.786, 2.562, 0.419],
      [7.141, 2.483, 0.291],
      [7.412, 2.192, 0.116],
      [7.472, 1.874, -0.142],
    ],
    0.062,
    iron,
  )
  cable(
    chassis,
    [
      [5.278, 1.795, 0.981],
      [4.936, 1.975, 0.629],
      [4.662, 1.631, 0.191],
      [4.603, 0.939, -0.17],
      [4.752, 0.677, -0.517],
    ],
    0.078,
    0x704021,
  )
  const servo = new Craft(chassis.root, 'Broken shoulder', [1.785, 1.476, -5.621])
  servo.root.rotation.set(0.247, 0.813, -0.3)
  servo.rod([-0.842, 0, 0], [0.686, 0, 0], 0.982, 0x345355, shell, 1.118, 30)
  for (const x of [-0.653, -0.483, 0.354, 0.517])
    servo.ring([x, 0, 0], 1.047, 0.068, iron, mat.gold, side)
  servo.rod([0.68, 0, 0], [0.839, 0, 0], 1.032, bronze, mat.gold, 0.958, 32)
  servo.rod([0.842, 0, 0], [0.873, 0, 0], 0.88, 0x222526)
  for (let i = 0; i < 18; i++) {
    const theta = (tau * i) / 18
    const y = 0.766 * sin(theta),
      z = 0.766 * cos(theta)
    servo.rod([0.864, y, z], [0.946, y, z], 0.061, i % 2 ? bronze : brass, mat.gold, 0.056, 6)
  }
  servo.rod([0.869, 0, 0], [1.214, 0, 0], 0.394, iron, mat.gold, 0.351, 12)
  servo.ring([1.149, 0, 0], 0.355, 0.031, brass, mat.gold, side)
  for (let j = 0; j < 12; j++)
    cap(servo, [(r() - 0.5) * 1.242, 0.865, r() - 0.5], [0.448, 0.263, 0.572])
  servo.build()
  // Broken hoops and a lace of frozen cable along the western bank.
  const part = new Craft(chassis.root, 'Half-buried ring', [0.388, height(0.388, 1.57) - 0.16, 1.57])
  part.root.rotation.set(0.201, 0.283, 0.073)
  part.ring([0, 0, 0], 0.685, 0.104, 0x315452, shell, [0, 0, 0.053], PI * 0.828)
  part.ring([0, 0, 0.031], 0.439, 0.027, bronze, mat.gold, [0, 0, 0.011], PI * 0.715)
  for (let j = 0; j < 8; j++) {
    const a = 0.122 + 0.271 * j
    part.rod([0.41 * cos(a), 0.41 * sin(a), 0], [0.609 * cos(a), 0.609 * sin(a), 0], 0.033, bronze)
    cap(part, [0.762 * cos(a), 0.751 * sin(a), 0], [0.077, 0.105, 0.118])
  }
  part.build()
  cable(
    chassis,
    [
      [0.636, 1.677, 1.69],
      [0.804, 1.541, 2.004],
      [0.889, 1.718, 2.152],
      [1.025, 1.319, 2.48],
      [1.057, 0.791, 3.049],
    ],
    0.052,
    0x1d2627,
  )
  action(chassis.build(), 'gear', 'Hydraulic lines')
  const shore = new Craft(root, 'Frozen fringe')
  for (let j = 0; j < 89; j++) {
    const x = -6.885 + 13.798 * r()
    const z = 7.608 + 0.047 * r()
    const y = height(x, 7.559)
    if (y < 0.16) continue
    const l = 0.117 + 0.598 * r() ** 2
    icicle(shore, [x, y - 0.039, z + 0.078], l, 0.031 + 0.051 * r())
    if (j % 2 === 0) {
      for (let k = -2; k <= 2; k++) {
        const dx = k * 0.058
        icicle(shore, [x + dx, y - 0.051, z + 0.042], l * (0.26 + r() * 0.53), 0.021 + 0.034 * r())
      }
    }
    cap(shore, [x, y - 0.017, z], [0.182, 0.072, 0.151], white)
  }
  for (let j = 0; j < 220; j++) {
    const x = -6.984 + 13.969 * r()
    const z = 7.546 + 0.187 * r()
    const y = height(x, 7.523)
    if (y < 0.212) continue
    const s = 0.06 + 0.189 * r()
    shore.part(
      debris[j % 3]!,
      [x, y * (0.163 + 0.569 * r()), z],
      [s * 0.85, s * 1.438, s * 0.681],
      j % 4 ? 0x435165 : 0x64787c,
      j % 4 ? rock : rime,
    )
  }
  // Small points of measured snow collect on the frayed ends of the frame.
  for (let i = 0; i < 10; i++) {
    const x = -7.228 + i * 0.181
    const z = -5.842 + sin(i) * 0.25
    const y = height(x, z)
    shore.rod([x, y - 0.11, z], [x + 0.045, y + 0.361, z], 0.042, ivory, wood, 0.031, 6)
    shore.part(debris[1]!, [x + 0.045, y + 0.358, z], [0.102, 0.046, 0.081], white, snow)
  }
  shore.build().traverse((o) => (o.raycast = () => {}))
}
