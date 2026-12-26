import * as T from 'three'
import { sequence } from '../../world/random'
import { dome } from './house'

// The queen of the night. All year she has three shut buds. Every petal is worked out
// twice, folded and spread, and she opens from the outside inwards.
const { cos, sin, PI, min, max } = Math
const blooms: [T.Vector3, number, number][] = [
  [new T.Vector3(0.1192, 0.3937, 0.4669), 0.25, 0.62],
  [new T.Vector3(-0.3363, 0.3831, 0.2405), -0.95, 0.52],
  [new T.Vector3(0.5376, 0.3928, 0.1207), 1.35, 0.56],
]
const rings: [count: number, long: number, wide: number, lean: number, claw: number, tip: number][] = [
  [14, 0.34, 0.014, 1.75, 0xb04a62, 0xe8a07e],
  [13, 0.34, 0.036, 1.25, 0xf7d9c9, 0xffffff],
  [11, 0.31, 0.042, 0.95, 0xfff3ea, 0xffffff],
  [9, 0.26, 0.04, 0.7, 0xfff8f0, 0xffffff],
]
export const queenAt = dome.site(2.15, 1.0, 2.45)
const rows = 9,
  across = 7
const turned = (x: number, y: number, z: number, a: number) =>
  new T.Quaternion().setFromAxisAngle(new T.Vector3(x, y, z), a)
const lance = (t: number) =>
  t < 0.45 ? 0.5 + 0.5 * sin((t / 0.45) * (PI / 2)) : max(0.015, 1 - ((t - 0.45) / 0.55) ** 1.5)

export function queen(root: T.Object3D) {
  const shut: number[] = [],
    wide: number[] = [],
    color: number[] = [],
    late: number[] = [],
    index: number[] = []
  const random = sequence(3),
    p = new T.Vector3()
  // One petal that leaves "at" along the y of "turn" and curls back by "bend".
  function petal(to: number[], at: T.Vector3, turn: T.Quaternion, long: number, broad: number, bend: number) {
    let y = 0,
      z = 0,
      angle = 0
    for (let j = 0; j <= rows; j++) {
      const t = 1 - (1 - j / rows) ** 1.5,
        next = 1 - (1 - min(1, (j + 1) / rows)) ** 1.5
      const w = broad * lance(t)
      for (let i = 0; i < across; i++) {
        const x = (2 * i) / (across - 1) - 1,
          rise = 0.5 * w * x * x
        p.set(w * x, y - sin(angle) * rise, z + cos(angle) * rise)
          .applyQuaternion(turn)
          .add(at)
        to.push(p.x, p.y, p.z)
      }
      angle = bend * ((t + next) / 2) ** 1.25
      y += cos(angle) * long * (next - t)
      z -= sin(angle) * long * (next - t)
    }
  }
  const low = new T.Color(),
    high = new T.Color()
  for (const [foot, yaw, size] of blooms) {
    const out = turned(0, 1, 0, yaw)
    const curve = new T.CubicBezierCurve3(
      ...([
        [0, 0, 0],
        [0, -0.06, 0.1],
        [0, -0.05, 0.22],
        [0, 0.03, 0.32],
      ].map(([x, y, z]) => new T.Vector3(x, y, z).multiplyScalar(size).applyQuaternion(out).add(foot)) as [
        T.Vector3,
        T.Vector3,
        T.Vector3,
        T.Vector3,
      ]),
    )
    const end = curve.getPoint(1),
      way = curve.getTangent(1)
    const x = new T.Vector3(0, 1, 0).cross(way).normalize()
    const face = new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().makeBasis(x, way.clone().cross(x), way),
    )
    // The tube that carries it.
    const ring = 9,
      steps = 12
    const first = shut.length / 3
    for (let j = 0; j <= steps; j++) {
      const c = curve.getPoint(j / steps),
        r = (0.013 + 0.02 * (j / steps) ** 2) * size
      for (let i = 0; i < ring; i++) {
        const a = (2 * PI * i) / ring
        p.set(cos(a) * r, sin(a) * r, 0)
          .applyQuaternion(face)
          .add(c)
        shut.push(p.x, p.y, p.z)
        wide.push(p.x, p.y, p.z)
        low.set(0xb4566a).multiplyScalar(0.8 + 0.2 * cos(3 * a))
        color.push(low.r, low.g, low.b)
        late.push(0)
        if (!j) continue
        const b = first + (j - 1) * ring + i,
          d = first + (j - 1) * ring + ((i + 1) % ring)
        index.push(b, d, d + ring, b, d + ring, b + ring)
      }
    }
    rings.forEach(([count, long, broad, lean, claw, tip], w) => {
      for (let i = 0; i < count; i++) {
        const a = (2 * PI * (i + 0.5 * (w % 2))) / count + 0.06 * (random() - 0.5),
          wait = (0.16 * w + 0.2 * random()) / 0.7
        const lay = (q: number) =>
          face
            .clone()
            .multiply(turned(0, 0, 1, a))
            .multiply(turned(1, 0, 0, PI / 2 - q))
        const base = shut.length / 3
        petal(
          shut,
          end,
          lay(w ? 0.3 - 0.04 * w : 0.36),
          size * long * (w ? 0.7 : 0.38),
          size * broad * (w ? 1.5 : 2.2),
          w ? 0.05 * w - 0.62 : -0.3,
        )
        petal(
          wide,
          end,
          lay(0.05 + lean + (w ? 0 : 0.1) + 0.12 * (random() - 0.5)),
          size * long,
          size * broad,
          0.55,
        )
        for (let j = 0; j <= rows; j++)
          for (let i = 0; i < across; i++) {
            const t = 1 - (1 - j / rows) ** 1.5
            low.set(claw).lerp(high.set(tip), min(1, 1.4 * t))
            color.push(low.r, low.g, low.b)
            late.push(min(1, wait))
            if (!i || !j) continue
            const b = base + j * across + i
            index.push(b - across - 1, b - across, b, b - across - 1, b, b - 1)
          }
      }
    })
    // Threads of gold in the middle, hidden until then.
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4,
        r = 0.012 * Math.sqrt(i),
        base = shut.length / 3
      const top = new T.Vector3(cos(a) * r, sin(a) * r, 0.13 + 0.0012 * i).multiplyScalar(size)
      for (const [k, s] of [
        [0, 1],
        [0, -1],
        [1, 1],
        [1, -1],
      ] as const) {
        const side = new T.Vector3(-sin(a), cos(a), 0).multiplyScalar(s * size * (k ? 0.0048 : 0.0016))
        const at = top.clone().multiplyScalar(k).add(side).applyQuaternion(face).add(end)
        wide.push(at.x, at.y, at.z)
        shut.push(end.x, end.y, end.z)
        color.push(1, 0.82 + 0.1 * k, 0.42)
        late.push(0.85)
      }
      index.push(base, base + 1, base + 3, base, base + 3, base + 2)
    }
  }
  const g = new T.BufferGeometry()
  const normals = (list: number[]) => {
    const h = new T.BufferGeometry()
    h.setAttribute('position', new T.Float32BufferAttribute(list, 3))
    h.setIndex(index)
    h.computeVertexNormals()
    return h.getAttribute('normal')
  }
  g.setAttribute('position', new T.Float32BufferAttribute(shut, 3))
  g.setAttribute('normal', normals(shut))
  g.setAttribute('wide', new T.Float32BufferAttribute(wide, 3))
  g.setAttribute('wideNormal', normals(wide))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  g.setAttribute('late', new T.Float32BufferAttribute(late, 1))
  g.setIndex(index)
  const bloom = { value: 0 }
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.5 })
  material.onBeforeCompile = (s) => {
    s.uniforms.bloom = bloom
    s.vertexShader =
      'attribute vec3 wide,wideNormal;attribute float late;uniform float bloom;\n' +
      s.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `float spread=smoothstep(.4*late,.4*late+.6,bloom);
          vec3 objectNormal=normalize(mix(normal,wideNormal,spread)+vec3(0.,1e-4,0.));`,
        )
        .replace('#include <begin_vertex>', 'vec3 transformed=mix(position,wide,spread);')
    s.fragmentShader =
      'uniform float bloom;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `// Its white is the last thing one can see at night.
        outgoingLight+=diffuseColor.rgb*diffuseColor.rgb*(.16+.62*bloom);
        #include <opaque_fragment>`,
      )
  }
  const flower = new T.Mesh(g, material)
  flower.name = 'Queen of the night'
  flower.position.copy(queenAt)
  flower.rotation.y = dome.face + 0.2
  flower.receiveShadow = true
  flower.raycast = () => {}
  root.add(flower)
  return (open: number) => void (bloom.value = open)
}
