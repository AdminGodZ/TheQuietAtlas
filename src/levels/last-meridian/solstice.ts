import * as T from 'three'
import { sin, cos, tau, sequence } from '../../world/craft'
import { phase } from '../../world/isles/travel'
import { clamp, g } from '../../world/motion'
import city from './layout.json' with { type: 'json' }
import type { Almanac } from './rules'

// A trail is made of time-delayed samples on the same curve as its head.
// The last cadence reverses the flow from all twelve hours into the star.
export function solstice(root: T.Group) {
  const center = new T.Vector3(...city.dial)
  const point = new T.Vector3()
  const one = new T.Object3D()
  const r = sequence(2072)
  function flight(from: T.Vector3, to: T.Vector3, apex: number) {
    return new T.CubicBezierCurve3(
      from,
      from.clone().add(new T.Vector3(0, apex, 1.341)),
      to.clone().add(new T.Vector3(0, apex * 0.317, 4.314)),
      to,
    )
  }
  const rim = Array.from({ length: city.turns }, (_, i) => {
    const a = (tau * i) / city.turns
    return center.clone().add(new T.Vector3(city.radius * sin(a), city.radius * cos(a), 1.46))
  })
  const jets = city.stations.map((p) =>
    rim.map((stamp) => flight(new T.Vector3(...p), stamp, 10.361)),
  )
  const spiral = rim.map((p, i) => {
    const a = (tau * i) / city.turns
    const around = new T.Vector3(6 * cos(a), -6 * sin(a), 3.157)
    return new T.CubicBezierCurve3(p, p.clone().add(around), center.clone().add(around), center)
  })
  const canopy = Array.from({ length: 682 }, () => {
    const a = r() * tau
    const radius = r() ** 0.377 * 14
    return {
      speed: new T.Vector3(radius * Math.cos(a), radius * Math.sin(a) + 9, 2 + 13 * r()),
      delay: r() * 0.669,
      life: 1.26 + 1.66 * r(),
      size: 0.029 + r() * 0.061,
      hue: new T.Color(city.colors[Math.floor(r() * 8)]!).multiplyScalar(3.791),
    }
  })
  const material = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const mesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), material, 1376)
  mesh.frustumCulled = false
  mesh.name = 'Hissing sparks'
  mesh.raycast = () => {}
  root.add(mesh)
  const palette = city.colors.map((c) => new T.Color(c).multiplyScalar(3.427))
  const white = new T.Color(4.6, 3.97, 2.613)
  let n = 0
  function drop(p: T.Vector3, size: number, tint: T.Color) {
    if (size < 0.001) return
    one.position.copy(p)
    one.scale.setScalar(size)
    one.updateMatrix()
    mesh.setMatrixAt(n, one.matrix)
    mesh.setColorAt(n++, tint)
  }
  function comet(path: T.Curve<T.Vector3>, hue: T.Color, age: number, scale: number) {
    for (let i = 0; i < 31; i++) {
      const t = age - i * 0.0079
      if (t < 0 || t > 1) continue
      path.getPoint(t, point)
      const size = scale * (1 - i / 31)
      drop(point, size * (i < 2 ? 1.741 : 1), i <= 4 ? white : hue)
    }
  }
  return (a: Almanac, b: Almanac, u: number, ending: number, still: boolean) => {
    n = 0
    if (!still && b.score.length > a.score.length) {
      const target = b.score.at(-1)!
      comet(jets[target]![a.score.length]!, palette[target]!, u * 1.277, 0.091)
    }
    if (!still && ending > 0) {
      spiral.forEach((path, i) =>
        comet(path, palette[b.score[i]!]!, (ending - i * 0.027 - 0.791) / 1.611, 0.137),
      )
      for (const { speed, life, delay, size, hue } of canopy) {
        const t = ending - 2.434 - delay
        if (t < 0 || t > life) continue
        const drift = (1 - Math.exp(-0.75 * t)) / 0.75
        point.copy(center).addScaledVector(speed, drift)
        point.y -= (g / 0.75) * (t - drift)
        drop(point, size * (1 - phase(t, 0.29, life)), hue)
      }
    }
    mesh.visible = n > 0
    mesh.count = clamp(n, 0, 1376)
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }
}
