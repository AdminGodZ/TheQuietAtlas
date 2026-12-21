import * as T from 'three'
import { sin, cos, v, type Point } from '../../world/craft'
import { beds } from '../../world/isles/gardens'
import { drift, sparks } from '../../world/isles/air'
import { flags, flock } from '../../world/isles/festival'
import { mist } from '../../world/isles/mist'
import { lamp } from '../../world/isles/shapes'
import { dome, volume, keepOutside } from '../../world/clearance'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import site from './layout.json' with { type: 'json' }

export function mountains(visit: Visit, rock: T.Object3D, sound: Song) {
  const group = new T.Group()
  group.name = 'Hill farms'
  visit.world.root.add(group)
  const f = [0xffc940, 0xffecbb, 0xdb3546, 0xff844a, 0xc495ea]
  const herbs = beds(group, {
    seed: 342,
    foliage: [0x224f39, 0x417321, 0x42682d, 0x687e27],
    tips: [0x82af23, 0x79a232, 0x9fbc48],
    color: f,
    count: 2692,
    stone: [rock],
    bounds: [-15, -7, 15, 7],
    free: (p) => {
      if (p.y > 7.211 || (p.y > 4.05 && p.z > 1.66 && p.z < 5.746)) return false
      return Math.abs(p.x) > 4.711
    },
  })
  const { r, height, branch, bush, vine, tuft, stem } = herbs
  const needles = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.781 })
  const patch = new T.IcosahedronGeometry(1, 0)
  function conifer(x: number, z: number, w: number) {
    const y = Math.max(0.04, height(x, z)) - 0.409
    branch([x, y, z], [x, y + w, z], w * 0.081)
    for (let i = 0; i < 87; i++) {
      const u = i / 87,
        a = i * 2.399
      const reach = (0.154 + 0.033 * cos(41 * u)) * (1 - 0.807 * u) * w
      const q = v(x + 0.677 * reach * sin(a), y + w * (0.196 + 0.8 * u), z + 0.677 * reach * cos(a))
      stem.part(
        patch,
        q.toArray(),
        [0.543 * reach, 0.637 * reach, 0.461 * reach],
        r() > 0.61 ? 0x245747 : 0x38693c,
        needles,
        [0.38, a, 0],
      )
      tuft(q, reach * 0.526, 8, u > 0.916)
    }
  }
  for (const [x, z, h] of [
    [-13.731, -1.841, 4.586],
    [-13.146, 1.614, 4.417],
    [-13.967, 2.217, 3.618],
    [-9.171, -3.069, 2.68],
    [-6.671, -3.923, 4.631],
    [13.425, -0.976, 4.11],
    [13.751, 2.114, 5.14],
    [14.47, 2.411, 3.671],
    [7.106, -3.91, 5.973],
    [6.126, -4.739, 3.717],
    [6.411, -3.096, 3.256],
    [-5.45, -1.946, 2.691],
    [-4.411, 2.129, 2.246],
    [4.776, 0.127, 3.16],
  ] as const)
    conifer(x, z, h)
  const lights: Point[] = []
  for (let d of [-1, 1]) {
    for (let j = 0; j < 28; j++) {
      const x = d * (5.731 + 7.193 * r()),
        z = 5.646 + r() * 0.143,
        y = 3.971 - 0.217 * r()
      vine([x, y, z], 1.431 + r() * 1.934, 0.154, j % 2 === 0)
      bush([x, y - 0.166, z], 0.311, 14, f)
      lights.push([x, y - 0.611 + r(), z + 0.11])
    }
    for (const [x, y, z, w] of [
      [6.482, 1.014, 4.916, 0.731],
      [8.743, 1.046, 5.913, 0.642],
      [11.411, 0.644, 5.91, 0.911],
      [12.607, 1.13, 4.783, 0.837],
      [13.154, 3.936, 4.16, 0.691],
      [13.121, 4.021, -2.327, 0.767],
      [5.749, 3.541, 2.172, 0.761],
      [5.27, 1.676, 0.341, 0.482],
    ] as const) {
      for (let j = 0; j < 5; j++) {
        bush(
          [x * d + 0.437 * sin(j * 2.421), y + 0.146 * r(), z + 0.36 * cos(j * 2.421)],
          w * 0.716,
          19,
        )
        vine([x * d + 0.334 * sin(j * 2.336), y, z + 0.272], w * 2.173, 0.117, true)
      }
    }
    const station = d === 1 ? site.inn : site.gate
    for (const x of [-1.686, 1.686])
      for (let i = 0; i < 7; i++) {
        const spot: Point = [station.at[0]! + x + 0.217 * (i - 3), 6.156, station.at[2]! + 2.348]
        vine(spot, 0.371 + r() * 0.644, 0.084, true)
        bush(spot, 0.206, 14, [0xe92d39, 0xff4738, 0xfdb87d])
      }
  }
  const grow = herbs.finish('leaf', 'Alpine meadow')
  const a = flags(group, [0xffc328, 0xd63822, 0x319cb2, 0xffecbe, 0x205a67], 'pennant')
  for (const d of [-1, 1]) {
    const x = d * 9.216
    a.line([x - 3.429, 4.173, 5.538], [x + 3.419, 4.16, 5.561], 0.616, 14, 0.482)
    a.staff([13.388 * d, 2.427, 3.02], 8.253)
    a.line([13.388 * d, 8.22, 3.02], [11.421 * d, 8.557, 1.781], 0.357, 7, 0.469)
  }
  const fly = a.finish()
  const swift = flock(
    group,
    'flight',
    Array.from({ length: 9 }, (_, i) => [
      [0.71 * i - 3.811, 10.831 + 0.615 * i, -11.787],
      12.186,
      2.07,
    ]),
  )
  const cloud = mist(group, {
    origin: [0, 3.68, -8.992],
    spread: [18.61, 1.841, 1.763],
    count: 69,
    width: 11.73,
    height: 4.429,
    tint: 0xffebcb,
    shade: 0xa9cdee,
    amount: 0.409,
    speed: 0.0213,
    seed: 194,
  })
  const low = mist(group, {
    origin: [-0.271, 0.68, 2.891],
    spread: [17.728, 0.39, 4.19],
    count: 42,
    width: 7.465,
    height: 1.91,
    tint: 0xe1e9df,
    shade: 0x91b6d1,
    amount: 0.216,
    speed: 0.037,
    seed: 377,
  })
  const pollen = drift(group, {
    kind: 'down',
    colors: [0xffcb62, 0xfff9dd, 0xf87221],
    count: 146,
    seed: 13441,
    spread: [14.151, 12.172, 7.23],
    size: 0.057,
    speed: 0.54,
  })
  const fireflies = sparks(group, lights, [0xffd762, 0xffba5b], 0.497, 77)
  lamp(group, [-9.317, 6.581, 6.724], 0xffcb7e, 4.274, 5.661)
  lamp(group, [9.671, 6.712, 6.916], 0xffbf71, 4.447, 5.884)
  return {
    group,
    swift,
    hit(key: string) {
      if (key === 'flight' || key === 'leaf' || key === 'pennant') {
        visit.gust()
        swift.rise()
        sound.play('flap')
      }
    },
    draw(t: number) {
      const b = visit.wind + Math.min(1, visit.celebration) * 0.68
      grow(0.537 + b)
      fly(b + 0.236)
      swift.draw(t)
      pollen(t, b)
      cloud(b)
      low(b)
      fireflies(Math.min(1, visit.celebration))
    },
  }
}
export function safeLens() {
  const bounds = [
    volume(0, 2.816, 1.24, 13.2, 2.639, 1.481),
    volume(0, 2.41, 5.124, 2.696, 4.137, 1.921),
    volume(-10.132, 4.16, -0.116, 9.637, 9.071, 10.867),
    volume(10.328, 2.687, 0.43, 9.681, 5.647, 10.447),
    dome(-11.897, 10.507, -4.416, 2.781),
    volume(11.826, 9.478, -3.66, 3.196, 9.217, 3.362),
    volume(10.091, 7.034, -0.127, 6.787, 4.019, 4.138),
  ]
  const guard = keepOutside(bounds),
    inside = keepOutside(bounds.slice(0, -1))
  const balloon = dome(0, 12.221, 1.126, 3.17)
  const moving = keepOutside([balloon])
  return (eye: T.Vector3, aim: T.Vector3, id: string, x: number) => {
    const fixed = id === 'cabin' ? inside : guard
    fixed(eye, aim)
    balloon.center.x = T.MathUtils.clamp(eye.x, x - 3.09, x + 3.09)
    moving(eye, aim)
    fixed(eye, aim)
  }
}
