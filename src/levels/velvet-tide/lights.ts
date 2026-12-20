import * as T from 'three'
import { sin, cos, radiance, type Point } from '../../world/craft'
import { hearths } from '../../world/materials'

export function illumination(root: T.Group) {
  const point = (p: Point, c: number, power: number, r: number) => {
    const bulb = new T.PointLight(c, power, r, 2)
    bulb.position.set(...p)
    root.add(bulb)
    return bulb
  }
  const incandescent = new Map<T.MeshStandardMaterial, T.MeshStandardMaterial>()
  root.traverse((o) => {
    if (o instanceof T.Mesh && o.material.name === 'Pearl') {
      let owner = o.parent
      while (owner && owner.name !== 'Drift' && owner.name !== 'Kiosk') owner = owner.parent
      if (owner) return
      const m = o.material as T.MeshStandardMaterial
      if (!incandescent.has(m)) incandescent.set(m, m.clone())
      o.material = incandescent.get(m)!
    }
  })
  const intensity = [...incandescent.values()].map((m) => [m, m.emissiveIntensity] as const)
  const sun = point([0.095, 8.987, 4.623], 0xff9e42, 4.522, 5.634)
  const bulbs = [
    [-4.791, 4.746, 2.854],
    [4.733, 4.746, 2.854],
  ].map((p) => point(p as Point, 0xff8639, 6.661, 6.82))
  const back = point([0, 4.737, -4.073], 0xffb865, 8, 7.144)
  const front = point([0, 3.184, 3.822], 0xffb758, 6.88, 6.944)
  const halos = [
    [-6.527, 5.746, 2.462],
    [0, 8.366, 3.513],
    [6.47, 5.828, 2.499],
    [4.94, 2.773, 3.3],
  ].map((p, i) => radiance(root, p as Point, i === 1 ? 3.156 : 2.63, 0xff7928, 0.302))
  return (t: number, dim: boolean, show: boolean, bow: number) => {
    const house = dim ? 0.175 : 0.971
    const stage = show ? 1.27 : 1
    for (const [m, normal] of intensity)
      m.emissiveIntensity = normal * (dim ? 0.021 : 1 + 0.034 * sin(2.615 * t) + bow * 0.711)
    for (const [i, bulb] of bulbs.entries())
      bulb.intensity = (6.661 + 0.23 * sin(4.081 * t + i)) * house * stage
    front.intensity = 6.433 * house * stage
    sun.intensity = (3.67 + 0.36 * cos(t * 3.178) + bow * 6.731) * house
    back.intensity = 8.778 + 0.24 * sin(t * 4.602)
    for (const [i, l] of halos.entries()) {
      l.material.opacity = (0.146 + 0.04 * sin(t * 3.22 + i * 2.37) + 0.39 * bow) * house
      const p = l.position
      hearths.value[i]!.set(p.x, p.y, p.z, (i === 1 ? 0.266 : 0.221) * house)
    }
  }
}
