import { coats } from '../../world/coats'
import { action, cos, sin } from '../../world/craft'
import { named } from '../../world/isles/shapes'
import { Pivot } from '../../world/motion'
import type { Models } from '../../world/models'
import site from './layout.json' with { type: 'json' }
export function inhabitants(parts: Models) {
  const coat = coats(parts)
  const mice = site.mice.map(({ at, yaw, size }, i) => {
    const body = action(parts.piece('Mouse'), 'mouse', 'Field mouse')
    body.position.fromArray(at)
    body.scale.setScalar(size)
    body.rotation.y = yaw
    const head = parts.piece('Face', body),
      tail = parts.piece('Brush', body),
      paws = parts.piece('Paws', body)
    tail.scale.set(0.711, 0.799, 0.691)
    tail.position.y += 0.033
    if (!i) {
      const cap = parts.piece('Bonnet', head)
      cap.position.set(0.097, 0.349, 0)
      cap.rotation.z = -0.126
    }
    coat.fur(body, 17300)
    coat.fur(head, 27800, 0.016)
    coat.fur(tail, 7200)
    const eyes = ['L', 'R'].map((s, k) =>
      coat.eye(named(head, 'Pupil' + s), k ? 1 : -1, 0.093, 0x864426, 0xc77649),
    )
    const ears = ['L', 'R'].map((s) => named(head, 'Ear' + s))
    for (const ear of ears) coat.fur(ear, 4100, 0.013)
    return {
      head,
      body,
      paws,
      ears,
      eyes,
      tail,
      bump: new Pivot(0, 6, 51, 0.167, -0.198),
      phase: 2.4 * i,
    }
  })
  const paths = [
    [-4.641, 7.514, 1.238, 1.177, 1.793],
    [1.327, 7.417, 2.257, 1.611, 1.202],
    [5.518, 4.168, 4.461, 1.133, 0.552],
    [-6.821, 2.416, 4.151, 1.353, 0.713],
    [0.443, 2.196, 4.517, 0.986, 0.516],
  ] as const
  const flight = paths.map((p, i) => {
    const insect = action(parts.piece('Moth'), 'moth', 'Luna moth')
    insect.scale.setScalar(i < 2 ? 0.811 : 0.58)
    const wings = [-1, 1].map((d) => {
      const w = parts.piece('Wing', insect)
      w.scale.x = d
      return w
    })
    return { p, insect, wings }
  })
  let alert = false
  return {
    reset() {
      mice.forEach((m) => m.bump.stop())
      alert = false
    },
    wake(still: boolean) {
      alert = !alert
      for (const m of mice) still ? m.bump.stop(alert ? -0.147 : 0) : m.bump.push(-1.917)
    },
    tick(dt: number) {
      mice.forEach((m) => m.bump.advance(dt))
    },
    draw(t: number, wind: number) {
      for (const { phase, head, tail, ears, eyes, paws, bump } of mice) {
        const a = phase + t
        const chew = Math.max(0, Math.cos(2.16 * a)) ** 2
        head.position.y = 1.144 + 0.012 * sin(2.768 * a) - 0.061 * chew
        head.rotation.set(
          bump.angle + 0.083 * chew,
          0.188 * sin(0.87 * a) + 0.067 * sin(1.451 * a),
          0.051 * cos(3.173 * a),
        )
        paws.position.y = 0.629 + 0.057 * chew
        paws.rotation.x = 0.044 * sin(a * 11.1) - 0.091 * chew
        tail.rotation.y = 0.084 * cos(a * 2.211)
        ears.forEach(
          (o, i) =>
            (o.rotation.x =
              0.072 * sin(a * 3 + i) + 0.247 * Math.max(0, cos(1.716 * a + i * 2.31)) ** 23),
        )
        for (const blink of eyes) blink(1 - Math.max(0, cos(2.1 * a - 0.85)) ** 71)
      }
      flight.forEach(({ p: [x, y, z, w, h], insect, wings }, i) => {
        const a = t * (0.612 + i * 0.093) + 2.49 * i
        insect.position.set(
          x + w * cos(a),
          y + h * 0.584 * sin(a * 2) + 0.103 * cos(5.713 * a) + wind * 0.344,
          z + 0.389 * sin(a),
        )
        insect.rotation.set(-0.364, 0.41 * sin(1.58 * a), 0.444 * sin(a))
        wings.forEach(
          (o, j) => (o.rotation.y = (j ? 1 : -1) * (0.689 + 0.772 * cos(t * 16.116 + i))),
        )
      })
    },
  }
}
