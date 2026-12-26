import * as T from 'three'
import { action } from '../../world/craft'
import type { Models } from '../../world/models'
import site from './layout.json' with { type: 'json' }
import { ground, spots } from './ground'
import { stones, signs } from './rules'
import { Ribbons, signLight } from './signs'

const { sin, cos, PI } = Math
// The tall stone throws the shadow that tells the hour.
export const needle = [0, -2.05] as const
// Height of a seat above the hill, and the size of its sign, as in stones.py.
export const seatTop = 0.7
const face = 0.44,
  signAt = 0.24,
  signSize = 0.43
export const seatTurn = (x: number) => 0.028 * x

export function monuments(root: T.Group, parts: Models) {
  const { piece } = parts
  const put = (o: T.Object3D, x: number, z: number, turn = 0, sink = 0) => {
    o.position.set(x, ground(x, z) - sink, z)
    o.rotation.y = turn
    return o
  }
  put(action(piece('Needle'), 'needle', 'Tall stone'), needle[0], needle[1], 0.12).scale.y = 0.93
  // The back of the ring stands against the sky.
  const ring = (bearing: number, r: number) => {
    const a = (bearing * PI) / 180
    return [needle[0] + r * sin(a), needle[1] + r * cos(a)] as const
  }
  for (const [i, bearing, r, turn] of [
    [0, -84, 3.75, 0.7],
    [1, -112, 3.9, 0.45],
    [2, -147, 3.6, 0.2],
    [3, 86, 3.8, -0.8],
    [4, 154, 3.5, -0.1],
  ] as const)
    put(action(piece('Elder' + i), 'ring', 'Old stones'), ...ring(bearing, r), turn, 0.05)
  put(action(piece('Gate'), 'ring', 'Old stones'), ...ring(117, 3.9), -0.42, 0.12)

  // Twelve white stones where the shadow of the tall one falls, beat after beat.
  const passed: T.InstancedBufferAttribute[] = []
  const pose = new T.Object3D()
  for (let kind = 0; kind < 3; kind++) {
    const model = piece('Hour' + kind)
    model.updateWorldMatrix(true, true)
    model.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const shape = o.geometry.clone() as T.BufferGeometry
      const mine = new T.InstancedBufferAttribute(new Float32Array(4), 1)
      shape.setAttribute('lit', mine)
      passed.push(mine)
      const copies = new T.InstancedMesh(shape, o.material, 4)
      for (let k = 0; k < 4; k++) {
        const hour = k * 3 + kind
        const bearing = -(((hour / 11) * 2 - 1) * site.moon.turn)
        const [x, z] = ring(bearing, 3.1)
        pose.position.set(x, ground(x, z), z)
        pose.rotation.set(0, hour * 2.4, 0)
        pose.updateMatrix()
        copies.setMatrixAt(k, pose.matrix.clone().multiply(o.matrixWorld))
      }
      copies.castShadow = copies.receiveShadow = true
      copies.name = 'Hours'
      action(copies, 'hours', 'White stones')
      root.add(copies)
    })
    model.removeFromParent()
  }

  const glow = new Ribbons()
  stones.forEach((place, sign) => {
    const [x, z] = spots[place]!
    const seat = put(
      action(piece('Seat' + sign), 'place-' + place, signs[sign]! + ' stone'),
      x,
      z,
      seatTurn(x),
    )
    seat.updateMatrix()
    glow.add(
      sign,
      signSize,
      (u, w) => new T.Vector3(u, w + signAt, face - 0.02).applyMatrix4(seat.matrix),
      0.88,
    )
  })
  const marks = glow.mesh(signLight(0.72, 1.5, 6))
  marks.name = 'Signs on the stones'
  marks.renderOrder = 1
  root.add(marks)
  return {
    // Stones light up as the night goes by.
    draw(hour: number) {
      passed.forEach((attribute, kind) => {
        for (let k = 0; k < 4; k++) attribute.setX(k, T.MathUtils.clamp(hour - (k * 3 + kind) + 1, 0, 1))
        attribute.needsUpdate = true
      })
    },
  }
}
