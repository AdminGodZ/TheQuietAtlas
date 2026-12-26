import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { copies } from './copies'

const { sin, cos, PI } = Math
// Middle of the round, its two radii, speed, and where on it the bird begins.
const rounds = [
  [-12.4, 7.4, 1.5, 4.6, 3.2, 0.24, 0.4],
  [-12, 8.6, 2, 5.4, 3.6, 0.24, 1.15],
  [-1, 17.2, 0.5, 9.5, 4.2, -0.16, 2.9],
  [2.5, 16.4, 0, 8.5, 4.6, -0.16, 0.25],
  [13.5, 6.4, 2, 3.4, 2.6, 0.3, 0.2],
] as const

// White seabirds that ride the wind along the cliff and hardly ever beat a wing.
export function gulls(v: Visit) {
  const { root } = v.world
  const [body, left, right] = ['Gull', 'GullWingL', 'GullWingR'].map((name) =>
    copies(v.parts, root, name, rounds.length),
  )
  const up = new T.Vector3(0, 1, 0),
    way = new T.Vector3(),
    side = new T.Vector3(),
    size = new T.Vector3(1.5, 1.5, 1.5),
    hinge = new T.Matrix4()
  return {
    draw(time: number) {
      const at = rounds.map(([x, y, z, a, b, speed, start], i) => {
        const f = speed * time + start * PI
        way
          .set(-a * sin(f), 0.35 * cos(2 * f + i), b * cos(f))
          .multiplyScalar(Math.sign(speed))
          .normalize()
        side.crossVectors(up, way).normalize()
        const m = new T.Matrix4().makeBasis(side, new T.Vector3().crossVectors(way, side), way)
        m.setPosition(x + a * cos(f), y + 0.5 * sin(2 * f + i), z + b * sin(f))
        // They lean into the turn.
        return m.multiply(new T.Matrix4().makeRotationZ(0.42 * Math.sign(speed))).scale(size)
      })
      body!.show(at)
      const wing = (s: number) =>
        at.map((m, i) => {
          const work = Math.max(0, sin(0.6 * time + 2.4 * i) - 0.55) * 1.6
          hinge.makeRotationZ(s * (0.13 + work * sin(7.5 * time + i))).setPosition(0.045 * s, 0.024, 0.03)
          return m.clone().multiply(hinge)
        })
      left!.show(wing(1))
      right!.show(wing(-1))
    },
  }
}
