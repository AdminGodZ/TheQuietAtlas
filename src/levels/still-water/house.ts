import * as T from 'three'
import { action, Craft, mat, sequence, tau, sin, cos, radiance } from '../../world/craft'
import { ricePaper } from './finishes'
import { replace, type Models } from './assets'

export function house(parts: Models) {
  const walls = Array.from({ length: 4 }, (_, i) =>
    action(parts.piece('Wall' + i), 'house', 'Boathouse'),
  )
  const door = action(parts.piece('MoonDoor'), 'door', 'Moon door')
  const knocker = door.getObjectByName('Knocker')!
  const roof = action(parts.piece('Eaves'), 'house', 'Tiled roof')
  parts.piece('HouseFloor')
  const shutters: T.Object3D[][] = []
  const windows = Array.from({ length: 5 }, (_, i) => {
    const wall = walls[i === 4 ? 3 : i > 1 ? 2 : 0]!
    const part = action(wall.getObjectByName('Paper' + i)!, 'shutter-' + i, 'Wooden shutters')
    part.updateWorldMatrix(true, false)
    const light = ricePaper(
      part.getWorldPosition(new T.Vector3()),
      new T.Vector3(1, 0, 0).transformDirection(part.matrixWorld),
      i,
    )
    replace(part, 'Silk', light)
    const flare = radiance(part as T.Group, [0, 0, 0.365], 3.21, 0xff8826, 0.78)
    shutters.push(['A', 'B'].map((s) => part.getObjectByName('Shutter' + i + s)!))
    return { root: part, flare }
  })
  const rand = sequence(87)
  const shrine = new Craft(walls[2]!, 'Star chamber', [0, 1.711, -0.389])
  shrine.root.rotation.y = Math.PI
  shrine.root.scale.setScalar(0.58)

  shrine.rod([0, 0, -0.033], [0, 0, 0], 1.11, 0x081e30, mat.glow, 1.11, 48)
  for (let i = 0; i < 120; i++) {
    const t = rand() * tau,
      r = rand() ** 0.5 * 0.97,
      s = rand() * 0.013
    shrine.ball([cos(t) * r, sin(t) * r, 0.009], [s, s, s], 0xffebc1, mat.glow)
  }
  for (const r of [0.36, 0.62, 0.88]) shrine.ring([0, 0, 0.016], r, 0.007, 0xe9ab57, mat.glow)
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? 0.335 : 0.773,
      t = (i * tau) / 8
    shrine.rod([0, 0, 0.05], [cos(t) * r, sin(t) * r, 0.05], 0.061, 0xffdb84, mat.glow, 0.002)
  }
  shrine.ball([0, 0, 0.078], [0.13, 0.13, 0.1], 0xfff7bc, mat.glow)
  radiance(shrine.root, [0, 0, 0.11], 2.79, 0xff9b2f, 0.88)
  shrine.build()
  return { door, knocker, windows, shutters, roof, walls, shrine: shrine.root }
}
