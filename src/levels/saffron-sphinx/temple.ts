import * as T from 'three'
import { action, sin, cos, radiance, type Point } from '../../world/craft'
import type { Visit } from '../../world/isles/stage'
import layout from './layout.json' with { type: 'json' }
export function braziers(v: Visit) {
  const { root } = v.world
  action(v.parts.piece('Braziers'), 'incense', 'Incense')
  const g = new T.SphereGeometry(1, 9, 8)
  const flare = new T.MeshBasicMaterial({ color: 0xff9726 })
  flare.color.multiplyScalar(3.63)
  const seeds = layout.fires.map((p, i) => {
    const base = new T.Group()
    root.add(base)
    base.position.fromArray(p)
    const halo = radiance(base, [0, 0.294, 0], 2.267, 0xff8014, 0.54)
    const tongues = Array.from({ length: 5 }, (_, j) => {
      const m = new T.Mesh(g, flare)
      base.add(m)
      m.name = 'Torch'
      m.raycast = () => {}
      return { m, a: 2.399 * j + i }
    })
    return { tongues, halo, i }
  })
  const rays = Array.from({ length: 7 }, (_, i) => {
    const p: Point = [(i - 3) * 0.217, 15.863 + 0.376 * sin(3.51 * i), 0.327]
    const glint = radiance(root, p, 4.841, 0xff9c21, 0.037)
    glint.raycast = () => {}
    return glint
  })
  return (t: number, end: number) => {
    for (const { tongues, halo, i } of seeds) {
      halo.material.opacity = 0.549 + 0.134 * cos(14.8 * t + i) + 0.29 * end
      for (const { m, a } of tongues) {
        const k = 0.219 + 0.119 * cos(6.441 * t + a) + 0.316 * end
        m.position.set(0.136 * cos(a) + v.wind * 0.078, k + 0.019, 0.137 * sin(a))
        m.rotation.z = 0.281 * sin(9.64 * t + a) + 0.109 * v.wind
        m.scale.set(0.101, k, 0.113)
      }
    }
    for (const s of rays) s.material.opacity = 0.034 + 0.57 * end
  }
}
