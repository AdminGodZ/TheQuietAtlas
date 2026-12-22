import { kingfisher } from './kingfisher'
import { celestialGlobe } from './globe'
import * as T from 'three'
import { paper } from './materials'
import {
  action,
  panel,
  brass,
  cos,
  Craft,
  iron,
  mat,
  oak,
  PI,
  radiance,
  sequence,
  sin,
  tau,
  type Point,
} from './craft'
import { boat, lamp } from './boats'
import { flower, garden, maple } from './garden'

const flat: Point = [PI / 2, 0, 0]
const y = (height: number): Point => [0, height, 0]
const gold = 0xe9ab57
const enamel = 0x146375
const walnut = 0x532c23

// A row of round-headed lights with brass fanlights. Build the reveal, bars
// and capitals together so the whole gallery only needs one draw per finish.
function gallery(
  h: Craft,
  radius: number,
  bottom: number,
  height: number,
  bays: number,
  entrance = false,
) {
  const width = radius * Math.tan(PI / bays)
  const arch = width * 0.72
  const spring = bottom + height - arch - 0.19
  const sill = bottom + 0.23
  const stone = 0xc78850
  const contour = new T.Shape()
  contour.moveTo(-arch, 0)
  contour.lineTo(arch, 0)
  contour.absarc(0, spring - sill, arch, 0, PI, false)
  contour.closePath()
  const pane = new T.ShapeGeometry(contour)
  const windows = paper()
  const petals = flower()
  const foliage = new T.IcosahedronGeometry(1)
  const rand = sequence(6131)
  h.rod(y(bottom), y(bottom + height), radius, walnut, mat.wood, radius, 64)
  for (let i = 0; i < bays; i++) {
    const t = (tau * i) / bays
    const pos = (x: number, level: number, depth = 0): Point => [
      (radius + depth) * sin(t) + x * cos(t),
      level,
      (radius + depth) * cos(t) - x * sin(t),
    ]
    const rot: Point = [0, t, 0]
    h.rod(pos(width, bottom), pos(width, bottom + height), 0.079, stone, mat.paint, 0.063, 8)
    for (const level of [sill - 0.07, spring, bottom + height - 0.1])
      h.box(pos(width, level), [0.213, 0.084, 0.244], brass, mat.gold, rot)
    if (i === 0 && entrance) continue
    h.part(pane, pos(0, sill, 0.074), [1, 1, 1], i % 3 === 0 ? 0xffbd99 : 0xffedcd, windows, rot)
    h.ring(pos(0, spring, 0.095), arch, 0.05, gold, mat.gold, rot, PI)
    for (const s of [-1, 1]) {
      h.box(
        pos(s * arch, (spring + sill) / 2, 0.095),
        [0.082, spring - sill, 0.135],
        gold,
        mat.gold,
        rot,
      )
      h.box(
        pos(s * arch * 0.4, (spring + sill) / 2, 0.1),
        [0.031, spring - sill, 0.041],
        walnut,
        mat.wood,
        rot,
      )
    }
    for (let k = 0; k < 4; k++)
      h.box(
        pos(0, spring - (k * (spring - sill)) / 4, 0.107),
        [2 * arch, 0.039, 0.04],
        walnut,
        mat.wood,
        rot,
      )
    for (let k = 1; k < 6; k++) {
      const a = (k * PI) / 6
      h.rod(pos(0, spring, 0.1), pos(arch * cos(a), spring + arch * sin(a), 0.1), 0.015, walnut)
    }
    h.box(pos(0, sill, 0.07), [width * 1.81, 0.104, 0.308], enamel, mat.gold, rot)
    if (height > 2 && i % 3 !== 1) {
      h.box(pos(0, sill + 0.041, 0.202), [width * 1.63, 0.176, 0.174], walnut, mat.wood, rot)
      h.box(pos(0, sill + 0.111, 0.2), [width * 1.71, 0.037, 0.215], gold, mat.gold, rot)
      for (let k = 0; k < 31; k++) {
        const x = width * 1.62 * (rand() - 0.5),
          level = sill + 0.141 + 0.088 * rand()
        h.part(
          foliage,
          pos(x, level, 0.27),
          [0.071, 0.059, 0.082],
          k % 2 ? 0x529864 : 0x24512e,
          mat.leaf,
        )
        h.part(
          petals,
          pos(x, level + 0.073, 0.283 + rand() * 0.055),
          [0.058, 0.06, 0.058],
          k % 3 === 0 ? 0xffdfad : 0xff5066,
          mat.blossom,
          [rand() * 0.98 + 0.69, t, rand()],
        )
      }
    }
    if (i % 2 === 1) radiance(h.root, pos(0, (spring + sill) / 2, 0.2), width * 3.4, 0xff8717, 0.66)
  }
}

// Overlapping, staggered courses of glazed tiles follow the curve of the roof.
function cupola(h: Craft, eaves: number, radius: number, rise: number) {
  const random = sequence(521)
  const tile = panel(
    [
      -0.5, 0, -0.5, 0.5, 0, -0.5, 0.52, 0, 0.24, 0.32, 0.02, 0.456, 0, 0.052, 0.54, -0.32, 0.02,
      0.456, -0.52, 0, 0.24, 0, 0.08, 0,
    ],
    [7, 1, 0, 7, 2, 1, 7, 3, 2, 7, 4, 3, 7, 5, 4, 7, 6, 5, 7, 0, 6],
  )
  const bands = 8
  const profile = (u: number) => {
    const a = 0.13 + 1.18 * u
    return { r: radius * cos(a), level: eaves + rise * (sin(a) - 0.129) }
  }
  h.rod(y(eaves - 0.196), y(eaves), radius * 0.91, walnut, mat.wood, radius, 52)
  h.ring(y(eaves - 0.152), radius * 0.946, 0.044, brass, mat.gold, flat)
  h.ring(y(eaves), radius, 0.061, gold, mat.gold, flat)
  for (let k = 0; k < bands; k++) {
    const lower = profile(k / bands),
      upper = profile((k + 1) / bands)
    h.rod(y(lower.level), y(upper.level), lower.r, enamel, mat.gold, upper.r, 56)
    const length = Math.hypot(lower.r - upper.r, upper.level - lower.level)
    const tilt = Math.atan2(upper.level - lower.level, lower.r - upper.r)
    const count = Math.round((48 * lower.r) / radius)
    for (let i = 0; i < count; i++) {
      const a = (tau * (i + 0.5 * (k % 2))) / count
      const r = (lower.r + upper.r) / 2 + 0.016
      const color = new T.Color(enamel).lerp(new T.Color(0x42b6b6), random() * 0.59)
      h.part(
        tile,
        [r * sin(a), (upper.level + lower.level) / 2 + 0.027, r * cos(a)],
        [(tau * lower.r) / count, 0.56, length * 1.22],
        color,
        mat.gold,
        new T.Quaternion().setFromEuler(new T.Euler(tilt, a, 0, 'YXZ')),
      )
    }
  }
  for (let i = 0; i < 12; i++) {
    const t = (tau * (i + 0.5)) / 12
    h.line(
      Array.from({ length: 9 }, (_, j) => {
        const { r, level } = profile(j / 8)
        return [(r + 0.065) * sin(t), level + 0.074, (r + 0.065) * cos(t)]
      }),
      0.036,
      gold,
      mat.gold,
    )
    h.ball([radius * sin(t), eaves + 0.08, radius * cos(t)], [0.096, 0.15, 0.096], gold, mat.gold)
  }
}

function portal(h: Craft) {
  const face = 2.68
  h.box([0, 2.23, 2.372], [1.471, 2.39, 0.57], walnut, mat.wood)
  for (const s of [-1, 1]) {
    h.box([s * 0.309, 1.989, face], [0.59, 1.794, 0.115], 0x174253, mat.gold)
    h.rod([s * 0.696, 1.05, face], [s * 0.696, 3.37, face], 0.108, brass, mat.gold, 0.094, 10)
    for (const level of [1.182, 2.791, 3.302])
      h.box([s * 0.692, level, face], [0.268, 0.104, 0.27], gold, mat.gold)
    for (const x of [0.062, 0.551])
      h.box([x * s, 2.03, face + 0.067], [0.033, 1.61, 0.042], gold, mat.gold)
    for (const level of [1.243, 1.81, 2.738])
      h.box([s * 0.309, level, face + 0.067], [0.525, 0.034, 0.045], gold, mat.gold)
    h.ball([0.142 * s, 1.94, face + 0.104], [0.05, 0.052, 0.058], gold, mat.gold)
    h.rod([0, 3.847, face + 0.09], [s * 0.97, 3.188, face + 0.09], 0.073, gold)
    h.box([s * 0.464, 3.521, 2.41], [1.245, 0.122, 0.866], enamel, mat.gold, [0, 0, -s * 0.602])
  }
  // A clock at the apex of the gable, above the paired doors.
  h.rod([0, 3.137, 2.529], [0, 3.137, 2.81], 0.483, walnut, mat.wood, 0.464, 32)
  h.rod([0, 3.137, 2.809], [0, 3.137, 2.827], 0.398, 0xffcf69, mat.glow, 0.398, 32)
  h.ring([0, 3.137, 2.83], 0.424, 0.043, gold)
  for (let i = 0; i < 12; i++) {
    const t = (i * tau) / 12
    h.rod(
      [0.308 * sin(t), 3.137 + 0.308 * cos(t), 2.846],
      [0.37 * sin(t), 3.137 + 0.37 * cos(t), 2.846],
      0.021,
      iron,
    )
  }
  h.rod([0, 3.137, 2.85], [0.195, 3.345, 2.85], 0.022, iron)
  h.rod([0, 3.137, 2.85], [-0.18, 3.198, 2.85], 0.025, iron)
  h.ring([0, 2.32, 2.78], 0.206, 0.028, gold)
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2
    h.rod(
      [0, 2.32, 2.79],
      [0.246 * sin(a), 2.32 + 0.246 * cos(a), 2.79],
      0.079,
      0xffd572,
      mat.glow,
      0.001,
      6,
    )
  }
}

function tower(parent: T.Group) {
  const h = new Craft(parent, 'West tower', [-3.56, 0, -0.95])
  h.rod(y(0.2), y(1.18), 1.258, 0x625655, mat.stone, 1.132, 18)
  gallery(h, 1.02, 1.13, 2.14, 9)
  h.rod(y(3.21), y(3.48), 1.13, enamel, mat.gold, 1.39, 36)
  for (const level of [3.48, 3.62, 4.02]) h.ring(y(level), 1.34, 0.037, gold, mat.gold, flat)
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24
    h.rod([sin(a) * 1.34, 3.48, cos(a) * 1.34], [sin(a) * 1.34, 4.03, cos(a) * 1.34], 0.029, brass)
  }
  h.rod(y(3.46), y(4.58), 0.29, brass, mat.gold, 0.122)
  h.ball(y(4.58), [0.269, 0.269, 0.269], brass, mat.gold)
  const scope = new Craft(h.root, 'Telescope', [0, 4.59, 0])
  scope.root.rotation.set(-0.51, -1.91, 0, 'YXZ')
  const axis = (z: number): Point => [0, 0, z]
  scope.rod(axis(-0.924), axis(1.75), 0.157, 0x184054, mat.gold, 0.37, 24)
  for (const z of [-0.942, -0.669, 0.04, 0.607, 1.368, 1.729]) {
    const r = 0.27 + 0.081 * z
    scope.rod(axis(z - 0.072), axis(z + 0.076), r, gold, mat.gold, r, 24)
    scope.ring(axis(z + 0.074), r, 0.025, brass)
  }
  scope.rod(axis(1.804), axis(1.823), 0.349, 0x16213b, mat.gold, 0.346, 24)
  scope.rod(axis(-1.21), axis(-0.96), 0.108, brass)
  h.build()
  return action(scope.build(), 'telescope', 'Tilt the telescope')
}

// A circular reading room with a verdigris dome, surrounded by a stone terrace.
export function observatory(parent: T.Group) {
  const h = new Craft(parent, 'Tide observatory', [-0.58, 0, -0.2])
  const random = sequence(845)
  const earth = 0x47322b
  h.rod(y(-0.27), y(1.04), 3.32, 0x515249, mat.stone, 2.93, 36)
  for (let k = 0; k < 3; k++) {
    const n = 36 + k * 3
    for (let j = 0; j < n; j++) {
      const a = (tau * (j + 0.5 * (k % 2))) / n
      const r = 3.28 - 0.12 * k
      h.box(
        [r * sin(a), 0.245 + k * 0.32, r * cos(a)],
        [((r * tau) / n) * 0.984, 0.33, 0.44],
        k % 2 ? 0x6d6a56 : 0x777564,
        mat.stone,
        [0, a, 0],
        true,
      )
    }
  }
  gallery(h, 2.27, 1.06, 2.37, 14, true)
  for (const height of [1.12, 1.26, 3.282]) h.ring(y(height), 2.374, 0.068, brass, mat.gold, flat)
  cupola(h, 3.54, 2.798, 1.48)
  portal(h)
  gallery(h, 1.05, 4.56, 0.831, 10)
  h.rod(y(5.26), y(5.421), 1.191, enamel, mat.gold, 1.298, 48)
  for (const height of [5.304, 5.416]) h.ring(y(height), 1.279, 0.04, gold, mat.gold, flat)
  const spin = celestialGlobe(h.root)
  const scope = tower(parent)
  // Low timber landing and path lights.
  for (let j = 0; j < 6; j++) {
    h.box(
      [0, 0.4 + j * 0.125, 4.27 - j * 0.28],
      [1.935, 0.174, 0.352],
      0x807769,
      mat.stone,
      [0, 0, 0],
      true,
    )
  }
  for (let i = 0; i < 18; i++) {
    h.box(
      [(i - 8.5) * 0.214, 0.269, 4.73],
      [1.12, 0.146, 0.203],
      oak,
      mat.wood,
      [0, PI / 2, 0],
      true,
    )
  }
  for (const s of [-1, 1]) {
    h.line(
      [
        [s * 1.67, 0.677, 4.88],
        [s * 1.38, 0.56, 4.49],
        [s * 1.12, 1.02, 3.959],
        [s * 1.12, 1.032, 3.48],
        [s * 1.12, 1.35, 3.038],
      ],
      0.029,
      0xb6905c,
      mat.wood,
    )
    for (const k of [0, 3, 6]) {
      const l = lamp(h.root, 0, 0)
      l.root.position.set(
        s * (k === 0 ? 1.67 : 1.12),
        k === 0 ? 0.352 : 0.45 + (k - 1) * 0.118,
        4.88 - 0.307 * k,
      )
      l.root.scale.setScalar(0.674)
      l.pane.emissive.set(0xff9821)
      l.pane.emissiveIntensity = 1.82
      l.aura.material.opacity = 0.92
      l.root.userData.action = 'torch'
    }
    for (const z of [4.21, 5.16])
      h.rod([s * 1.821, -0.2, z], [s * 1.821, 0.634, z], 0.07, earth, mat.wood)
  }
  // Additional rocks and shrubs fill the retaining wall at the waterline.
  const rock = new T.DodecahedronGeometry(1, 1)
  for (let i = 0; i < 155; i++) {
    const t = (random() - 0.5) * tau
    if (Math.abs(t) < 0.53 || Math.abs(t + 0.923) < 0.17) continue
    const r = 3.05 + random() * 0.88
    const a = random() * 0.57 + 0.13
    h.part(
      rock,
      [sin(t) * r, 0.18 + random() * 0.16, cos(t) * r],
      [a * 1.17, a * 1.36, a],
      i % 2 ? 0x425634 : 0x53615a,
      mat.stone,
      [random(), t, random()],
    )
  }
  h.build()
  garden(parent, true).scale.x = -1
  const blossom = maple(parent, true)
  blossom.scale.set(-0.762, 1.127, 0.84)
  blossom.position.set(1.71, 0, -1.2)
  const skiff = boat(parent)
  const focus = new T.PointLight(0xffab57, 8, 6)
  focus.position.set(-1.85, 6.91, 2.11)
  parent.add(focus)
  const steps = new T.PointLight(0xff9437, 3.2, 4.3)
  steps.position.set(-0.58, 1.88, 3.29)
  parent.add(steps)
  return { spin, scope, skiff, blossom, ...flume(parent) }
}

// A small flume along the left bank. Each thread follows a ballistic path into the lake.
function flume(parent: T.Group) {
  const source = new Craft(parent, 'Spring', [-0.58, 0, -0.2])
  source.root.rotation.y = -0.923
  source.box([0, 1.05, 3.347], [0.82, 0.19, 1.69], 0x575848, mat.stone)
  for (const s of [-1, 1])
    source.box([s * 0.39, 1.13, 3.35], [0.1, 0.28, 1.77], 0x776955, mat.stone)
  source.box([0, 1.153, 3.381], [0.7, 0.03, 1.62], 0x415c5b, mat.slate)
  source.build()
  const bird = kingfisher(source.root)
  const seed = sequence(648)
  const ribbons = new T.InstancedMesh(
    new T.SphereGeometry(1, 5, 4),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      opacity: 0.528,
      blending: T.AdditiveBlending,
    }),
    235,
  )
  const drops = Array.from({ length: ribbons.count }, (_, i) => {
    ribbons.setColorAt(i, new T.Color(i % 3 ? 0x94b9c7 : 0xd2f4fc))
    return {
      u: seed(),
      x: (seed() - 0.5) * 0.67,
      speed: 1.55 + seed() * 0.5,
      k: 0.013 + seed() * 0.021,
    }
  })
  ribbons.frustumCulled = false
  ribbons.raycast = () => {}
  source.root.add(ribbons)
  const drop = new T.Object3D()
  const ripples = Array.from({ length: 3 }, () => {
    const ring = new T.Mesh(
      new T.RingGeometry(0.971, 1, 48),
      new T.MeshBasicMaterial({ color: 0x9ddeff, transparent: true, depthWrite: false }),
    )
    source.root.add(ring)
    ring.position.set(0, 0.018, 4.73)
    ring.rotation.x = -PI / 2
    return ring
  })
  function flow(t: number) {
    drops.forEach(({ u, x, speed, k }, i) => {
      const f = (t * speed + u) % 1
      if (i < 189) {
        drop.position.set(x, 1.15 - 1.169 * f * f, 4.162 + (0.55 + k * 2) * f)
        drop.rotation.x = Math.atan2(0.57, -2.34 * f)
        drop.scale.set(k, 0.122 + f * 0.108, k)
      } else {
        drop.position.set(x * 1.44, 0.041 + f * (1 - f) * 0.58, 4.72 + f * 0.62 * sin(i))
        drop.scale.setScalar(k)
      }
      drop.updateMatrix()
      ribbons.setMatrixAt(i, drop.matrix)
    })
    ribbons.instanceMatrix.needsUpdate = true
    ripples.forEach((ring, i) => {
      const u = (i / 3 + t * 0.54) % 1
      ring.scale.set(0.26 + u, 0.18 + u * 0.72, 1)
      ring.material.opacity = 0.3 * (1 - u)
    })
  }
  return { flow, bird }
}
