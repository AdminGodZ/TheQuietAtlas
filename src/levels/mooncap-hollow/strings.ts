import * as T from 'three'
import { action, Craft, v } from '../../world/craft'
import type { Models } from '../../world/models'
import { neighbours, strings } from './rules'

const { sin, PI } = Math
// Every string hangs as a chain would between two houses. Light and music
// travel along it, so the same line carries both.
const lines = strings.map(({ ends, sag }) => {
  const [from, to] = ends.map((p) => v(p[0], p[1], p[2])) as [T.Vector3, T.Vector3]
  return {
    length: from.distanceTo(to),
    at: (t: number, out = v()) => {
      out.lerpVectors(from, to, t)
      out.y -= 4 * t * (1 - t) * sag
      return out
    },
  }
})
const asleep = new T.Color(0x3b2a52),
  amber = new T.Color(1.34, 0.62, 0.17),
  bright = new T.Color(3.1, 2.42, 1.36)

export function garlands(root: T.Group, parts: Models) {
  const cord = new Craft(root, 'Lantern strings')
  const wire = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.6,
  })
  const gowns = lines.map((line, i) => {
    const glow = new T.MeshBasicMaterial({ vertexColors: true })
    const paper = new Craft(root, 'Lanterns of string ' + (i + 1))
    const n = Math.max(5, Math.round(line.length / 0.62)),
      steps = n * 3
    for (let k = 1; k <= steps; k++)
      cord.rod(
        line.at((k - 1) / steps).toArray(),
        line.at(k / steps).toArray(),
        0.0125,
        0x5a3f2a,
        wire,
        undefined,
        5,
      )
    for (let k = 0; k < n; k++) {
      const p = line.at((k + 0.5) / n)
      const s = 0.9 + 0.2 * sin(k * 2.4)
      cord.rod([p.x, p.y, p.z], [p.x, p.y - 0.07, p.z], 0.009, 0x5a3f2a, wire, undefined, 5)
      for (const y of [-0.08, -0.08 - 0.175 * s])
        cord.rod([p.x, p.y + y, p.z], [p.x, p.y + y - 0.018, p.z], 0.037, 0xc99346, wire, undefined, 9)
      paper.ball([p.x, p.y - 0.09 - 0.088 * s, p.z], [0.078 * s, 0.093 * s, 0.078 * s], 0xffffff, glow)
    }
    action(paper.build(), 'lamp', 'Lantern string')
    return glow
  })
  action(cord.build(), 'lamp', 'Lantern string')
  // The music walks from the cricket to everybody who has to hear it.
  const tunes = Array.from({ length: 8 }, () => {
    const note = parts.piece('Tune')
    note.traverse((o) => {
      o.castShadow = false
      o.raycast = () => {}
    })
    return note
  })
  const spot = v()
  const shine = strings.map(() => 0)
  return {
    settle(owl: number) {
      strings.forEach(({ houses }, i) => (shine[i] = houses.includes(owl) ? 1 : 0))
    },
    tick(dt: number, owl: number) {
      strings.forEach(({ houses }, i) => {
        const goal = houses.includes(owl) ? 1 : 0
        shine[i]! += (goal - shine[i]!) * Math.min(1, dt * 3.4)
      })
    },
    draw(t: number, singer: number, volume: number, lit: number, face: (o: T.Object3D) => void) {
      gowns.forEach((m, i) => {
        m.color
          .copy(amber)
          .lerp(bright, shine[i]! * (0.93 + 0.07 * sin(t * 2.3 + i)))
          .lerp(asleep, 1 - lit)
      })
      let k = 0
      const from = singer < 0 ? [] : neighbours[singer]!
      for (const next of from) {
        const i = strings.findIndex(({ houses }) => houses.includes(singer) && houses.includes(next))
        const back = strings[i]!.houses[0] !== singer
        for (let j = 0; j < 2; j++) {
          const note = tunes[k++]!
          const u = (t * (0.52 / Math.sqrt(lines[i]!.length)) + j / 2 + i * 0.17) % 1
          lines[i]!.at(back ? 1 - u : u, spot)
          note.position.copy(spot)
          note.position.y += 0.34 + 0.07 * sin(t * 3 + j * 2 + i)
          note.scale.setScalar(Math.max(0.001, 0.56 * volume * sin(PI * u) ** 0.4))
          note.visible = volume > 0.02
          face(note)
        }
      }
      for (; k < tunes.length; k++) tunes[k]!.visible = false
    },
  }
}
