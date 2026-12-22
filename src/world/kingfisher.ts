import * as T from 'three'
import { action, Craft, mat, panel, PI, sin, cos, sequence, tau, v, type Point } from './craft'
import { indexPicking } from './picking'

// u runs from the forehead towards the nape, or from shoulder to tail.
// The angle around a section starts at the spine. Lift is measured in metres.
type Surface = (u: number, angle: number, lift: number) => Point
type Pigment = (u: number, angle: number, row: number, column: number) => number

// Feather coordinates follow the shaft, even on the folded wings. Fade out
// the individual barbs as soon as the camera can no longer resolve them.
function feathers() {
  const finish = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.69,
  })
  finish.onBeforeCompile = (shader) => {
    const varying = 'varying vec2 quill;\n'
    shader.vertexShader =
      varying +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nquill = uv;')
    shader.fragmentShader =
      varying +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float x = abs(quill.x);
      float along = quill.y;
      float thread = (along-.34*x+.06*x*x)*68.;
      float barbs = sin(thread)*(1.-smoothstep(1.,3.,fwidth(thread)));
      float detail = 1.-smoothstep(.12,.48,fwidth(quill.x));
      float shaft = 1.-smoothstep(.0,.095,x);
      float sheen = 1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      outgoingLight += diffuseColor.rgb*(.116+.222*sheen*sheen);
      outgoingLight *= 1.+.086*barbs+detail*(.129*shaft-.11*x);
      #include <opaque_fragment>`,
      )
  }
  return finish
}

// Fit the skin and the overlapping vanes to the same curved sections. Each
// successive row covers the darker roots of the one behind it.
function plumage(
  part: Craft,
  finish: T.Material,
  surface: Surface,
  pigment: Pigment,
  rows: number,
  girth: number,
  wing?: number,
) {
  const side = wing ?? 1
  const random = sequence(2718 + rows)
  const positions: number[] = [],
    colors: number[] = [],
    faces: number[] = [],
    uv: number[] = []
  const tint = new T.Color()
  function point(u: number, a: number, lift: number, shade: number) {
    positions.push(...surface(u, a, lift))
    colors.push(tint.r * shade, tint.g * shade, tint.b * shade)
  }
  function quad(a: number, b: number, c: number, d: number) {
    if (side > 0) faces.push(a, b, c, c, b, d)
    else faces.push(a, c, b, c, d, b)
  }
  for (let i = 0; i <= 24; i++) {
    const u = i / 24
    for (let j = 0; j < 40; j++) {
      const a = (j * tau) / 40
      tint.set(pigment(u, Math.acos(cos(a)), 0, j))
      point(u, a, 0, 0.75)
      uv.push(1, 0)
      if (i) {
        const b = i * 40 + j,
          c = i * 40 + ((j + 1) % 40)
        quad(b - 40, c - 40, b, c)
      }
    }
  }

  // Pin each quill under the skin, arch it over the next row and taper the tip.
  const profile = [
    [0, 0.55, -0.001, 0.48],
    [0.5, 1, 0.003, 0.83],
    [0.81, 0.68, 0.004, 1.05],
  ] as const
  for (let i = 0; i < rows; i++) {
    const u = (i + 0.36) / rows
    const count = Math.max(5, Math.round(girth * sin(PI * u)))
    for (let j = 0; j < count; j++) {
      const a = ((j + (i % 2) * 0.5 + random() * 0.19) * tau) / count
      // Skip the area hidden by the long flight feathers.
      if (wing && u > 0.64 && a > 0.42 && a < 2.51) continue
      const angle = Math.acos(cos(a))
      const root = u + ((random() - 0.5) * 0.56) / rows
      const length = Math.min(1 - root, (1.69 + random() * 0.75) / rows)
      const width = ((0.53 + random() * 0.15) * tau) / count
      const lean = (random() - 0.5) * width * 0.79
      const shade = 0.78 + random() * 0.4
      tint.set(pigment(root + length * 0.59, angle, i, j))
      const start = positions.length / 3
      const spot = wing && i % 2 === 0 && j % 2 === 0 && angle < 2.47 && angle > 0.84 && u < 0.44
      for (const [t, w, h, light] of profile) {
        const b = positions.length / 3
        const m = a + lean * t
        uv.push(-w, t, 0, t, w, t)
        point(root + t * length, m - w * width, h - 0.0014, shade * light)
        point(root + t * length, m, h, shade * light * (spot && t > 0.8 ? 2.45 : 1.06))
        point(root + t * length, m + w * width, h - 0.0014, shade * light * 0.93)
        if (b > start) {
          quad(b - 3, b - 2, b, b + 1)
          quad(b - 2, b - 1, b + 1, b + 2)
        }
      }
      uv.push(0, 1)
      if (spot) tint.set(0x53d7fa)
      point(root + length, a + lean, 0.005, shade * 1.2)
      const b = start + 6
      if (side > 0) faces.push(b, b + 1, b + 3, b + 1, b + 2, b + 3)
      else faces.push(b, b + 3, b + 1, b + 1, b + 3, b + 2)
    }
  }
  const skin = panel(positions, faces, uv)
  skin.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  part.part(skin, [0, 0, 0], [1, 1, 1], 0xffffff, finish)
}

function crown(head: Craft, finish: T.Material) {
  const surface: Surface = (u, a, lift) => {
    const t = PI * u,
      r = sin(t),
      z = cos(t)
    const w = 0.16 * (1 - 0.083 * z)
    return [
      (w * r + lift * r) * sin(a),
      (0.144 + lift) * r * cos(a) + 0.013 * z + 0.008 * r * r,
      (0.18 + lift) * z - 0.023 * r * cos(a),
    ]
  }
  plumage(
    head,
    finish,
    surface,
    (u, a, i, j) => {
      // Barred cap, black eye stripe, orange ear coverts and white neck flash.
      const brow = 1.243 + 0.15 * cos(10 * u)
      if (a < brow) {
        if (a > brow - 0.15 && u < 0.41) return 0x77efff
        if (u > 0.689) return i % 2 ? 0x105486 : 0x0875a6
        if (i % 3 === 1 || (i % 3 === 0 && j % 4 === 0)) return j % 3 === 0 ? 0x019fc9 : 0x22bcde
        return i % 3 === 2 ? 0x067daf : 0x075693
      }
      if (a > 2.11 + 0.51 * u && u < 0.55) return 0xfff6d6
      if (u > 0.519 + 0.061 * (2.01 - a) && u < 0.76 && a < 2.14 && a > 1.39) return 0xfff5cf
      if (
        u > 0.244 &&
        u < 0.576 &&
        a > 1.417 + 0.136 * sin(7 * u) &&
        a < 2.027 + 0.12 * sin(11 * u - 3)
      )
        return 0xff8521
      if (a < 1.79 && u < 0.51) return 0x09203b
      return a < 2.37 ? 0x097fba : 0x123866
    },
    31,
    87,
  )

  const glass = new T.SphereGeometry(1, 24, 14)
  for (const s of [-1, 1]) {
    // Embed the rim, amber iris and convex black cornea in the eye stripe.
    const rotation: Point = [0, s * 1.04, 0]
    const eye = (r: number, h = 0, z = 0): Point => [
      s * (0.115 + 0.86 * r - 0.51 * z),
      0.022 + h,
      0.089 + 0.51 * r + 0.86 * z,
    ]
    head.part(glass, eye(0), [0.043, 0.042, 0.021], 0x081728, mat.paint, rotation)
    head.part(glass, eye(0.008), [0.034, 0.033, 0.019], 0xae6524, mat.paint, rotation)
    head.part(glass, eye(0.012, 0.002), [0.03, 0.03, 0.02], 0x040b14, mat.paint, rotation)
    head.ball(eye(0.029, 0.014, 0.009), [0.0065, 0.0065, 0.0065], 0xfff8e0, mat.glow)
    head.ball(eye(0.029, -0.011, -0.012), [0.003, 0.003, 0.003], 0xa0deff, mat.glow)
  }
  bill(head)
}

// Cross-sections of the two mandibles meet along a dark cutting edge.
function bill(head: Craft) {
  const sections = [
    [0.117, 0.054, 0.051, 0.031],
    [0.156, 0.048, 0.045, 0.03],
    [0.204, 0.039, 0.037, 0.026],
    [0.324, 0.02, 0.02, 0.015],
    [0.411, 0.005, 0.006, 0.004],
    [0.439, 0.0005, 0.001, 0.0005],
  ] as const
  for (const s of [1, -1]) {
    const points: number[] = [],
      indices: number[] = [],
      colors: number[] = []
    for (const [z, w, upper, lower] of sections) {
      const seam = -0.017 - 0.051 * (z - 0.117)
      const height = s === 1 ? upper : lower
      const b = points.length / 3
      for (const [x, h] of [
        [-1, 0],
        [-0.86, 0.42],
        [-0.36, 0.89],
        [0, 1],
        [0.36, 0.89],
        [0.86, 0.42],
        [1, 0],
      ] as const) {
        points.push(s * x * w, seam + s * height * h, z)
        const color = s === 1 ? (h === 1 ? 0x52627b : 0x172039) : z < 0.324 ? 0xd55315 : 0x47232c
        colors.push(...new T.Color(h === 0 ? 0x060a12 : color).toArray())
        const k = points.length / 3 - 1
        if (b && k > b) indices.push(k - 8, k - 1, k - 7, k - 7, k - 1, k)
      }
    }
    const jaw = panel(points, indices)
    jaw.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    head.part(jaw, [0, 0, 0], [1, 1, 1], 0xffffff)
    head.ball([s * 0.036, 0.006, 0.178], [0.004, 0.004, 0.014], 0x050714, mat.paint, [
      0.14,
      -s * 0.17,
      0,
    ])
  }
}

// The longer wing feathers lie over the coverts. Each vane curves around
// the flank, with a lighter outer web and a narrow shaft along the fold.
function flights(chest: Craft, finish: T.Material, wing: Surface, s: number) {
  const points: number[] = [],
    colors: number[] = [],
    indices: number[] = [],
    uv: number[] = []
  const feather = (at: (t: number, x: number) => Point, base: number, edge: number) => {
    const dark = new T.Color(base),
      light = new T.Color(edge)
    for (let i = 0; i <= 10; i++) {
      const t = i / 10,
        r = 0.15 + 0.85 * sin(PI * (0.06 + 0.94 * t)) ** 0.44
      const b = points.length / 3
      for (const [x, shine] of [
        [-1, 0.04],
        [-0.78, 0.53],
        [-0.08, 0.29],
        [0, 1],
        [0.12, 0.41],
        [1, 0.02],
      ] as const) {
        points.push(...at(t, r * x))
        uv.push(r * x, 4 * t)
        const color = dark
          .clone()
          .lerp(light, shine)
          .multiplyScalar(0.67 + 0.4 * t)
        colors.push(...color.toArray())
        const k = points.length / 3 - 1
        if (i && k > b) indices.push(k - 7, k - 1, k - 6, k - 6, k - 1, k)
      }
    }
  }
  for (let i = 0; i < 8; i++) {
    feather(
      (t, x) => {
        const u = 0.417 + t * (0.52 - 0.029 * i) - 0.026 * x * x
        const a = 0.451 + 0.289 * i + 0.273 * t + 0.223 * x
        return wing(u, a, 0.002 + 0.011 * sin(PI * t * 0.83) - 0.003 * x * x)
      },
      0x051839,
      i % 2 ? 0x159ecc : 0x1472a8,
    )
  }
  for (let i = 0; i < 4; i++) {
    feather(
      (t, x) => [
        s * (0.01 + 0.021 * i + 0.001 * t * i + x * 0.022),
        0.138 - 0.086 * t - 0.005 * i + 0.023 * sin(t * PI) - 0.004 * x * x,
        -0.158 - t * (0.271 - i * 0.009) + 0.016 * x * x,
      ],
      0x06245a,
      i % 2 ? 0x049fd3 : 0x0467b1,
    )
  }
  const g = panel(points, indices, uv)
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  chest.part(g, [0, 0, 0], [1, 1, 1], 0xffffff, finish)
}

function mantle(chest: Craft, finish: T.Material) {
  const slope = 0.814,
    up = cos(slope),
    along = sin(slope)
  const body: Surface = (u, a, h) => {
    const t = u * PI,
      radius = sin(t) * (0.175 + 0.022 * cos(t)) + h,
      height = (0.235 + h) * cos(t)
    return [
      radius * sin(a),
      0.183 + along * height + up * radius * cos(a),
      -0.013 + up * height - along * radius * cos(a),
    ]
  }
  plumage(
    chest,
    finish,
    body,
    (u, a) => {
      if (a < 0.59) return u > 0.25 ? 0x10cde4 : 0x1578ae
      if (a < 1.61 || u > 0.83) return 0x084e84
      if (u < 0.366 && a > 2.29) return 0xffefcd
      return a < 1.96 ? 0xed691a : 0xff8d29
    },
    23,
    62,
  )
  for (const s of [-1, 1]) {
    const wing: Surface = (u, a, h) => {
      const t = PI * u,
        taper = sin(t) * (1 + 0.35 * cos(t))
      const width = 0.059 * taper + h,
        height = 0.106 * taper + h
      const l = 0.223 * cos(t)
      return [
        s * (0.113 + 0.052 * cos(t) + width * sin(a)),
        0.193 + 0.49 * l + 0.872 * height * cos(a),
        -0.142 + 0.872 * l - 0.49 * height * cos(a),
      ]
    }
    plumage(
      chest,
      finish,
      wing,
      (u, a, i, j) => {
        if (u > 0.57) return j % 3 ? 0x143984 : 0x0a5ca8
        if (a < 1.04) return 0x107ab2
        if (i % 2 && j % 3 === 0 && u > 0.19) return 0x0c78b0
        return i % 2 ? 0x165691 : 0x1084bc
      },
      16,
      38,
      s,
    )
    flights(chest, finish, wing, s)
  }
}

// The bird leans towards the stream, keeping its feet fixed on the parapet.
export function kingfisher(spring: T.Group) {
  const bird = new Craft(spring, 'Kingfisher', [-0.383, 1.27, 4.07])
  bird.root.rotation.y = -0.56
  const chest = new Craft(bird.root, 'Breast', [0, 0.092, 0])
  const head = new Craft(chest.root, 'Crown', [0, 0.342, 0.096])
  const finish = feathers()
  mantle(chest, finish)
  crown(head, finish)
  for (const s of [-1, 1]) {
    // Slightly overlapping scales taper into the ankle.
    const leg = (t: number): Point => [
      s * (0.035 + 0.011 * t),
      0.012 + 0.093 * t,
      -0.005 - 0.013 * t,
    ]
    const heel = leg(0)
    for (let i = 0; i < 8; i++) {
      const r = 0.01 + i * 0.00028
      bird.rod(
        leg(i / 8),
        leg((i + 1.13) / 8),
        r + 0.0009,
        i % 2 ? 0xce531b : 0xd65b1e,
        mat.paint,
        r,
      )
    }
    bird.rod(leg(1), [s * 0.052, 0.196, 0.025], 0.013, 0xba4816, mat.paint, 0.024)
    bird.ball(leg(1), [0.013, 0.018, 0.014], 0xb64c23)
    bird.ball(heel, [0.013, 0.011, 0.016], 0xe47928)

    for (const j of [-1, 0, 1]) {
      const x = s * (0.035 + j * 0.013),
        z = 0.035 - 0.009 * Math.abs(j)
      bird.line([heel, [x, 0.006, z * 0.63], [x, 0.006, z]], 0.005, 0xf47e24, mat.paint, 5)
      bird.rod([x, 0.006, z], [x, 0.002, z + 0.009], 0.004, 0x5b2c1e, mat.paint, 0.001)
    }
    bird.rod(heel, [s * 0.04, 0.005, -0.027], 0.006, 0xc55212, mat.paint, 0.001)
  }
  head.build()
  chest.build()
  action(bird.build(), 'kingfisher', 'Kingfisher')
  indexPicking(bird.root)
  const origin = bird.root.position.clone()
  const out = v(0.38, 1.27, 3.01)
  let motion = 0
  return {
    hop(still: boolean) {
      motion = still && motion ? 0 : 1
    },
    step(t: number, dt: number, still: boolean) {
      motion = Math.max(0, motion - dt * 0.33)
      const jump = still ? motion : Math.min(1, Math.min(motion, 1 - motion) * 4.6)
      bird.root.position.copy(origin).lerp(out, 0.5 - 0.5 * cos(jump * PI))
      bird.root.position.y += 0.385 * sin(jump * PI)
      bird.root.rotation.y = -0.56 + 1.82 * jump
      chest.root.rotation.x = 0.09 + 0.018 * sin(t * 3.15) + 0.43 * Math.max(0, sin(t * 0.78)) ** 18
      head.root.rotation.y = 0.35 * sin(t * 1.66) + 0.43 * Math.tanh(sin(t * 1.17) * 4)
      head.root.rotation.x = 0.11 + 0.25 * Math.max(0, sin(t * 2.18)) ** 7
    },
  }
}
