import * as T from 'three'
import type { Visit } from '../../world/isles/stage'

const { sin, cos } = Math

// An old turtle that circles over the sand in front of the island.
export function turtle(v: Visit) {
  const body = v.parts.piece('Turtle')
  const fins = (
    [
      ['FL', -0.29, 0.02, 0.33],
      ['FR', 0.29, 0.02, 0.33],
      ['BL', -0.24, 0, -0.36],
      ['BR', 0.24, 0, -0.36],
    ] as const
  ).map(([name, x, y, z]) => {
    const fin = v.parts.piece('TurtleFin' + name, body)
    fin.position.set(x, y, z)
    fin.rotation.order = 'YZX'
    return fin
  })
  body.scale.setScalar(1.15)
  body.rotation.order = 'YXZ'
  const way = new T.Vector3()
  const course = (a: number, out: T.Vector3) =>
    out.set(1.2 + 6.4 * cos(a) + 0.8 * cos(2 * a), -0.55 - 0.1 * sin(3 * a), 11.2 + 1.15 * sin(a))
  return {
    body,
    draw(time: number) {
      const a = 1.9 - 0.052 * time
      course(a - 0.02, way)
      course(a, body.position)
      way.sub(body.position)
      const stroke = time * 1.15
      body.rotation.set(0.05 * sin(stroke), Math.atan2(way.x, way.z), 0.14)
      fins.forEach((fin, i) => {
        const side = i % 2 ? 1 : -1
        if (i < 2)
          fin.rotation.set(0.35 * cos(stroke) * side, 0.16 * sin(stroke) * side, 0.5 * sin(stroke) * side)
        else fin.rotation.set(0, (0.28 + 0.12 * sin(stroke + 1 + i)) * side, 0.1 * sin(stroke + i) * side)
      })
    },
  }
}
