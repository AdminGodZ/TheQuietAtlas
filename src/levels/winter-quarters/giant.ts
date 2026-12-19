import * as T from 'three'
import {
  Craft,
  action,
  panel,
  mat,
  cos,
  sin,
  PI,
  tau,
  v,
  sequence,
  radiance,
  type Point,
} from '../../world/craft'
import {
  cap,
  clumps,
  brass,
  bronze,
  shell,
  iron,
  ink,
  loden,
  jade,
  ivory,
  snow,
  rime,
  icicle,
  light,
  coin,
  rivet,
  wheel,
  symbol,
  glow,
  randColor,
  slope,
} from './atelier'
import { train, rotationAt } from './gearing'
import { Pivot } from '../../world/motion'

export const origin: Point = [-1.76, 4.38, -1.751]
export const lean = 0.235,
  heading = 0.396
const rx = 4.081,
  ry = 4.123,
  rz = 3.791
const hues = [0x46645c, 0x425d55, 0x2d504d, 0x547067, 0x294644, 0x374e49, 0x496461]
const position = (lon: number, lat: number, h = 0): Point => [
  (rx + h) * sin(lon) * cos(lat),
  (ry + h) * sin(lat),
  (rz + h) * cos(lon) * cos(lat),
]
const normal = (lon: number, lat: number) => v(sin(lon) * cos(lat), sin(lat), cos(lon) * cos(lat))

// Each piece of plate has its own curvature, lip and return. The face
// opening and inspection hatches are genuine holes through the casting.
function plate(left: number, right: number, lo: number, hi: number, dist: number, bevel = 0.032) {
  const points: number[] = [],
    triangles: number[] = []
  const n = Math.ceil((right - left) * 11) + 1,
    m = Math.ceil((hi - lo) * 11) + 1
  for (let j = 0; j <= m + 2; j++) {
    for (let i = 0; i <= n + 2; i++) {
      const a = i === 0 || i === n + 2,
        b = j === 0 || j === m + 2
      const u = i === 0 ? 0 : i === n + 2 ? 1 : 0.014 + (0.972 * (i - 1)) / n
      const w = j === 0 ? 0 : j === m + 2 ? 1 : 0.015 + (0.97 * (j - 1)) / m
      const x = left + (right - left) * u,
        y = lo + (hi - lo) * w
      const d = dist - (a || b ? bevel : 0)
      points.push(...position(x, y, d))
      const k = j * (n + 3) + i
      if (i && j) triangles.push(k - n - 4, k - n - 3, k, k - n - 4, k, k - 1)
    }
  }
  return panel(points, triangles)
}
function ribbon(
  c: Craft,
  a: number,
  b: number,
  x: number,
  y: number,
  d: number,
  w: number,
  tint: number,
  m = mat.gold as T.Material,
) {
  const steps = 2 + Math.ceil(Math.hypot(x - a, y - b) * 17)
  c.line(
    Array.from({ length: steps }, (_, i) =>
      position(a + ((x - a) * i) / (steps - 1), b + ((y - b) * i) / (steps - 1), d),
    ),
    w,
    tint,
    m,
    steps,
  )
}
function puck(c: Craft, a: number, b: number, h: number, r: number, tint: number) {
  c.rod(position(a, b, h - 0.12), position(a, b, h), r, tint, mat.gold, r * 0.893, 6)
}
function casting(front: Craft, back: Craft) {
  const rng = sequence(256)
  const lat = [-1.48, -1.038, -0.643, -0.095, 0.12, 0.433, 0.766, 1.09, 1.395, PI / 2]
  const xs = [
    -PI,
    -2.61,
    -2.103,
    -1.674,
    -1.169,
    -0.734,
    -0.373,
    0.017,
    0.357,
    0.686,
    1.112,
    1.532,
    2.048,
    2.62,
    PI,
  ]
  for (let row = 1; row < lat.length; row++) {
    for (let j = 1; j < xs.length; j++) {
      const a = xs[j - 1]!,
        b = xs[j]!,
        lo = lat[row - 1]!,
        hi = lat[row]!
      if (row === 3 && j >= 6 && j <= 9) continue
      const c = (j >= 4 && j <= 11) || lo >= 0.433 ? front : back
      c.part(
        plate(a - 0.002, b + 0.002, lo - 0.003, hi + 0.003, -0.019, 0),
        [0, 0, 0],
        [1, 1, 1],
        0x182626,
        mat.paint,
      )
      const d = 0.05 + rng() * 0.056
      c.part(
        plate(a + 0.005, b - 0.005, lo + 0.005, hi - 0.005, d),
        [0, 0, 0],
        [1, 1, 1],
        randColor(hues, rng),
        shell,
      )
      if (hi < 1.405) {
        for (const lon of [a + 0.038, b - 0.038])
          for (const theta of [lo + 0.024, hi - 0.024]) {
            puck(c, lon, theta, d + 0.028, 0.043, rng() > 0.76 ? bronze : iron)
          }
        if ((j + row * 2) % 4 === 1) {
          ribbon(c, a + 0.024, hi - 0.057, b - 0.024, hi - 0.057, d + 0.016, 0.014, bronze)
          for (let k = 0; k < 5; k++)
            puck(c, a + 0.044 + (k * (b - a - 0.088)) / 4, hi - 0.057, d + 0.049, 0.024, brass)
        }
      }
      if (hi > 0.43 && hi < 1.395 && rng() > 0.17) {
        const angle = a + 0.027 + rng() * 0.113
        const h = rng() * 0.16 + 0.03
        for (let u = angle; u < b; u += 0.041)
          cap(c, position(u, hi - 0.004, d + 0.02), [h + 0.048, h * 0.61, h], 0xc1dbe3)
      }
    }
  }
  // Interrupted ribs sit over the longitudinal joints.
  for (const theta of [-2.11, -1.664, -1.117, 0.701, 1.129, 1.565, 2.627]) {
    const c = theta < -1.674 || theta > 1.55 ? back : front
    ribbon(c, theta, -0.981, theta, 1.198, 0.108, 0.074, 0x33504c, shell)
    ribbon(c, theta - 0.027, -0.921, theta - 0.027, 1.087, 0.126, 0.017, bronze)
    for (let i = 0; i < 8; i++) puck(c, theta, -0.774 + i * 0.245, 0.22, 0.072, i % 2 ? bronze : loden)
  }
  // A raised sealing flange with bolt holes around the entrance.
  for (const lat of [-0.095, -0.643]) {
    ribbon(front, -0.735, lat, 0.686, lat, 0.031, 0.145, iron)
    ribbon(front, -0.735, lat, 0.686, lat, 0.099, 0.112, 0x415653, shell)
    ribbon(front, -0.716, lat + 0.023, 0.675, lat + 0.023, 0.184, 0.024, bronze)
    for (let j = 0; j < 22; j++) puck(front, -0.689 + 0.0618 * j, lat, 0.224, 0.046, bronze)
  }
  for (const theta of [-0.734, 0.686]) {
    ribbon(front, theta, -0.653, theta, -0.084, 0.035, 0.141, 0x1a282a)
    ribbon(front, theta, -0.643, theta, -0.095, 0.123, 0.095, 0x284744, shell)
    for (let j = 0; j < 8; j++) puck(front, theta, -0.608 + 0.069 * j, 0.234, 0.052, bronze)
  }
  const gravity = v(0, -1, 0).applyQuaternion(front.root.parent!.quaternion.clone().invert())
  for (let i = 0; i < 105; i++) {
    const u = -0.73 + 1.428 * rng()
    if (u < -0.56 || u > 0.428 || rng() < 0.58) {
      const point = position(u, -0.118, 0.121)
      const k = 0.039 + rng() * 0.055
      cap(front, point, [k * 1.867, k, k * 1.54], rng() > 0.513 ? 0xd7ebee : 0xb6ccda)
      const drop = k * (1.4 + 6.41 * rng())
      const end = v(...point).addScaledVector(gravity, drop)
      const mid = v(...point).lerp(end, 0.337)
      front.rod(point, mid.toArray(), k * 0.683, 0x96b9b8, rime, k * 0.408, 7)
      front.rod(mid.toArray(), end.toArray(), k * 0.429, 0xc4ecf9, rime, 0.003, 7)
    }
    cap(front, position(u, -0.621, 0.087), [0.151, 0.088, 0.123], 0xabc9d6)
  }
  // Wind-scoured snow cap, with uneven edges around the crown.
  const p: number[] = [],
    tri: number[] = []
  for (let j = 0; j <= 24; j++) {
    for (let i = 0; i <= 122; i++) {
      const a = (tau * i) / 122
      const start = 0.821 + 0.084 * sin(6 * a + 0.9) + 0.067 * sin(a * 17) + 0.031 * cos(31 * a)
      const phi = start + ((PI / 2 - start) * j) / 24
      const r =
        0.089 +
        (0.179 + 0.191 * cos(a * 5 + phi * 6) * cos(phi) + 0.034 * cos(a * 32 - phi * 9) * cos(phi)) *
          slope(j / 2.3)
      p.push(...position(a, phi, r))
      const k = j * 123 + i
      if (j && i) tri.push(k - 124, k - 123, k, k - 124, k, k - 1)
      if (j === 0 && i % 3 === 0) {
        const d = 0.14 + 0.16 * rng()
        cap(front, position(a, phi + 0.034, 0.176), [d, 0.168, d], 0xe0eff1)
      }
    }
  }
  front.part(panel(p, tri), [0, 0, 0], [1, 1, 1], 0xe3f3f7, snow)
  // Broken rime clings to the leading edges rather than covering each
  // entire panel. Wind scours the exposed central faces.
  for (let j = 0; j < 171; j++) {
    const a = (rng() - 0.5) * tau
    const level = [-0.728, -0.171, 0.119, 0.427, 0.731, 0.984][j % 6]!
    const phi = level + 0.078 * (rng() - 0.5)
    if (a > -0.784 && a < 0.757 && level < 0) continue
    const c = (a > -1.673 && a < 1.534) || phi > 0.432 ? front : back
    const d = 0.092 + 0.084 * rng()
    for (let k = 0; k < 19; k++) {
      const u = a + 0.163 * (rng() - 0.5),
        f = phi + 0.112 * (rng() - 0.5)
      const scale = 0.012 + 0.049 * rng() ** 2
      const m = rng() > 0.587 ? rime : snow
      c.part(
        clumps[3]!,
        position(u, f, d + 0.019 * rng()),
        [scale * 1.313, scale * 0.581, scale],
        rng() > 0.4 ? 0x9ac3c8 : 0xa1becf,
        m,
      )
    }
  }
  // A pair of small copper leads emerge at the jaw and curve down into
  // the snow. The polished inner tubes are separated by the outer sheath.
  for (let j = 0; j < 3; j++) {
    const route: Point[] = [
      [0.744 + j * 0.041, -0.059],
      [0.768 + j * 0.043, -0.198],
      [0.823 + j * 0.061, -0.369],
      [0.811 + j * 0.056, -0.483],
      [0.853 + j * 0.038, -0.708],
      [0.996 + j * 0.041, -0.913],
    ].map(([u, f]) => position(u!, f!, 0.153 + 0.038 * j))
    front.line(route, 0.052, j === 1 ? bronze : iron, mat.gold, 35)
    for (const k of [1, 3, 4]) front.ball(route[k]!, [0.071, 0.078, 0.071], brass, mat.gold)
  }
  // Jagged fractures extend out from the eyepieces.
  for (let j = 0; j < 14; j++) {
    const a = rng() * tau
    let x = j % 2 ? 0.287 : -0.336,
      y = 0.228
    let u = x + cos(a) * 0.214,
      v = y + sin(a) * 0.21
    const pts: Point[] = []
    for (let k = 0; k < 6; k++) {
      pts.push(position(u, v, 0.107))
      u += cos(a) * 0.046 + (rng() - 0.5) * 0.117
      v += sin(a) * 0.063 + (rng() - 0.5) * 0.078
      if (v < -0.098 || v > 0.746) break
    }
    if (pts.length > 1) front.line(pts, 0.012 + rng() * 0.012, 0x101a20, mat.paint, pts.length * 2)
  }
}
function mount(c: Craft, label: string, x: number, y: number, d = 0.14) {
  const m = new Craft(c.root, label, position(x, y, d))
  m.root.quaternion.setFromUnitVectors(v(0, 0, 1), normal(x, y))
  return m
}
function port(c: Craft, large: boolean) {
  const h = mount(
    c,
    large ? 'Optical turret' : 'Pilot light',
    large ? 0.243 : -0.356,
    large ? 0.184 : 0.106,
  )
  const k = large ? 1 : 0.628
  h.root.scale.setScalar(k)
  const rng = sequence(857)
  const lit = new T.MeshBasicMaterial()
  coin(h, [0, 0, 0.036], 1.071, iron, shell, 0.254)
  coin(h, [0, 0, 0.077], 1.025, 0x30605b, shell, 0.147)
  h.ring([0, 0, 0.083], 0.924, 0.047, bronze)
  coin(h, [0, 0, 0.128], 0.827, ink, mat.gold, 0.11)
  h.ring([0, 0, 0.137], 0.794, 0.036, brass)
  h.ring([0, 0, 0.172], 0.64, 0.079, bronze)
  for (let j = 0; j < 16; j++) {
    const a = (tau * j) / 16
    rivet(h, [cos(a) * 0.922, sin(a) * 0.922, 0.135], 0.046, j % 2 ? brass : iron)
    h.box([0.702 * cos(a), 0.702 * sin(a), 0.16], [0.083, 0.014, 0.026], ivory, mat.gold, [0, 0, a])
  }
  h.ring([0, 0, 0.207], 0.546, 0.046, 0xb35b22)
  coin(h, [0, 0, 0.218], 0.502, 0xffffff, lit, 0.056)
  h.ring([0, 0, 0.233], 0.478, 0.019, 0xe87621, mat.gold)
  const aperture = new Craft(h.root, 'Iris')
  const blades: T.Group[] = []
  if (large) {
    for (let j = 0; j < 11; j++) {
      const a = (tau * j) / 11
      const pin = new Craft(aperture.root, 'Shutter pivot', [
        0.514 * cos(a),
        0.514 * sin(a),
        0.243 + 0.0007 * j,
      ])
      pin.root.rotation.z = a
      const leaf = new Craft(pin.root, 'Leaf')
      const fan = new T.Shape()
      fan.moveTo(0, -0.094)
      fan.quadraticCurveTo(-0.428, -0.289, -0.519, 0.017)
      fan.quadraticCurveTo(-0.156, 0.002, -0.012, 0.173)
      fan.lineTo(0.049, 0.112)
      fan.closePath()
      leaf.part(new T.ShapeGeometry(fan, 9), [0, 0, 0], [1, 1, 1], j % 2 ? 0x344349 : 0x293236, shell)
      blades.push(leaf.build())
      pin.build()
    }
    coin(h, [0, 0, 0.268], 0.298, ink, mat.gold, 0.024)
    h.ball([0, 0, 0.269], [0.268, 0.268, 0.082], 0x051218, mat.gold)
    h.ball([-0.07, 0.066, 0.336], [0.038, 0.026, 0.018], 0x9fc1d1, mat.glow)
    h.ring([0, 0, 0.288], 0.284, 0.016, bronze)
  } else {
    h.ball([0, 0, 0.216], [0.416, 0.416, 0.16], 0xffffff, lit)
    for (const s of [-1, 1]) {
      h.line(
        [
          [s * 0.221, -0.433, 0.207],
          [s * 0.221, -0.311, 0.379],
          [s * 0.221, 0, 0.412],
          [s * 0.221, 0.311, 0.379],
          [s * 0.221, 0.433, 0.207],
        ],
        0.016,
        bronze,
        mat.gold,
        12,
      )
    }
  }
  aperture.build()
  for (let i = 0; i < 22; i++) {
    const a = 0.821 + rng() * 1.576
    const d = 0.024 + rng() * 0.131
    cap(h, [0.995 * cos(a), 0.984 * sin(a), 0.093], [d * 1.48, d, d], 0xc5d9e4)
  }
  const flare = radiance(h.root, [0, 0, 0.409], large ? 2.51 : 4.26, 0xff851c, large ? 0.524 : 1.616)
  const bulb = light(h.root, [0, 0, 0.655], 1.2, 3.68, 0xff8b22)
  action(h.build(), large ? 'eye' : 'pilot', large ? 'Iris' : 'Pilot lamp')
  return { blades, lit, flare, bulb }
}

function engine(base: Craft) {
  const c = mount(base, 'Escapement housing', 1.268, 0.076, 0.043)
  c.root.rotation.y -= 0.203
  coin(c, [0, 0, 0.224], 1.392, iron, shell, 0.498)
  coin(c, [0, 0, 0.249], 1.271, ink, mat.paint, 0.102)
  c.ring([0, 0, 0.211], 1.326, 0.149, jade, shell)
  c.ring([0, 0, 0.316], 1.248, 0.031, brass)
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    rivet(c, [1.35 * cos(a), 1.35 * sin(a), 0.342], 0.057, i % 2 ? bronze : iron)
  }
  const drums: T.Group[] = []
  for (const { x, y, teeth } of train) {
    const d = new Craft(c.root, 'Escapement', [x, y, 0.348])
    wheel(d, teeth)
    drums.push(action(d.build(), 'flywheel', 'Brass wheel'))
  }
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10
    const x = 1.195 * cos(a),
      y = 1.195 * sin(a)
    c.rod([x, y, 0.25], [x, y, 0.401], 0.052, bronze)
  }
  // Oil-pressure indicator, compound pipes and a pegged bearing plate.
  const gauge = new Craft(c.root, 'Governor', [0.611, -0.593, 0.359])
  coin(gauge, [0, 0, 0.028], 0.293, bronze, mat.gold, 0.126)
  coin(gauge, [0, 0, 0.06], 0.251, ivory, mat.paint)
  gauge.ring([0, 0, 0.061], 0.264, 0.023, brass)
  for (let j = 0; j <= 14; j++) {
    const a = (j / 14 - 0.5) * 1.36 * PI
    const d = j % 2 ? 0.179 : 0.153
    gauge.rod(
      [d * sin(a), d * cos(a), 0.073],
      [0.221 * sin(a), 0.221 * cos(a), 0.073],
      0.008,
      j < 12 ? iron : 0x9a150e,
      mat.paint,
    )
  }
  const needle = new Craft(gauge.root, 'Needle', [0, 0, 0.085])
  needle.rod([0, -0.056, 0], [0, 0.192, 0], 0.019, 0xb13b1e, mat.paint, 0.005)
  rivet(needle, [0, 0, 0.012], 0.033)
  needle.build()
  action(gauge.build(), 'dial', 'Governor dial')
  for (let i = 0; i < 3; i++) {
    const y = -0.974 - i * 0.072
    c.line(
      [
        [0.624, -0.66, 0.314],
        [0.337, y + 0.063, 0.299],
        [0.024, y, 0.298],
        [-0.419, y + 0.066, 0.296],
        [-0.836, -0.667, 0.278],
      ],
      0.021,
      i === 1 ? iron : bronze,
      mat.gold,
    )
  }
  const cover = new Craft(c.root, 'Inspection hatch', [-1.341, 0, 0.572])
  coin(cover, [1.341, 0, 0], 1.236, 0x305352, shell, 0.058)
  cover.ring([1.341, 0, 0.054], 1.131, 0.083, bronze)
  const ring = mount(base, 'Service coupling', 1.632, 0.521)
  ring.rod([0, 0, -0.078], [0, 0, 0.264], 0.242, iron)
  ring.ring([0, 0, 0.221], 0.212, 0.075, brass)
  ring.build()
  for (let i = 0; i < 5; i++) {
    cover.box(
      [1.357, (i - 2) * 0.288, 0.03],
      [1.656 - 0.071 * Math.abs(i - 2), 0.169, 0.061],
      ink,
      mat.gold,
    )
    cover.box(
      [1.352, (i - 2) * 0.288 + 0.063, 0.074],
      [1.79 - 0.071 * Math.abs(i - 2), 0.067, 0.148],
      0x395956,
      shell,
      [-0.176, 0, 0],
    )
  }
  for (let j = 0; j < 9; j++) {
    const a = (tau * j) / 9
    rivet(cover, [1.341 + 0.997 * cos(a), 0.997 * sin(a), 0.049], 0.047)
  }
  for (const sign of [-1, 1]) cover.rod([0, 0.65 * sign, 0], [0, 0.38 * sign, 0], 0.102, bronze)
  action(cover.build(), 'gear', 'Gear cover')
  for (let j = 0; j < 8; j++) {
    const a = 0.266 + j * 0.319
    cap(c, [1.381 * cos(a), 1.36 * sin(a), 0.148], [0.298, 0.138, 0.255])
    if (j % 2) icicle(c, [1.439 * cos(a), 1.449 * sin(a), 0.368], 0.197 + 0.037 * j, 0.046)
  }
  action(c.build(), 'gear', 'Clockwork')
  return { drums, cover: cover.root, needle: needle.root }
}

export function giant(parent: T.Group) {
  const skull = new Craft(parent, 'The cartographer', origin)
  skull.root.rotation.set(-0.056, heading, lean, 'YXZ')
  const front = new Craft(skull.root, 'Hinged faceplate'),
    back = new Craft(skull.root, 'Cranial vault')
  casting(front, back)
  const pupil = port(front, true),
    pilot = port(front, false)
  const engineRoom = engine(front)
  const cheek = mount(front, 'Cheek vents', -0.973, -0.304, 0.118)
  cheek.box([0, 0, 0.007], [0.718, 1.461, 0.099], 0x283f40, shell, [0, 0, 0], true)
  for (let j = 0; j < 8; j++) {
    cheek.box([0, 0.533 - j * 0.152, 0.052], [0.549, 0.077, 0.036], ink, mat.paint)
    cheek.box([0, 0.571 - j * 0.152, 0.092], [0.566, 0.037, 0.109], bronze, shell, [-0.298, 0, 0])
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) rivet(cheek, [0.284 * s, 0.629 * t, 0.082], 0.046)
  cheek.build()
  const seal = mount(front, 'Identification plate', 0.599, 0.465)
  seal.box([0, 0, 0.029], [0.69, 0.307, 0.062], bronze, mat.gold)
  seal.box([0, 0, 0.068], [0.652, 0.265, 0.029], 0x243938, shell)
  for (let j = -1; j <= 1; j++) seal.box([j * 0.108, 0, 0.093], [0.039, 0.171, 0.015], brass, mat.gold)
  for (const s of [-1, 1]) rivet(seal, [s * 0.259, 0, 0.089], 0.033)
  seal.build()
  const crest = mount(front, 'Surveyors’ mark', -0.021, 0.566)
  coin(crest, [0, 0, 0], 0.279, bronze, mat.gold, 0.119)
  crest.ring([0, 0, 0.028], 0.233, 0.018, brass)
  symbol(crest, 3, [0, 0, 0.049], 0.147, brass)
  crest.build()
  const plate = mount(back, 'Exhaust baffle', -2.808, 0.041)
  coin(plate, [0, 0, 0.152], 1.355, iron, shell, 0.453)
  plate.ring([0, 0, 0.172], 1.232, 0.089, bronze)
  coin(plate, [0, 0, 0.177], 1.126, 0x101723, mat.paint)
  for (let j = -6; j <= 6; j++) {
    plate.box(
      [0, j * 0.165, 0.243],
      [2 * Math.sqrt(1.12 ** 2 - (j * 0.165) ** 2), 0.047, 0.166],
      0x3f665c,
      shell,
      [-0.21, 0, 0],
    )
  }
  for (let j = 0; j < 16; j++) {
    const a = (tau * j) / 16
    rivet(plate, [1.227 * cos(a), 1.227 * sin(a), 0.243], 0.056)
  }
  action(plate.build(), 'gear', 'Exhaust')
  const west = mount(back, 'Broken receiver', -1.686, 0.004)
  for (let i = 0; i < 4; i++)
    coin(west, [0, 0, i * 0.191], 1.136 - i * 0.069, i % 2 ? iron : loden, shell, 0.232)
  west.ring([0, 0, 0.577], 0.716, 0.051, bronze)
  for (let j = 0; j < 10; j++) {
    const a = (tau * j) / 10
    rivet(west, [0.798 * cos(a), 0.798 * sin(a), 0.586], 0.069)
  }
  west.build()
  action(back.build(), 'refuge', 'Hollow head')
  action(front.build(), 'refuge', 'Faceplate')
  skull.build()
  const iris = new Pivot(0, 8, 53, 0.996, 0)
  const hatch = new Pivot(0, 8, 34, 1.956, 0)
  const shaft = new Pivot(0, 1.421, 0, 10000)
  return {
    root: skull.root,
    mask: front.root,
    vault: back.root,
    iris,
    hatch,
    shaft,
    draw(pilotOn: boolean, t: number) {
      engineRoom.needle.rotation.z = 1.916 - Math.min(3.89, Math.abs(shaft.velocity) * 0.811)
      for (const blade of pupil.blades) blade.rotation.z = 0.713 - iris.angle * 0.694
      pupil.lit.color.set(0xff7714).multiplyScalar(3.29)
      pupil.flare.material.opacity = (1 - 0.96 * iris.angle) * (0.279 + 0.033 * cos(2.54 * t))
      pupil.bulb.intensity = (1 - iris.angle) * 2.051
      pilot.lit.color.copy(glow).multiplyScalar(pilotOn ? 0.911 + 0.039 * sin(3.878 * t) : 0.024)
      pilot.flare.visible = pilotOn
      pilot.bulb.intensity = pilotOn ? 3.814 : 0
      engineRoom.cover.rotation.y = -hatch.angle
      engineRoom.drums.forEach((wheel, i) => {
        wheel.rotation.z = rotationAt(i, shaft.angle)
      })
    },
  }
}
