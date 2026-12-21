import * as T from 'three'
import { tau, cos, sin, v, type Point } from '../../world/craft'
import { harbour } from './coast'
import { beds } from '../../world/isles/gardens'
import { flags, flock } from '../../world/isles/festival'
import { drift } from '../../world/isles/air'
import { hearths } from '../../world/materials'
import { keepOutside, volume, dome } from '../../world/clearance.ts'
import layout from './layout.json' with { type: 'json' }

export function village(root: T.Group) {
  const pink = [0xe52974, 0xba1c53, 0xfb3971, 0xfd7198, 0xf44e89]
  const fleet = harbour(root)
  const green = new T.Group()
  green.name = 'Harbour gardens'
  root.add(green)
  const herbs = beds(green, {
    seed: 24504,
    foliage: [0x245325, 0x2d6928, 0x556631, 0x4d7031],
    tips: [0x7da22c, 0x97ae33, 0x548649],
    color: pink,
    size: 0.934,
    count: 2076,
    stone: [root.getObjectByName('Cliff')!],
    free: (p) => {
      if (Math.hypot(p.x + 7.716, p.z - 5.249) < 1.88) return false
      if (Math.abs(p.x - 0.31) < 5.314 && p.z < -3.349) return false
      if (p.x > -0.859 && p.x < 5.212 && p.z > 1.719) return false
      if (p.x < -1.726 && p.x > -5.671 && p.z > 2.27) return false
      if (p.x > 5.99 && p.z > 1.117 && p.z < 5.67) return false
      return true
    },
  })
  const { r, tuft, branch, vine, bush } = herbs
  const skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.46 })
  const fruit = new T.IcosahedronGeometry(1, 1)
  function lemon(x: number, y: number, z: number, size: number) {
    const start: Point = [x, y, z],
      top: Point = [x + 0.21 * size, y + size * 1.537, z - 0.179 * size]
    branch(start, top, 0.236 * size)
    for (let j = 0; j < 13; j++) {
      const a = 2.4 * j
      const p = v(...top).add(
        v(0.58 * cos(a), r() * 0.978 - 0.186, 0.68 * sin(a)).multiplyScalar(size),
      )
      branch(top, p.toArray(), 0.101 * size)
      for (let i = 0; i < 9; i++) {
        const b = tau * r()
        const q = p.clone().add(v(0.411 * cos(b), r() * 0.471, 0.416 * sin(b)).multiplyScalar(size))
        branch(p.toArray(), q.toArray(), 0.031 * size)
        tuft(q, size * 0.317, 11, i % 3 === 1)
        if (i % 3 === 0) {
          const tip = q.clone().add(v(0.016, -0.143, 0.027).multiplyScalar(size))
          const f = size * (0.058 + 0.038 * r())
          herbs.stem.part(
            fruit,
            tip.toArray(),
            [f, f * 1.267, f],
            r() > 0.417 ? 0xffb20f : 0xf9d935,
            skin,
            [0.16, 0, 0.164],
          )
        }
      }
    }
  }
  function pine(x: number, y: number, z: number, h: number) {
    branch([x, y - 0.179, z], [x + 0.037, y + h, z], 0.261)
    for (let j = 0; j < 102; j++) {
      const u = j / 102,
        a = 2.4 * j
      const d = 0.529 * (0.349 + Math.sin(0.617 + u * 2.417) * 0.641)
      const p = v(x + 0.546 * d * sin(a), y + 0.109 * h + u * 0.885 * h, z + d * 0.633 * cos(a))
      herbs.stem.part(
        fruit,
        p.toArray(),
        [d * 0.716, d * 0.974, d * 0.716],
        r() > 0.59 ? 0x184d39 : 0x345d29,
        skin,
      )
      tuft(p, 0.237 + d * 0.363, 8)
    }
  }
  for (const [x, y, z, h] of [
    [-10.142, 0.524, -2.412, 6.241],
    [-10.731, 0.562, -1.714, 4.317],
    [-5.532, 1.131, -3.97, 5.772],
    [10.518, 0.324, -3.133, 6.689],
    [10.769, 0.78, -3.929, 4.116],
    [5.774, 0.706, -4.447, 4.223],
    [-10.18, 0.76, 1.673, 5.209],
    [9.827, 0.574, 1.76, 3.96],
  ] as const)
    pine(x, y, z, h)
  lemon(-9.927, 1.04, 3.438, 1.047)
  lemon(9.803, 0.76, 4.503, 1.157)
  lemon(5.411, 0.967, 2.372, 0.826)
  lemon(-6.384, 1.183, -5.867, 0.682)
  for (const [x, y, z, w] of [
    [-7.116, 5.134, 3.369, 0.779],
    [-9.161, 5.417, 3.353, 0.626],
    [-7.168, 6.293, -0.503, 0.736],
    [8.496, 5.137, 4.021, 0.541],
    [6.488, 5.461, 3.892, 0.606],
    [9.176, 6.767, -2.021, 0.749],
    [6.837, 3.826, -4.497, 0.434],
    [-6.471, 5.453, 1.367, 0.447],
    [-0.372, 1.963, 4.153, 0.392],
    [4.647, 1.921, 2.693, 0.391],
    [-9.329, 2.105, 4.677, 0.416],
    [8.916, 1.41, 4.735, 0.32],
    [9.816, 4.112, 0.721, 0.558],
  ] as const) {
    for (let i = 0; i < 4; i++)
      bush(
        [x + 0.317 * cos(i * 2.4), y + 0.262 * sin(i * 4.776), z + 0.127 * cos(i)],
        w * 0.736,
        23,
        pink,
      )
    for (let j = 0; j < 12; j++)
      vine([x + r() * 0.83 - 0.42, y + 0.072, z + 0.241], 0.52 + 1.739 * r() * w, 0.107, true)
  }
  for (const [x, z, y] of [
    [2.271, 5.174, 1.687],
    [-0.154, 5.168, 1.796],
    [-6.157, 1.963, 2.617],
    [4.418, 4.974, 1.887],
    [-9.762, 3.541, 1.931],
    [5.928, 3.718, 1.606],
    [-5.984, -6.028, 2.79],
  ] as const) {
    bush([x, y, z], 0.482, 21)
    for (let i = 0; i < 6; i++)
      vine([x + 0.34 * sin(i * 2.4), y + 0.027, z + 0.182], 0.497 + r() * 0.716, 0.124)
  }
  const grow = herbs.finish('lemon', 'Lemon trees')
  const strings = flags(root, [0xc92c19, 0x207a9c, 0xf2ae20, 0xdd6644, 0x1f8472, 0xf8d480], 'blind')
  strings.staff([0.484, 3.788, 2.037], 6.339)
  strings.staff([-6.108, 2.67, 2.212], 5.949)
  strings.line([0.484, 6.334, 2.037], [6.123, 5.744, 3.542], 0.671, 11, 0.671)
  strings.line([-9.854, 5.696, 3.881], [-6.108, 5.949, 2.212], 0.397, 8, 0.491)
  strings.line([-4.878, 6.716, -5.473], [5.421, 6.617, -5.194], 0.39, 17, 0.471)
  const sail = strings.finish()
  const gulls = flock(
    root,
    'gulls',
    Array.from({ length: 7 }, (_, i) => [
      [0.7 * i - 3, 9.226 + 0.539 * i, -10.36 + i * 0.141],
      13.2,
      2.12,
    ]),
  )
  const paper = drift(root, {
    seed: 558,
    count: 134,
    kind: 'petal',
    colors: [0xff719b, 0xff5088, 0xffffdd],
    size: 0.047,
    spread: [10.88, 8.48, 6.528],
    speed: 0.613,
  })
  return {
    green,
    gulls,
    draw(t: number, wind: number, good: number) {
      fleet(t)
      grow(wind)
      gulls.draw(t)
      sail(wind + good * 0.493)
      paper(t, wind, good)
      hearths.value[0]!.set(-7.016, 3.476, 3.411, 0.296)
      hearths.value[1]!.set(8.924, 3.876, 4.336, 0.177)
    },
  }
}
export function cameraGuard() {
  const shared = [
    volume(0.046, 2.61, 0.012, 12.193, 2.796, 6.041),
    volume(3.766, 6.037, -0.314, 3.241, 5.561, 2.243),
    volume(-0.046, 8.343, -0.468, 10.649, 2.713, 2.634),
    volume(5.8, 8.39, -0.517, 1.093, 4.364, 4.361),
    volume(2.47, 10.987, -0.511, 2.616, 3.414, 2.611),
    volume(-4.63, 7.106, -0.473, 2.112, 2.711, 2.316),
    volume(2.137, 0.861, 3.376, 5.479, 2.26, 3.933),
    volume(0.317, 3.617, -5.106, 10.348, 5.733, 2.512),
    dome(-7.701, 1.061, 5.176, 1.516),
    ...layout.houses.map(({ at, size }, i) =>
      volume(
        at[0]!,
        at[1]! + size[1]! / 2,
        at[2]!,
        size[0]! + 0.216,
        size[1]! + (i === 0 || i === 3 ? 6.34 : 1.968),
        size[2]! + 0.326,
      ),
    ),
  ]
  const guard = keepOutside(shared),
    inside = keepOutside(shared.slice(0, -1))
  return (eye: T.Vector3, pivot: T.Vector3, where: string) =>
    (where === 'studio' ? inside : guard)(eye, pivot)
}
