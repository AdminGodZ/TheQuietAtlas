import * as T from 'three'
import { action, cos, sin, v, tau, type Point } from '../../world/craft'
import { Leaves } from '../../world/botany'
import { beds } from '../../world/isles/gardens'
import { sparks, drift } from '../../world/isles/air'
import { lamp } from '../../world/isles/shapes'
import { dome, keepOutside, volume } from '../../world/clearance'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import layout from './layout.json' with { type: 'json' }

export function grove(visit: Visit, sound: Song, rock: T.Object3D) {
  const { root } = visit.world
  const bank = new T.Group()
  bank.name = 'Mountain grove'
  root.add(bank)
  const scarlet = [0xc4371c, 0xe5360b, 0xff7017, 0xb12510, 0xef380f, 0xff9921]
  const night = [0x217073, 0x246956, 0x12504d, 0x1b6e75]
  const flowers = [0xed7ebf, 0xf3b249, 0xff663b, 0xe6371a, 0xffca51]
  const herbs = beds(bank, {
    seed: 93212,
    count: 2161,
    stone: [rock, root.getObjectByName('Grotto')!],
    size: 1.082,
    foliage: night,
    tips: [0x47ab99, 0x88b68a, 0x2bb1b4],
    color: flowers,
    bounds: [-13.89, -8.6, 13.833, 8.053],
    free: (p) => {
      if (p.x > -5.017 && p.x < 4.673 && p.z > -8.941 && p.z < -6.337) return false
      if (p.x > -11.163 && p.x < -5.99 && p.z > 1.427 && p.z < 5.83 && p.y < 3.237) return false
      if (p.x > 4.774 && p.x < 9.981 && p.z > -0.012 && p.z < 4.686) return false
      if (p.x > -1.33 && p.x < 8.494 && p.z > 5.341) return false
      if (p.x > -1.13 && p.x < 5.367 && p.z > 1.23 && p.z < 4.048) return false
      if (Math.hypot(p.x + 3.946, p.z - 5.904) < 2.064) return false
      return true
    },
  })
  const { r, height, branch, tuft, stem, flower, vine, bush } = herbs
  const wind = { value: 0 },
    leaves = new Leaves(wind)
  const gleam: Point[] = []
  function fan(origin: T.Vector3, size: number, pal: number[]) {
    for (let j = 0; j < 29; j++) {
      const a = j * 2.4,
        g = r() * 0.696 + 0.297
      const base = origin
        .clone()
        .add(v(g * cos(a), 0.256 * cos(j * 3.13) - 0.247 * g, g * sin(a)).multiplyScalar(size))
      if (origin.x > 7 && base.z > -0.361) base.x = Math.max(10.184, base.x)
      branch(origin.toArray(), base.toArray(), 0.021 * size)
      const hue = pal[Math.floor(r() * pal.length)]!
      for (let i = 0; i < 17; i++) {
        const angle = tau * r(),
          l = size * (0.123 + r() * 0.276)
        const tip = base
          .clone()
          .add(v(sin(angle), -0.817 + r() * 0.986, cos(angle)).multiplyScalar(l))
        leaves.blade(
          base,
          tip,
          l * (0.164 + r() * 0.241),
          i % 5 === 0 ? pal[1]! : hue,
          r() - 0.78,
          0.377,
        )
      }
    }
  }
  function maple(x: number, z: number, h: number, d: number) {
    const y = Math.max(0.17, height(x, z)) - 0.244
    const base = v(x, y, z)
    const p = base.clone().add(v(0.116 * d, h * 0.41, 0.016))
    const q = p.clone().add(v(-0.614 * d, h * 0.241, 0.187))
    const top = q.clone().add(v(0.541 * d, h * 0.301, 0.071))
    branch(base.toArray(), p.toArray(), h * 0.094)
    branch(p.toArray(), q.toArray(), h * 0.07)
    branch(q.toArray(), top.toArray(), h * 0.054)
    for (let i = 0; i < 12; i++) {
      const u = i / 12,
        a = i * 2.397
      const start = i < 4 ? p : i < 9 ? q : top
      const tip = base
        .clone()
        .add(
          v(
            (1.369 - 0.613 * u) * cos(a) + 0.487 * d * u,
            h * (0.662 + 0.358 * u),
            (0.871 - 0.191 * u) * sin(a),
          ),
        )
      if (x > 8 && z > 0) tip.x = Math.max(tip.x, 10.438)
      const elbow = tip.clone().lerp(start, 0.413)
      elbow.y -= 0.212
      branch(start.toArray(), elbow.toArray(), 0.129)
      branch(elbow.toArray(), tip.toArray(), 0.094)
      fan(tip, 0.437 + 0.431 * r(), scarlet)
    }
  }
  maple(-11.716, 1.09, 4.361, -1)
  maple(11.783, 2.063, 3.756, 1)
  maple(10.109, -3.697, 3.219, 1)
  // Short drifts follow the cracks in the scoria, leaving the tracks clear.
  for (const [x, y, z, w] of [
    [-10.831, 4.113, 2.681, 0.521],
    [-10.436, 4.691, 2.368, 0.491],
    [-7.231, 4.94, 3.267, 0.466],
    [-10.473, 1.067, 5.451, 0.441],
    [-6.893, 1.016, 5.323, 0.261],
    [-8.161, 0.719, 5.816, 0.347],
    [-6.227, 1.131, 4.763, 0.413],
    [-5.997, 0.773, 6.746, 0.471],
    [-1.821, 1.03, 5.724, 0.511],
    [2.368, 1.231, 4.176, 0.526],
    [4.523, 1.682, 4.08, 0.374],
    [5.197, 2.234, 4.357, 0.417],
    [9.537, 2.107, 4.241, 0.596],
    [8.881, 1.18, 5.843, 0.397],
    [8.976, 2.121, 4.697, 0.362],
    [10.452, 1.816, 3.447, 0.586],
    [10.777, 2.19, 0.292, 0.536],
    [-7.913, 1.763, -5.212, 0.569],
    [7.917, 1.911, -5.076, 0.711],
  ] as const) {
    for (let j = 0; j < 3; j++)
      bush(
        [x + cos(j * 2.372) * 0.163, y - 0.119, z + 0.187 * sin(j * 2.45)],
        w,
        22,
        j === 1 ? flowers : scarlet,
      )
    for (let j = 0; j < 9; j++) {
      const p: Point = [x + (r() - 0.5) * 0.861, y + 0.084, z + 0.249 * r()]
      vine(p, 0.356 + r() * w * 1.693, 0.141, true)
      gleam.push([p[0], p[1] + r(), p[2] + 0.233])
    }
  }
  const gems = new T.IcosahedronGeometry(1, 0),
    lit = new T.MeshBasicMaterial({ vertexColors: true })
  for (let j = 0; j < 172; j++) {
    const x = -12.619 + 24.913 * r(),
      z = -5.376 + 12.756 * r(),
      y = height(x, z)
    if (y < 0.16 || y > 1.962 || (x > -2 && x < 8.814) || (x < -5.866 && z > 1 && z < 5.997)) continue
    const base = v(x, y - 0.061, z)
    const tip = base.clone().add(v(r() * 0.177, 0.323 + r() * 0.401, 0.127))
    branch(base.toArray(), tip.toArray(), 0.022)
    tuft(base, 0.317, 13)
    flower(tip, 0.096, 0x70fae8)
    stem.part(gems, tip.toArray(), [0.068, 0.047, 0.061], 0x7df6fa, lit)
  }
  const canopy = leaves.finish(bank, 'Maple leaves', 0.069)
  action(canopy, 'ember', 'Maples')
  const grow = herbs.finish('ember', 'Fireweed')
  const glints = sparks(bank, gleam, [0xff7421, 0xffb042, 0x73f5fc, 0x9abcff], 0.516, 7915)
  const air = new T.Group()
  root.add(air)
  const smoke = drift(air, {
    seed: 535,
    count: 347,
    kind: 'flame',
    speed: 1.353,
    spread: [11.6, 10.727, 6.14],
    size: 0.026,
    colors: [0xff7811, 0xff3c0e, 0xffbe48, 0xffce8a],
  })
  const fall = [-11.071, 10.687].map((x, i) => {
    const group = new T.Group()
    group.position.set(x, 0.156, i === 0 ? 1.713 : 1.309)
    bank.add(group)
    return drift(group, {
      seed: 9172 + i,
      count: 46,
      kind: 'petal',
      spread: [2.733, 5.428, 3.26],
      speed: 0.713,
      size: 0.058,
      colors: scarlet,
    })
  })
  const left = lamp(bank, [-10.866, 4.691, 4.623], 0xff7538, 5.337, 5.341)
  const right = lamp(bank, [10.861, 3.731, 4.729], 0xff8734, 5.972, 5.146)
  return {
    bank,
    hit(key: string) {
      if (key === 'ember') {
        visit.gust(1.72)
        sound.play('leaf')
      }
    },
    draw(t: number) {
      const k = Math.min(1, visit.celebration)
      const power = 0.287 + 0.256 * cos(t * 0.571) + visit.wind
      wind.value = power
      grow(power)
      left.intensity = 4.613 + 0.676 * sin(3.366 * t) + k * 3.717
      right.intensity = 6.761 + 0.713 * cos(3.712 * t) + k * 2.437
      glints(k)
      air.visible = visit.view !== 'workshop'
      smoke(t, visit.wind, k)
      fall.forEach((f) => f(t, visit.wind))
    },
  }
}

export function clearance() {
  const barrier = [
    volume(0.613, 0.821, -0.063, 19.486, 2.53, 11.13),
    volume(0.143, 0.536, -8.177, 12.693, 1.574, 5.823),
    volume(-0.241, 2.013, -7.616, 9.367, 2.617, 2.387),
    volume(0.832, 6.211, -1.277, 5.766, 9.178, 5.624),
    volume(0.832, 12.138, -1.277, 3.429, 5.219, 3.476),
    volume(2.613, 1.143, 7.947, 9.317, 2.913, 4.871),
    volume(1.713, 3.517, 5.417, 8.713, 1.617, 1.317),
    volume(-8.791, 2.694, 2.348, 5.632, 5.416, 2.871),
    volume(-3.946, 2.414, 5.904, 3.757, 4.671, 3.618),
    dome(-5.771, 9.237, 3.929, 2.413),
    ...layout.dragon.spine.map((a) => dome(a[0]!, a[1]!, a[2]!, a[3]! * 1.231)),
    volume(7.336, 4.327, 2.376, 5.131, 5.236, 4.717),
  ]
  const outer = keepOutside(barrier),
    inside = keepOutside(barrier.slice(0, -1))
  return (eye: T.Vector3, aim: T.Vector3, id: string) =>
    (id === 'workshop' ? inside : outer)(eye, aim)
}
