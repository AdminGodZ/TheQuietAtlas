import * as T from 'three'
import { Craft, action, radiance, mat, PI, tau, sin, cos, type Point } from '../../world/craft'
import { brass, bronze, iron, glow, up, light } from './atelier'

export function lantern(parent: T.Group, at: Point, scale: number, key: string, intensity = 2.16) {
  const lamp = new Craft(parent, 'Storm lamp', at)
  lamp.root.scale.setScalar(scale)
  const wick = new T.MeshBasicMaterial()
  lamp.ring([0, -0.091, 0], 0.093, 0.014, bronze)
  lamp.rod([0, -0.126, 0], [0, -0.229, 0], 0.054, iron)
  lamp.rod([0, -0.182, 0], [0, -0.294, 0], 0.094, iron, mat.gold, 0.199, 24)
  lamp.ring([0, -0.287, 0], 0.193, 0.018, brass, mat.gold, up)
  lamp.rod([0, -0.668, 0], [0, -0.623, 0], 0.182, iron, mat.gold, 0.193, 24)
  lamp.ring([0, -0.648, 0], 0.18, 0.021, brass, mat.gold, up)
  lamp.rod([0, -0.621, 0], [0, -0.297, 0], 0.132, 0xffffff, wick, 0.123, 20)
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) * tau) / 4
    lamp.rod(
      [0.137 * sin(a), -0.651, 0.137 * cos(a)],
      [0.137 * sin(a), -0.268, 0.137 * cos(a)],
      0.013,
      bronze,
    )
  }
  for (const y of [-0.341, -0.585]) lamp.ring([0, y, 0], 0.151, 0.007, iron, mat.gold, [PI / 2, 0, 0])
  const flare = radiance(lamp.root, [0, -0.437, 0.142], 1.735, 0xff891f, 0.946)
  const bulb = light(lamp.root, [0.026, -0.471, 0.076], intensity, 3.17)
  action(lamp.build(), key, 'Storm lamp')
  return {
    root: lamp.root,
    bulb,
    set(t: number, on = true) {
      const f = 1 + 0.043 * sin(4.16 * t) + 0.017 * sin(11.3 * t)
      wick.color.copy(glow).multiplyScalar(on ? f : 0.037)
      bulb.intensity = on ? intensity * f : 0
      flare.visible = on
      flare.material.opacity = f * 0.938
    },
  }
}
