import * as T from 'three'
import { action, Craft, mat, sequence, cos, sin, tau, brass, PI, type Point } from '../../world/craft'

// The miniature landscape is assembled in depth. A brass disc bearing the
// sun and moon passes behind the mountains and in front of the stars.
export function almanac(parent: T.Group) {
  const base = new Craft(parent, 'Lacquered almanac', [0, 1.711, -1.515])
  const rand = sequence(149)
  base.rod([0, 0, 0.001], [0, 0, 0.013], 0.681, 0x123354, mat.paint, 0.681, 86)
  base.ring([0, 0, 0.021], 0.664, 0.008, brass, mat.gold)
  base.ring([0, 0, 0.021], 0.622, 0.003, 0xdabe7b)
  for (let i = 0; i < 89; i++) {
    const a = tau * rand(),
      r = 0.583 * Math.sqrt(rand())
    const s = 0.002 + 0.0083 * rand()
    base.ball([r * cos(a), r * sin(a), 0.014], [s, s, 0.003], i % 3 ? 0xd8b573 : 0xffebba, mat.glow)
  }
  for (let j = 0; j < 3; j++) {
    const z = 0.069 + j * 0.023
    const color = [0x466580, 0x213c56, 0x142f37][j]!
    const path = new T.Shape()
    const crest: Point[] = []
    // Clip the rising and falling ridges to a circular brass bezel.
    const radius = 0.639
    const start = PI + 0.14 + j * 0.189
    const end = 3 * PI - start
    path.absarc(0, 0, radius, start, end, false)
    const endX = radius * cos(end)
    for (let i = 0; i <= 60; i++) {
      const u = i / 60,
        x = (1 - 2 * u) * endX
      const y =
        -0.19 * j + 0.013 + 0.095 * cos(7 * x + 2.015 * j) + 0.083 * sin(14 * x + 2 * j) + 0.049 * rand()
      const edge = -Math.sqrt(Math.max(0, radius ** 2 - x * x))
      const rise = Math.min(1, 12 * u, 12 * (1 - u))
      const h = edge + (Math.max(y, edge) - edge) * rise
      path.lineTo(x, h)
      crest.push([x, h, z + 0.018])
    }
    path.closePath()
    const geom = new T.ExtrudeGeometry(path, { depth: 0.013, bevelEnabled: false, curveSegments: 48 })
    base.part(geom, [0, 0, z], [1, 1, 1], color, mat.paint)
    base.line(crest, 0.005, 0xeab463, mat.gold, 86)
  }
  for (let i = 0; i < 26; i++) {
    const y = -0.428 - rand() * 0.169
    const x = (rand() - 0.5) * Math.sqrt(0.602 ** 2 - y ** 2) * 1.742
    const w = 0.007 + 0.039 * rand()
    base.rod([x - w, y, 0.137], [x + w, y, 0.137], 0.0033, 0x93cec5, mat.glow)
  }
  base.ring([0, 0, 0.117], 0.641, 0.014, 0xe6af58)
  base.ring([0, 0, 0.125], 0.591, 0.004, 0x84582e, mat.gold, [0, 0, 3.635], PI - 0.982)
  const frame = action(base.build(), 'wheel', 'Tide dial')
  const sky = new Craft(frame, 'Sun and moon', [0, 0, 0.031])
  sky.ring([0, 0, 0.005], 0.435, 0.004, brass)
  for (const sign of [-1, 1]) {
    const x = sign * 0.435
    sky.rod([x, 0, -0.006], [x, 0, 0.011], 0.105, 0xffc161, mat.gold, 0.103, 40)
    sky.rod([x, 0, 0.011], [x, 0, 0.015], 0.088, sign > 0 ? 0xffdb82 : 0xd0e7db, mat.glow, 0.087, 36)
    if (sign === 1) {
      for (let i = 0; i < 16; i++) {
        const a = (i * tau) / 16,
          b = i % 2 ? 0.143 : 0.166
        sky.rod(
          [x + 0.104 * cos(a), 0.104 * sin(a), 0.002],
          [x + b * cos(a), b * sin(a), 0.002],
          0.008,
          0xe3ac4a,
          mat.gold,
          0.001,
          6,
        )
      }
    } else {
      sky.rod(
        [x + 0.026, -0.014, 0.016],
        [x + 0.026, -0.014, 0.02],
        0.075,
        0x102f44,
        mat.paint,
        0.075,
        32,
      )
    }
  }
  const wheel = sky.build()
  return {
    frame,
    update(shaft: number) {
      wheel.rotation.z = 0.97 - shaft / 2
    },
  }
}
