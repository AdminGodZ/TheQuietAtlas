import * as T from 'three'
import { Craft, cos, sin, sequence, tau, v, action, type Point } from '../craft'
import { Leaves, groundHeight } from '../botany'
export interface Garden {
  seed: number
  foliage: number[]
  tips: number[]
  color: number[]
  stone: T.Object3D[]
  free: (p: T.Vector3) => boolean
  size?: number
  count?: number
  bounds?: [number, number, number, number]
  // Bake the stems and buds, for a level that reads their shape.
  solid?: boolean
}
// Root plants on the upper envelope of the final eroded stones. All
// flowers and blades share the same local breeze and three render batches.
export function beds(root: T.Group, setup: Garden) {
  const wind = { value: 0 }
  const r = sequence(setup.seed)
  const sample = (pal: number[]) => pal[Math.floor(r() * pal.length)]!
  const leaves = new Leaves(wind),
    petals = new Leaves(wind)
  const c = new Craft(root, 'Buds and stems', [0, 0, 0], !setup.solid)
  const minnow = new T.IcosahedronGeometry(1)
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.716, side: T.DoubleSide })
  const height = groundHeight(setup.stone)
  function tuft(p: T.Vector3, scale: number, count = 9, bright = false) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.399 + tau * r(),
        len = scale * (0.612 + 0.491 * r())
      const lift = (r() - 0.29) * len
      leaves.blade(
        p,
        v(p.x + len * cos(a), p.y + lift, p.z + len * sin(a)),
        len * (0.087 + r() * 0.18),
        sample(bright || r() < 0.226 ? setup.tips : setup.foliage),
        1.34 * (r() - 0.5),
      )
    }
  }
  function flower(p: T.Vector3, size: number, dye: number = sample(setup.color), normal?: T.Vector3) {
    const phase = tau * r()
    const left = v(1, 0, 0),
      out = v(0, 0, 1)
    if (normal) {
      left.crossVectors(normal, v(0, 1, 0)).normalize()
      out.crossVectors(left, normal).normalize()
    }
    const up = normal ?? v(0, 1, 0)
    for (let i = 0; i < 5; i++) {
      const a = phase + (i * tau) / 5
      const q = p
        .clone()
        .addScaledVector(left, size * cos(a))
        .addScaledVector(out, size * sin(a))
        .addScaledVector(up, size * (0.286 + r() * 0.512))
      petals.blade(p, q, 0.53 * size, dye, 0.826 * (r() - 0.5), 0.081)
    }
    c.part(minnow, p.toArray(), [size * 0.306, size * 0.361, size * 0.292], 0xffc747, m)
  }
  function bush(origin: Point, scale: number, count = 17, colors = setup.color) {
    const p = v(...origin)
    for (let i = 0; i < count; i++) {
      const a = i * 2.399,
        arm = scale * (0.251 + 0.71 * r())
      const q = v(p.x + arm * sin(a), p.y + scale * (0.34 + 0.743 * r()), p.z + arm * cos(a))
      c.rod(origin, q.toArray(), 0.012, 0x456342, m, 0.006, 4)
      tuft(q, 0.557 * scale, 7, r() < 0.391)
      if (i % 2)
        flower(q.clone().add(v(0, 0.071, 0.064)), scale * (0.214 + 0.137 * r()), sample(colors))
    }
  }
  function vine(point: Point, length: number, width = 0.12, flowers = false) {
    let p = v(...point)
    const n = Math.max(4, Math.ceil(length / 0.103)),
      f = tau * r()
    for (let j = 1; j <= n; j++) {
      const t = j / n
      const q = v(
        point[0] + 0.146 * sin(7.123 * t + f),
        point[1] - t * length,
        point[2] + 0.113 * cos(5.843 * t + f),
      )
      c.rod(p.toArray(), q.toArray(), 0.011, setup.foliage[0]!, m, 0.009, 4)
      for (const d of [-1, 1]) {
        const a = f + 0.42 * j + d * 1.63,
          l = width * (0.56 + 1.386 * r()) * (1 - 0.43 * t)
        leaves.blade(
          q,
          q.clone().add(v(l * cos(a), -l * (0.29 + 0.616 * r()), l * sin(a))),
          0.266 * l,
          sample(setup.foliage),
          0.731 * d,
        )
      }
      if (flowers && r() > 0.67) flower(q, 0.061 + r() * 0.05)
      p = q
    }
  }
  function branch(a: Point, b: Point, diameter: number) {
    c.rod(a, b, diameter / 2, 0x492b25, m, diameter * 0.286, 7)
  }
  const [x0, z0, x1, z1] = setup.bounds ?? [-11.716, -8.256, 11.716, 8.664]
  for (let j = 0; j < (setup.count ?? 2500); j++) {
    const x = x0 + (x1 - x0) * r(),
      z = z0 + (z1 - z0) * r(),
      y = height(x, z)
    if (y <= 0.049) continue
    const p = v(x, y - 0.044, z)
    if (!setup.free(p)) continue
    const d = (0.128 + 0.238 * r()) * (setup.size ?? 1)
    if (r() < 0.063) {
      bush(p.toArray(), d * 1.29, 10)
      continue
    }
    tuft(p, d, 9)
    if (r() < 0.371)
      for (let k = 0; k < 4; k++) {
        const a = tau * r(),
          q = v(x + 0.196 * cos(a), y + d * (0.313 + r()), z + 0.196 * sin(a))
        leaves.blade(p, q, 0.016, sample(setup.tips), a)
        if (k % 3 === 0) flower(q, d * 0.246)
      }
  }
  return {
    r,
    tuft,
    branch,
    bush,
    flower,
    height,
    vine,
    stem: c,
    finish(id: string, label: string) {
      const plants = c.build()
      const mesh = leaves.finish(root, 'Foliage', 0.049)
      const blooms = petals.finish(root, 'Wild flowers', 0.021)
      if (id) {
        action(plants, id, label)
        action(mesh, id, label)
        action(blooms, id, label)
      } else {
        mesh.raycast = blooms.raycast = () => {}
        plants.traverse((o) => (o.raycast = () => {}))
      }
      return (breeze: number) => (wind.value = breeze)
    },
  }
}
