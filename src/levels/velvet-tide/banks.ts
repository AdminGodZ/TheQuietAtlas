import * as T from 'three'
import { smooth } from '../../world/normals'
import { Craft, action, mat, v, tau, cos, sin, sequence, panel, type Point } from '../../world/craft'
import { skyTime } from '../../world/materials'

const scale: Point = [1, 1, 1]
const green = [0x385638, 0x5e742f, 0x547445, 0x9d9a49, 0x6e812e, 0x233c29]
const lighter = [0x96b057, 0xb19e46, 0x538439, 0xb37838, 0xcdc063, 0x83964c, 0x539055]
const bloom = [0xd72e4d, 0xff6d65, 0xc42b53, 0xb62040, 0xfe9591, 0xdc593a]
const stone = [0x4e413c, 0x836348, 0x535954, 0x785346, 0x524c46, 0x745c52]
const pick = (t: number[], r: () => number) => t[Math.floor(t.length * r())]!
const puff = new T.IcosahedronGeometry(1, 0)
function crag(seed: number) {
  const r = sequence(seed)
  const p: number[] = [],
    tri: number[] = [],
    tones: number[] = []
  const sides = 11,
    tilt = (r() - 0.5) * 0.4
  for (let j = 0; j < sides; j++) {
    const a = (tau * (j + 0.32 * r())) / sides
    const u = sin(a),
      w = cos(a),
      d = 0.757 + 0.358 * r(),
      y = 0.788 + 0.216 * r() + tilt * u
    const outline = [
      [0.714, -0.81, 0.416],
      [0.938, -0.418, 0.653],
      [1.056, 0.387 + 0.143 * r(), 0.712],
      [0.932, y - 0.076, 0.96],
      [0.796, y, 1.12],
      [0.022, 1, 1.16],
    ]
    for (const row of outline) {
      const k = row[0]!,
        l = row[2]!
      p.push(u * d * k, row[1]!, w * d * k)
      tones.push(l, l, l)
    }
    for (let k = 0; k < 5; k++) {
      const a = j * 6 + k,
        b = ((j + 1) % sides) * 6 + k
      tri.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const g = panel(p, tri)
  g.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
  const flat = g.toNonIndexed()
  smooth(flat)
  return flat
}

// Local coordinates in a pendent branch. The tip bends more than the stem,
// both in direct light and when the shadow map is drawn.
function willowSpray(seed: number) {
  const r = sequence(seed)
  const p: number[] = [],
    t: number[] = [],
    c: number[] = []
  const leaf = (a: T.Vector3, b: T.Vector3, w: number, hue: number) => {
    const v0 = v(b.z - a.z, 0.05, a.x - b.x)
      .normalize()
      .multiplyScalar(w)
    const m = a.clone().lerp(b, 0.478)
    const k = p.length / 3
    p.push(
      ...a.toArray(),
      ...m.clone().add(v0).toArray(),
      m.x,
      m.y + 0.021,
      m.z,
      ...m.clone().sub(v0).toArray(),
      ...b.toArray(),
    )
    t.push(k, k + 1, k + 2, k, k + 2, k + 3, k + 1, k + 4, k + 2, k + 2, k + 4, k + 3)
    const color = new T.Color(hue)
    for (const q of [0.311, 0.791, 1.123, 0.888, 1.012]) c.push(color.r * q, color.g * q, color.b * q)
  }
  for (let i = 0; i < 4; i++) {
    const angle = (tau * i) / 4 + r() * 0.62,
      l = 0.544 + r() * 0.48
    const site = (s: number) =>
      v(
        (0.241 * sin(angle) + 0.062 * cos(6.251 * s)) * Math.min(1, s * 3.67),
        -s * l,
        (0.266 * cos(angle) + 0.083 * sin(6 * s)) * Math.min(1, s * 4.12),
      )
    for (let j = 0; j < 13; j++) {
      const u = j / 13,
        pt = site(u),
        next = site((j + 1) / 13)
      const n = p.length / 3
      p.push(
        pt.x - 0.006,
        pt.y,
        pt.z,
        pt.x + 0.006,
        pt.y,
        pt.z,
        next.x - 0.005,
        next.y,
        next.z,
        next.x + 0.005,
        next.y,
        next.z,
      )
      t.push(n, n + 1, n + 2, n + 1, n + 3, n + 2)
      for (let k = 0; k < 4; k++) c.push(0.153, 0.109, 0.026)
      for (const s of [-1, 1]) {
        const a = angle + s * (0.511 + r() * 1.617)
        const d = 0.091 + r() * 0.082
        leaf(
          pt,
          pt.clone().add(v(d * sin(a), -0.054 - 0.086 * r(), d * cos(a))),
          0.014 + r() * 0.021,
          pick(r() > 0.71 ? lighter : green, r),
        )
      }
    }
  }
  const g = panel(p, t)
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3))
  return g
}

export function banks(root: T.Group) {
  const rand = sequence(672848),
    h = new Craft(root, 'Water gardens')
  const moss = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.894,
  })
  const stones = Array.from({ length: 6 }, (_, i) => crag(481 + 387 * i))
  const boulder = (x: number, y: number, z: number, rx: number, ry: number, rz: number) => {
    const g = stones[Math.floor(rand() * stones.length)]!
    const twist: Point = [0.094 * rand(), tau * rand(), 0.13 * rand()]
    h.part(g, [x, y, z], [rx, ry, rz], pick(stone, rand), mat.slate, twist)
    if (ry + y > 0.19) {
      h.part(
        g,
        [x, y + 0.807 * ry, z],
        [rx * 0.897, 0.173 * ry + 0.057, rz * 0.863],
        pick(green, rand),
        mat.leaf,
        twist,
      )
      for (let j = 0; j < 10; j++) {
        const t = (tau * j) / 10,
          a = 0.083 + 0.127 * rand()
        h.part(
          puff,
          [x + rx * 0.639 * sin(t), y + 0.879 * ry, z + rz * 0.642 * cos(t)],
          [a, a * 0.511, a],
          pick(green, rand),
          moss,
        )
      }
    }
  }
  function frond(x: number, y: number, z: number, size: number) {
    const height = size * (0.761 + rand() * 0.482)
    for (let i = 0; i < 23; i++) {
      const a = i * 2.391 + 0.266 * rand()
      const d = (0.075 + rand() * 0.271) * size
      const k = i % 5 ? 0.593 + rand() * 0.491 : 1.147
      const top = v(x + d * sin(a), y + height * k, z + d * cos(a))
      const mid = v(x + d * 0.216 * sin(a), y + 0.561 * height * k, z + d * 0.216 * cos(a))
      const half = v(cos(a), 0, -sin(a)).multiplyScalar(size * (0.013 + 0.011 * rand()))
      const p = [
        v(x, y, z).sub(half),
        v(x, y, z).add(half),
        mid.clone().sub(half),
        mid.clone().add(half),
        top,
      ]
      h.part(
        panel(
          p.flatMap((v) => v.toArray()),
          [0, 1, 2, 1, 3, 2, 2, 3, 4],
        ),
        [0, 0, 0],
        scale,
        pick(rand() > 0.69 ? lighter : green, rand),
        moss,
      )
      if (i % 8 === 0) {
        const b = top.clone().add(v(0.031, 0.186 * size, 0.025))
        h.rod(top.toArray(), b.toArray(), 0.031 * size, 0x9d4f28, mat.bark, 0.024 * size, 5)
        h.rod(
          b.toArray(),
          b
            .clone()
            .add(v(0, 0.092 * size, 0))
            .toArray(),
          0.007,
          0xcf9d64,
          mat.paint,
          0.003,
          4,
        )
      }
    }
  }
  function bed(x: number, z: number, rx: number, rz: number, size: number) {
    boulder(x, 0.052, z, rx * 0.976, size, rz)
    for (let j = 0; j < 56; j++) {
      const a = j * 2.3991
      const r = 0.506 + 0.684 * rand()
      const u = x + r * rx * sin(a),
        w = z + r * rz * cos(a)
      const k = 0.144 + rand() ** 1.58 * size * 0.667
      const y = size * (0.864 - r * 0.791)
      boulder(u, y, w, k, k * 0.669, k * 0.877)
      if (j % 2 === 1 && r < 1) frond(u, y + 0.117, w, 0.443 + 0.853 * rand())
    }
    for (let j = 0; j < 68; j++) {
      const a = rand() * tau,
        r = 0.712 + rand() * 0.426
      const p = v(x + rx * r * sin(a), size * (1.039 - r * 0.614), z + rz * r * cos(a))
      const u = p.clone().add(v(0.188 * sin(a), 0.363 + 0.593 * rand(), 0.141 * cos(a)))
      h.rod(p.toArray(), u.toArray(), 0.019, 0x514834, mat.bark, 0.009, 5)
      for (let k = 0; k < 5; k++) {
        const t = p.clone().lerp(u, 0.3 + 0.17 * k)
        h.part(puff, t.toArray(), [0.111, 0.044, 0.136], pick(green, rand), moss, [
          0.21 * k,
          a * k,
          0,
        ])
      }
      if (rand() > 0.31)
        for (let k = 0; k < 7; k++) {
          const pt = u.clone().add(v(0.078 * sin(k * 2.563), rand() * 0.092, 0.079 * cos(k * 2.563)))
          h.part(puff, pt.toArray(), [0.083, 0.066, 0.071], pick(bloom, rand), mat.blossom)
        }
    }
  }
  bed(10.364, -4.872, 2.128, 1.48, 0.847)
  bed(-10.861, -2.763, 1.711, 2.066, 0.714)
  bed(10.597, 3.748, 1.147, 1.441, 0.484)
  const branches = new Craft(root, 'Willows')
  const poses: T.Matrix4[][] = [[], [], []]
  const carrier = new T.Object3D()
  const hang = (site: T.Vector3, depth: number) => {
    carrier.position.copy(site)
    carrier.rotation.set(0.18 * rand() - 0.09, tau * rand(), 0.118 * rand() - 0.04)
    carrier.scale.set(0.731 + 0.871 * rand(), depth, 0.711 + 0.721 * rand())
    carrier.updateMatrix()
    poses[Math.floor(rand() * 3)]!.push(carrier.matrix.clone())
  }
  function limb(points: T.Vector3[], radius: number, tip: number) {
    const path = new T.CatmullRomCurve3(points)
    const N = points.length * 2,
      k = radius > 0.112 ? 10 : 6
    const shape = new T.TubeGeometry(path, N, 1, k)
    const a = shape.getAttribute('position')
    for (let i = 0; i <= N; i++) {
      const u = i / N,
        pt = path.getPointAt(u)
      for (let j = 0; j <= k; j++) {
        const idx = i * (k + 1) + j
        const d =
          (tip + (radius - tip) * (1 - u) ** 1.28) *
          (0.96 + 0.174 * cos(4 * u + j * 1.23) + 0.079 * sin(2.11 * j + u))
        const q = v().fromBufferAttribute(a, idx).sub(pt)
        a.setXYZ(idx, pt.x + q.x * d, pt.y + q.y * d, pt.z + q.z * d)
      }
    }
    smooth(shape)
    branches.part(shape, [0, 0, 0], scale, 0x573e2d, mat.bark)
  }
  function willow(x: number, z: number, s: number, H: number) {
    const stem = (t: number) =>
      v(x + s * 0.937 * sin(t * 4.351 + 0.136), 0.295 + t * H, z + 0.739 * sin(t * 5.672))
    const path = Array.from({ length: 9 }, (_, i) => stem(i / 8))
    limb(path, H * 0.077, 0.122)
    for (let k = 0; k < 8; k++) {
      const p = path[0]!,
        a = (tau * k) / 8
      limb(
        [
          stem(0.214),
          p.clone().add(v(0.528 * cos(a), 0.594, 0.364 * sin(a))),
          p.clone().add(v(1.243 * cos(a), -0.09, 0.911 * sin(a))),
        ],
        0.236,
        0.068,
      )
    }
    for (let j = 0; j < 17; j++) {
      const u = 0.294 + j * 0.042
      const a = j * 2.391 + rand() * 0.5
      const start = stem(u)
      const span = H * (0.274 + rand() * 0.219) * (1 - 0.47 * u)
      const m = start
        .clone()
        .add(v(span * cos(a) * 0.51, 0.747 + 0.681 * rand(), span * sin(a) * 0.61))
      const end = start.clone().add(v(span * cos(a), 1.231 + rand() * 0.712, span * sin(a)))
      const limit = (p: T.Vector3) => {
        const outward = s * p.x
        p.x = s * Math.min(s > 0 ? 13.976 : 12.858, Math.max(p.z < -3.96 ? 7.533 : 10.131, outward))
        p.z = Math.min(s > 0 ? -3.592 : -0.719, p.z)
      }
      limit(m)
      limit(end)
      limb([start, m, end], 0.152 * (1 - 0.441 * u), 0.044)
      for (let i = 0; i < 8; i++) {
        const t = i / 8,
          b = m.clone().lerp(end, t)
        const f = a + (i % 2 ? 1 : -1) * (0.862 + 0.533 * rand())
        const top = b.clone().add(v(0.916 * cos(f), 0.29 + 0.662 * rand(), 0.983 * sin(f)))
        limit(top)
        const knee = b
          .clone()
          .lerp(top, 0.526)
          .add(v(0, 0.197, 0))
        limb([b, knee, top], 0.036, 0.009)
        if (i !== 5 || j % 3 === 1) hang(top, 0.824 + rand() * 2.414)
        if (i % 5 === 2) hang(knee, 0.574 + rand() * 1.229)
      }
    }
  }
  willow(10.367, -4.893, 1, 8.757)
  willow(-10.941, -2.856, -1, 5.989)
  const canopy = action(branches.build(), 'canopy', 'Willow boughs')
  const flutter = { value: 0 }
  function leafMotion(shader: T.WebGLProgramParametersWithUniforms) {
    shader.uniforms.gust = flutter
    shader.uniforms.clock = skyTime
    shader.vertexShader =
      'uniform float gust,clock;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    vec3 p=instanceMatrix[3].xyz;
    float flow=sin(clock*1.312+p.z*.614+p.x*.581+position.y*.71);
    float wind=cos(clock*2.138+p.x*1.131+position.y*2.126);
    transformed.x+=position.y*position.y*(.19+gust*.33)*(.721*flow+.441*wind);
    transformed.z+=position.y*position.y*.138*wind;
   `,
      )
  }
  const leafMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.816,
  })
  leafMaterial.onBeforeCompile = (s) => {
    leafMotion(s)
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float grazing=pow(max(.0,1.-abs(dot(normal,normalize(vViewPosition)))),2.);
      outgoingLight+=diffuseColor.rgb*vec3(.58,.388,.193)*(.112+.431*grazing);
      #include <opaque_fragment>
   `,
    )
  }
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
  depth.onBeforeCompile = leafMotion
  poses.forEach((frames, i) => {
    const actor = new T.InstancedMesh(willowSpray(623 + i * 31), leafMaterial, frames.length)
    actor.name = 'Willow fronds'
    frames.forEach((f, j) => actor.setMatrixAt(j, f))
    actor.castShadow = actor.receiveShadow = true
    actor.customDepthMaterial = depth
    canopy.add(actor)
  })
  action(h.build(), 'canopy', 'Flower bank')
  return {
    draw(gust: number) {
      flutter.value = gust
    },
    dispose() {
      depth.dispose()
    },
  }
}
