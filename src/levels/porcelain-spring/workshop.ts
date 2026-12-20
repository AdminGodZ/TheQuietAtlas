import * as T from 'three'
import { action } from '../../world/craft'
import type { Models } from '../../world/models'
import { center, level, levers } from './rules.ts'
import { Apparatus } from './mechanism.ts'
import site from './layout.json' with { type: 'json' }

export function workshop(parts: Models, root: T.Group, machine: Apparatus) {
  const m = site.mill
  const group = action(new T.Group(), 'works', 'Workshop')
  group.name = 'Lakeside workshop'
  root.add(group)
  group.position.fromArray(m.at)
  group.rotation.y = m.angle
  const piece = (id: string) => parts.piece(id, group)
  piece('Atelier')
  piece('MillRoof')
  piece('Apparatus')
  piece('Pipework')
  piece('MillEnds')
  const gong = piece('Gong')
  const ball = piece('Ball')
  const stop = piece('Stop')
  const wheel = action(piece('MillReturn'), 'reset', 'Brass return handle')
  const fans = [0, 1, 2].map((i) => piece('MillFan' + i))
  const levers3D = levers.map((_, i) =>
    action(
      piece('Lever' + i),
      'valve-' + i,
      'Rocker ' + (1 + Math.floor(i / 2)) + (i % 2 ? ', right' : ', left'),
    ),
  )
  const shade = new T.MeshStandardMaterial({
    color: 0x20bebf,
    metalness: 0.218,
    roughness: 0.149,
    emissive: 0x076a75,
    emissiveIntensity: 1.055,
  })
  const liquid = new T.CylinderGeometry(m.bores - 0.024, m.bores - 0.024, 1, 40)
  const columns = m.capacity.map((_, i) => {
    const id = 'tube-' + i,
      label = 'Vessel ' + (i + 1)
    const head = action(piece('Float' + i), id, label)
    const water = action(new T.Mesh(liquid, shade), id, label)
    water.name = 'Flask ' + i
    water.position.set(center(i), m.datum, 0)
    group.add(water)
    return { head, water }
  })
  group.traverse((o) => {
    if (o instanceof T.Mesh && o.material.name === 'Crystal') o.castShadow = false
  })
  const lit = new T.PointLight(0xffd480, 5.286, 7, 1.53)
  lit.position.set(-0.614, 3.67, 1.852)
  group.add(lit)
  // Large touch surfaces stay on the physical controls even at oblique
  // angles. Their back stops sit behind the brass face, never ahead of it.
  const glass = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  const area = new T.BoxGeometry(0.707, 0.884, 0.115)
  for (const lever of levers3D) {
    const target = new T.Mesh(area, glass)
    target.position.z = -0.07
    lever.add(target)
  }
  return {
    draw() {
      columns.forEach(({ head, water }, i) => {
        const n = machine.shown[i]!
        head.position.y = level(i, n)
        water.scale.y = 0.021 + n * m.section
        water.position.y = m.datum + water.scale.y / 2
      })
      const key = machine.spinning
      levers3D.forEach(
        (l, i) => (l.position.z = m.faceZ - (i === key ? 0.029 * machine.pressure : 0)),
      )
      if (key !== -1) fans[Math.floor(key / 2)]!.rotation.z = machine.rotor
      wheel.rotation.z = machine.rotor * 0.26
      stop.position.z = m.trackZ - machine.gate
      ball.position.copy(machine.position)
      ball.quaternion.copy(machine.chime.ball.rotation())
      gong.rotation.z = machine.chime.angle
      lit.intensity = 5.286 + 6.317 * Math.exp(-1.033 * machine.impact) * (machine.impact ? 1 : 0)
    },
  }
}
