import * as T from 'three'
import { action } from '../../world/craft'
import type { Models } from '../../world/models'
import site from './layout.json' with { type: 'json' }
import { ground, spots } from './ground'
import { stones, signs } from './rules'
import { around, elders, needle } from './circle'
import { Ribbons, signLight } from './signs'

// Height of a seat above the hill, and the size of its sign, as in stones.py.
export const seatTop = 0.8
const face = 0.47,
  signAt = 0.34,
  signSize = 0.47,
  groove = 0.07
export const seatTurn = (x: number) => 0.028 * x

export function monuments(root: T.Group, parts: Models) {
  const { piece } = parts
  const put = (o: T.Object3D, x: number, z: number, turn = 0, side = 0, back = 0) => {
    o.position.set(x, ground(x, z) - 0.05, z)
    o.rotation.set(back, turn, side, 'YXZ')
    return o
  }
  put(action(piece('Needle'), 'needle', 'Tall stone'), ...needle, 0.12, 0.025)
  for (const [name, bearing, r, turn, side, back] of elders)
    put(action(piece(name), 'ring', 'Old stones'), ...around(bearing, r), turn, side, back)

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
        const [x, z] = around(bearing, 3.1)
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
      // Chalk lies deep in the groove, whose walls keep their shadow.
      (u, w, fat) =>
        new T.Vector3(u, w + signAt, face - 0.72 * Math.min(groove, fat + 0.026)).applyMatrix4(seat.matrix),
      0.88,
    )
  })
  const marks = glow.mesh(signLight(0.72, 1.02, 6))
  marks.name = 'Signs on the stones'
  marks.renderOrder = 1
  root.add(marks)
  let since = 9
  return {
    // A spark that runs once through all twelve.
    chime: () => (since = 0),
    tick(dt: number) {
      since += dt
    },
    get busy() {
      return since < 2.2
    },
    // Stones light up as the night goes by, and go out in the morning.
    draw(hour: number, day = 0) {
      passed.forEach((attribute, kind) => {
        for (let k = 0; k < 4; k++) {
          const n = k * 3 + kind
          const spark = Math.exp(-(((since * 7.5 - n) / 0.8) ** 2)) * +(since < 2.2)
          attribute.setX(k, Math.max(T.MathUtils.clamp(hour - n + 1, 0, 1), spark) * (1 - 0.95 * day))
        }
        attribute.needsUpdate = true
      })
    },
  }
}
