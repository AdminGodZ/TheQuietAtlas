import * as T from 'three'
import { action, Craft, panel, sequence, cos, sin, tau, PI, v, mat, type Point } from '../../world/craft'
import { feather, ivory, ink } from './atelier'
const crest = new T.SphereGeometry(1, 30, 18)
const barb = panel(
  [-0.52, 0.04, 0, 0, 0.14, 0.17, 0.54, 0.034, 0, 0.39, 0.023, 0.79, 0, -0.136, 1, -0.37, 0.014, 0.74],
  [0, 1, 5, 5, 1, 4, 1, 3, 4, 1, 2, 3],
)
barb.setAttribute(
  'color',
  new T.Float32BufferAttribute(
    [
      0.32, 0.26, 0.23, 0.61, 0.53, 0.43, 0.41, 0.39, 0.31, 1, 0.96, 0.87, 1.23, 1.16, 1.05, 0.85, 0.78,
      0.76,
    ],
    3,
  ),
)
const aim = v(0, 0, 1)
function plumage(
  h: Craft,
  p: Point,
  r: Point,
  dark: number,
  light: number,
  n: number,
  len: number,
  random: () => number,
) {
  const shade = new T.Color(),
    straw = new T.Color(light)
  h.part(crest, p, r, dark, feather)
  const q = new T.Quaternion(),
    u = v(),
    down = v(),
    point = v(),
    right = v(),
    normal = v()
  const matrix = new T.Matrix4()
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996,
      lat = (2 * i) / n - 1,
      s = Math.sqrt(Math.max(0.00001, 1 - lat * lat))
    u.set(s * sin(a), lat, s * cos(a))
    normal.set(u.x / r[0], u.y / r[1], u.z / r[2]).normalize()
    point.set(p[0] + r[0] * u.x, p[1] + r[1] * u.y, p[2] + r[2] * u.z)
    down.set(0.15 * (random() - 0.5), -1, -0.348)
    down.addScaledVector(normal, 0.35 - down.dot(normal)).normalize()
    right.crossVectors(normal, down).normalize()
    q.setFromRotationMatrix(matrix.makeBasis(right, normal.crossVectors(down, right), down))
    const k = len * (0.675 + 0.64 * random())
    shade
      .set(dark)
      .lerp(straw, random() ** 2 * (1 - lat * 0.12))
      .multiplyScalar(0.736 + 0.52 * random())
    h.part(barb, point.toArray(), [0.738 * k, k, k], shade, feather, q)
  }
}
function owl(root: T.Group, position: Point, k: number, yaw: number, old: boolean, seed: number) {
  const random = sequence(seed)
  const owl = new Craft(root, old ? 'Tawny owl' : 'Owlet', position)
  owl.root.scale.setScalar(k)
  owl.root.rotation.y = yaw
  const back = old ? 0x6f4932 : seed % 2 ? 0x887a6c : 0x9e8d73
  const rim = old ? 0x553429 : 0x907660
  const breast = old ? 0xf3ca8a : 0xfff2d6
  const body = new Craft(owl.root, 'Breast')
  const head = new Craft(owl.root, 'Facial disc', [0, old ? 0.788 : 0.746, 0.056])
  const wings: T.Group[] = [],
    eyes: T.Group[] = [],
    tufts: T.Group[] = []
  plumage(body, [0, 0.445, -0.039], [0.363, 0.427, 0.306], back, 0xd5aa69, 611, 0.092, random)
  plumage(body, [0, 0.393, 0.124], [0.298, 0.319, 0.206], breast, 0xfff7df, 612, 0.071, random)
  for (let i = 0; i < 47; i++) {
    const a = i * 2.48,
      t = Math.sqrt(random()),
      x = cos(a) * 0.247 * t,
      y = sin(a) * 0.234 * t
    const z = 0.124 + 0.206 * Math.sqrt(1 - (x / 0.298) ** 2 - (y / 0.319) ** 2)
    body.part(
      barb,
      [x, 0.394 + y, z + 0.011],
      [0.035, 0.031, 0.048 + random() * 0.037],
      i % 5 ? 0xb08151 : 0x533529,
      feather,
      [PI / 2 - 0.153, 0, 0],
    )
  }
  for (let i = -2; i <= 2; i++)
    body.ball([i * 0.057, 0.236, -0.318], [0.059, 0.039, 0.224], i % 2 ? 0x533a2e : 0xb47f51, feather, [
      -0.49,
      i * 0.103,
      0,
    ])
  plumage(head, [0, 0.032, 0], [0.39, 0.329, 0.318], back, 0xf4d9a1, 976, 0.066, random)
  for (const s of [-1, 1]) {
    const footX = 0.143 * s
    owl.rod([footX, 0.226, 0], [footX, 0.073, 0.126], 0.041, 0xa56f37, feather)
    for (let i = -1; i < 2; i++) {
      const x = footX + i * 0.049
      owl.rod([footX, 0.062, 0.123], [x, 0.035, 0.242], 0.025, 0xab712e, mat.paint, 0.019, 7)
      owl.rod([x, 0.036, 0.237], [x, 0.008, 0.279], 0.018, ink, mat.paint, 0.006, 6)
    }
    const wing = new Craft(body.root, 'Wing', [0.293 * s, 0.653, -0.051])
    wing.part(crest, [0.012 * s, -0.207, -0.061], [0.125, 0.298, 0.236], back, feather, [-0.046, 0, 0])
    for (let j = 0; j < 11; j++) {
      const f = j / 10,
        angle = 0.84 * (f - 0.5)
      wing.ball(
        [s * (0.06 + 0.029 * sin(f * PI)), -0.303, -0.176 + 0.31 * f],
        [0.032, 0.259 + 0.088 * (1 - f), 0.055],
        j % 3 ? back : rim,
        feather,
        [angle, 0, 0.071 * s],
      )
      for (let i = 0; i < 3; i++)
        wing.ball(
          [0.129 * s, -0.166 - 0.114 * i, -0.211 + 0.307 * f],
          [0.014, 0.021, 0.035],
          i === 1 ? 0xe4c58c : 0xd7b078,
          feather,
          [0.02, 0.01, 0.31],
        )
    }
    wings.push(wing.build())
    const tuft = new Craft(head.root, 'Tuft', [s * 0.226, 0.227, 0.073])
    for (let i = 0; i < 22; i++) {
      const end = v(s * (0.076 + random() * 0.063), 0.109 + 0.124 * random(), -0.051)
      tuft.part(
        barb,
        [(random() - 0.5) * 0.162, 0.013, (random() - 0.5) * 0.147],
        [0.052, 0.047, end.length() * (old ? 1 : 0.632)],
        i % 3 ? back : 0xb48553,
        feather,
        new T.Quaternion().setFromUnitVectors(aim, end.normalize()),
      )
    }
    tufts.push(tuft.build())
    const eye = new Craft(head.root, 'Amber iris', [s * 0.164, 0.025, 0.352])
    head.part(crest, [s * 0.158, 0.014, 0.221], [0.219, 0.237, 0.103], rim, feather, [
      0,
      s * 0.282,
      -s * 0.251,
    ])
    head.part(crest, [s * 0.151, 0.006, 0.242], [0.196, 0.207, 0.108], breast, feather, [
      0,
      s * 0.282,
      -s * 0.251,
    ])
    for (let j = 0; j < 51; j++) {
      const a = (tau * j) / 51
      head.part(
        barb,
        [s * 0.148 + 0.12 * cos(a), 0.016 + 0.136 * sin(a), 0.313 - 0.029 * s * cos(a)],
        [0.046, 0.028, 0.083 + random() * 0.025],
        j % 9 ? breast : 0xa2794b,
        feather,
        new T.Quaternion().setFromUnitVectors(aim, v(cos(a), sin(a), -0.374).normalize()),
      )
    }
    eye.root.rotation.y = s * 0.17
    eye.part(crest, [0, 0, -0.033], [0.115, 0.118, 0.063], 0x392a24, feather)
    eye.part(crest, [0, 0, 0.011], [0.093, 0.094, 0.043], 0xf3971e, mat.gold)
    eye.ring([0, 0, 0.029], 0.079, 0.009, 0xffc550, mat.glow)
    eye.part(crest, [0, 0.002, 0.032], [0.071, 0.077, 0.046], 0x0d1013, mat.paint)
    eye.ball([-0.024, 0.036, 0.072], [0.016, 0.016, 0.011], 0xfff9de, mat.glow)
    eye.ball([0.026, 0.002, 0.076], [0.007, 0.007, 0.006], 0xffe7ad, mat.glow)
    eyes.push(eye.build())
    head.line(
      [
        [s * 0.059, 0.023, 0.353],
        [s * 0.151, 0.006, 0.379],
        [s * 0.256, 0.026, 0.342],
      ],
      0.009,
      0x372822,
      feather,
      7,
    )
    head.part(crest, [s * 0.144, 0.136, 0.319], [0.165, 0.037, 0.037], old ? ivory : 0xffedd3, feather, [
      0,
      s * 0.239,
      s * 0.241,
    ])
  }
  head.rod([0, -0.032, 0.339], [0, -0.146, 0.396], 0.056, 0xa45d32, mat.gold, 0.014, 7)
  head.rod([0, -0.131, 0.391], [0, -0.183, 0.379], 0.021, 0x42271c, mat.gold, 0.003, 7)
  body.build()
  head.build()
  action(owl.build(), old ? 'owl' : 'owlet', old ? 'Owl' : 'Owlet')
  let focus = 0,
    response = 0
  return {
    reset() {
      focus = response = 0
    },
    notice(still: boolean) {
      response = still && response ? 0 : 3.67
    },
    animate(time: number, dt: number, still: boolean, concert: number) {
      response = Math.max(0, response - dt)
      const awake = Math.min(1, response + concert)
      focus += (awake - focus) * (still ? 1 : 1 - Math.exp(-dt * 6))
      const t = time + seed * 0.389
      const breath = 0.015 * sin(2.893 * t)
      body.root.scale.y = 1 + breath
      head.root.position.y = (old ? 0.803 : 0.762) + breath * 0.53 + 0.048 * focus
      const glance = 0.53 * sin(0.598 * t) + 0.146 * sin(t * 1.19)
      head.root.rotation.set(
        -0.127 + 0.12 * cos(t * 0.86) - focus * 0.195,
        (1 - focus) * glance + focus * 0.153 * sin(1.856 * t),
        0.091 * sin(t * 1.095) + 0.237 * focus * sin(t * 1.821),
      )
      const blink = still ? 1 : 1 - Math.max(0, cos(t * 1.838)) ** 91
      for (const eye of eyes) eye.scale.y = Math.max(0.02, blink * (old ? 0.918 : 0.669 + 0.331 * focus))
      wings.forEach((wing, i) => {
        wing.rotation.z =
          (i ? 1 : -1) * (0.048 + focus * (0.16 + 0.21 * Math.max(0, sin(3.73 * t)) ** 4))
        wing.rotation.x = 0.096 * cos(t * 0.91 + 2.122 * i)
        tufts[i]!.rotation.z = (i ? 1 : -1) * (0.031 + 0.136 * sin(t * 2.08) + 0.212 * focus)
      })
    },
  }
}
export function brood(root: T.Group) {
  const birds = [
    owl(root, [1.296, 0.131, 2.039], 1.136, -0.247, true, 624),
    owl(root, [0.498, 0.091, 2.306], 0.823, 0.138, false, 453),
    owl(root, [-0.209, 0.093, 2.216], 0.682, -0.026, false, 821),
    owl(root, [-0.843, 0.089, 2.022], 0.778, 0.286, false, 598),
  ]
  return {
    reset() {
      for (const b of birds) b.reset()
    },
    notice(adult: boolean, still: boolean) {
      birds.forEach((bird, i) => {
        if (adult ? i === 0 : i > 0) bird.notice(still)
      })
    },
    animate(t: number, dt: number, still: boolean, concert: number) {
      for (const bird of birds) bird.animate(t, dt, still, concert)
    },
  }
}
