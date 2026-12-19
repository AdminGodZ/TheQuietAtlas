import * as T from 'three'
import {
  action,
  brass,
  cos,
  Craft,
  iron,
  mat,
  oak,
  panel,
  PI,
  posts,
  radiance,
  sequence,
  sin,
  tau,
  type Point,
} from './craft'

export function lamp(parent: T.Group, x: number, i: number) {
  const body = new Craft(parent, 'Lantern', [x, 0.457, 3.29])
  const y = (h: number): Point => [0, h, 0]
  const foot = 0x603d2d
  body.rod(y(0), y(0.081), 0.294, iron, mat.gold, 0.286, 8)
  body.rod(y(0.08), y(0.157), 0.265, brass, mat.gold, 0.18, 8)
  body.rod(y(0.15), y(0.21), 0.21, foot, mat.gold, 0.266, 8)
  for (const h of [0.21, 0.658]) body.rod(y(h), y(h + 0.043), 0.262, brass, mat.gold, 0.262, 8)
  for (let j = 0; j < 8; j++) {
    const t = (j * PI) / 4
    body.rod([cos(t) * 0.223, 0.22, sin(t) * 0.223], [cos(t) * 0.223, 0.68, sin(t) * 0.223], 0.016, iron)
  }
  for (const h of [0.31, 0.595]) body.ring(y(h), 0.224, 0.01, foot, mat.gold, [PI / 2, 0, 0])
  body.rod(y(0.69), y(0.72), 0.339, brass, mat.gold, 0.33, 8)
  body.rod(y(0.712), y(0.81), 0.344, iron, mat.gold, 0.17, 8)
  body.rod(y(0.81), y(0.926), 0.171, 0x634126, mat.gold, 0.025, 8)
  body.ball(y(0.94), [0.046, 0.054, 0.046], brass, mat.gold)
  body.ring(y(1.02), 0.074, 0.015, brass)
  const pane = new T.MeshStandardMaterial({ color: 0x6b8385, roughness: 0.25, metalness: 0.16 })
  body.rod(y(0.23), y(0.68), 0.218, 0xffffff, pane, 0.218, 8)
  for (let j = 0; j < 8; j++) {
    const t = ((j + 0.5) * tau) / 8
    const badge: Point = [sin(t) * 0.207, 0.452, cos(t) * 0.207]
    body.ring(badge, 0.048, 0.006, brass, mat.gold, [0, t, 0])
    body.ball(badge, [0.013, 0.019, 0.013], 0xe2bc6b, mat.gold)
    for (const height of [0.252, 0.652]) {
      body.ball([sin(t) * 0.234, height, cos(t) * 0.234], [0.012, 0.012, 0.012], brass, mat.gold)
    }
  }
  const root = action(body.build(), 'lamp-' + i, 'Lantern ' + (i + 1))
  const aura = radiance(root, y(0.469), 2.12, 0xff9b29, 0)
  const footlight = radiance(root, y(0.033), 1.68, 0xff8c18, 0)
  footlight.scale.y = 0.39
  const focus = new T.Mesh(
    new T.TorusGeometry(0.363, 0.014, 6, 44),
    new T.MeshBasicMaterial({ color: 0xffebac }),
  )
  focus.rotation.x = PI / 2
  focus.position.y = 0.052
  focus.visible = false
  root.add(focus)
  return { root, pane, aura, footlight, focus }
}

export function boat(parent: T.Group) {
  const skiff = new Craft(parent, 'Rowboat', [5.24, 0, 1.55])
  const point = (u: number, l: number, s: number): Point => [
    s * (0.47 + l * 0.24) * (1 - u * u * 0.94),
    -0.16 + 0.57 * l + 0.25 * u * u,
    1.832 * u,
  ]
  // Four overlapping strakes on each side, with separate seats, ribs and oars.
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const p: number[] = [],
        indices: number[] = [],
        uv: number[] = []
      for (let j = 0; j <= 24; j++) {
        const u = j / 12 - 1
        for (let k = 0; k < 2; k++) {
          p.push(...point(u, (i + k) / 4, sign))
          uv.push(j / 24, k)
        }
        const n = j * 2
        if (j) indices.push(n - 2, n - 1, n, n - 1, n + 1, n)
      }
      if (sign < 0) indices.reverse()
      const g = panel(p, indices, uv)
      skiff.part(g, [0, 0, 0], [1, 1, 1], i % 2 ? 0xaa5b30 : 0x894123, mat.wood)
      indices.reverse()
      const inside = panel(p, indices, uv)
      skiff.part(inside, [0, 0, 0], [0.96, 1, 1], oak, mat.wood)
      skiff.line(
        Array.from({ length: 9 }, (_, j) => point(j / 4 - 1, (i + 1) / 4, sign)),
        i === 3 ? 0.047 : 0.016,
        i === 3 ? 0xd29b58 : 0x422319,
        mat.wood,
        24,
      )
    }
    skiff.rod([0, -0.04, sign * 1.83], [0, 0.745, sign * 1.83], 0.06, oak, mat.wood)
    skiff.rod([sign * 0.38, 0.43, -1], [sign * 0.42, 0.43, 0.98], 0.036, 0xd2a568, mat.wood)
    skiff.ball([sign * 0.414, 0.426, -0.98], [0.094, 0.036, 0.409], oak, mat.wood)
  }
  for (let i = -4; i <= 4; i++) {
    const z = i * 0.36,
      w = 0.53 * (1 - (z * z) / 3.8)
    skiff.box([0, 0.068, z], [w * 2, 0.087, 0.39], 0x61371e)
    if (i % 2 === 0 && Math.abs(i) < 4)
      skiff.box([0, 0.312, z], [w * 2.31, 0.072, 0.26], 0xb57543, mat.wood, [0, 0, 0], true)
    for (const s of [-1, 1])
      skiff.rod([s * w * 0.69, 0.08, z], [s * w * 1.19, 0.4, z], 0.035, 0x5e3321, mat.wood)
  }
  return action(skiff.build(), 'boat', 'Move the boat')
}

function waterwheel(parent: T.Group) {
  const h = new Craft(parent, 'Waterwheel', [4.123, 1.16, -0.63])
  for (const s of [-1, 1]) {
    const x = s * 0.32
    for (const r of [1.04, 1.18]) h.ring([x, 0, 0], r, 0.066, oak, mat.wood, [0, PI / 2, 0])
    for (let i = 0; i < 10; i++) {
      const t = (tau * i) / 10
      h.rod([x, 0, 0], [x, cos(t) * 1.17, sin(t) * 1.17], 0.049, oak, mat.wood, 0.07, 6)
      h.ball([x + s * 0.067, cos(t) * 1.105, sin(t) * 1.105], [0.047, 0.047, 0.047], brass, mat.gold)
    }
  }
  for (let i = 0; i < 26; i++) {
    const t = (tau * i) / 26
    h.box(
      [0, cos(t) * 1.152, sin(t) * 1.152],
      [0.78, 0.26, 0.071],
      i % 2 ? 0x785239 : 0xa67649,
      mat.wood,
      [t, 0, 0],
    )
  }
  h.rod([-0.62, 0, 0], [0.49, 0, 0], 0.2, 0x423125, mat.wood)
  h.rod([0.48, 0, 0], [0.54, 0, 0], 0.14, brass)
  return action(h.build(), 'wheel', 'Spin the waterwheel')
}

function vane(parent: T.Group) {
  const mast = new Craft(parent, 'Weather vane mounting', [3.07, 4.58, 0])
  mast.rod([0, 0, 0], [0, 1.23, 0], 0.032, brass)
  for (const h of [0.1, 0.23, 0.81, 1.24]) mast.ball([0, h, 0], [0.088, 0.091, 0.088], brass, mat.gold)
  mast.build()
  const fish = new Craft(mast.root, 'Koi weathervane', [0, 1.22, 0])
  fish.rod([-0.64, -0.41, 0], [0.76, -0.41, 0], 0.019, brass)
  fish.rod([0.61, -0.41, 0], [0.87, -0.41, 0], 0.096, brass, mat.gold, 0.003)
  fish.box([-0.54, -0.407, 0], [0.24, 0.135, 0.034], brass, mat.gold)
  fish.ball([0, 0, 0], [0.415, 0.167, 0.088], 0xaa8550, mat.gold)
  for (const s of [-1, 1]) {
    fish.ball([-0.412, 0.084 * s, 0], [0.2, 0.065, 0.038], brass, mat.gold, [0, 0, -s * 0.55])
    fish.ball([0.245, 0.046, s * 0.071], [0.022, 0.022, 0.022], 0x110e0d)
    fish.ball([-0.02, 0.14 * s, 0], [0.155, 0.057, 0.039], 0x925d24, mat.gold, [0, 0, s * 0.33])
  }
  return action(fish.build(), 'vane', 'Turn the fish vane')
}

export function harbor(parent: T.Group) {
  const h = new Craft(parent, 'Timber pier'),
    random = sequence(77166)
  for (let i = 0; i < 48; i++) {
    const x = (i - 23.5) * 0.222
    h.box(
      [x, 0.376, 2.618],
      [1.974 + random() * 0.057, 0.166, 0.215],
      new T.Color(0x956446).multiplyScalar(0.61 + random() * 0.71),
      mat.wood,
      [0, PI / 2, 0],
      true,
    )
    for (const z of [1.83, 3.454]) h.rod([x, 0.45, z], [x, 0.47, z], 0.015, 0x433331, mat.gold, 0.016, 6)
  }
  h.box([0, 0.202, 3.467], [10.68, 0.19, 0.153], 0x533126)
  for (const x of [-5.23, -3.72, -1.86, 0, 1.86, 3.72, 5.23]) {
    h.rod([x, -0.23, 3.416], [x, 0.279, 3.416], 0.12, oak, mat.wood)
    h.ring([x, 0.17, 3.412], 0.124, 0.012, brass, mat.gold, [PI / 2, 0, 0])
    if (Math.abs(x) > 5) {
      h.rod([x, 0.31, 2.854], [x, 1.08, 2.854], 0.1, oak, mat.wood)
      for (let i = 0; i < 5; i++)
        h.ring([x, 0.78 + 0.041 * i, 2.854], 0.11, 0.022, 0xd4a76c, mat.wood, [PI / 2, 0, 0])
    }
  }
  for (let i = 0; i < 7; i++)
    h.ring([3.92, 0.49 + i * 0.026, 2.43], 0.311 - i * 0.015, 0.023, 0xae8756, mat.wood, [PI / 2, 0, 0])
  for (let i = 0; i < 6; i++)
    h.ring([3.36, 1.65 - i * 0.033, 1.99 + i * 0.018], 0.18, 0.018, 0xc09a67, mat.wood)
  h.line(
    [
      [3.49, 1.69, 2],
      [3.43, 0.85, 2.02],
      [3.74, 0.5, 2.12],
      [4.04, 0.51, 2.29],
    ],
    0.024,
    0xbe9459,
    mat.wood,
  )
  const bell = new Craft(parent, 'Temple bell', [-3.41, 2.749, 2.182])
  bell.rod([0, 0, 0], [0, -0.425, 0], 0.014, brass)
  bell.rod([0, -0.386, 0], [0, -0.63, 0], 0.093, brass, mat.gold, 0.168)
  bell.ring([0, -0.628, 0], 0.161, 0.023, 0xffd076, mat.gold, [PI / 2, 0, 0])
  bell.ball([0, -0.673, 0], [0.048, 0.061, 0.048], 0xc87835, mat.gold)
  bell.rod([0, -0.69, 0], [0, -1, 0], 0.01, 0xdd944e)
  bell.box([0, -1.065, 0], [0.087, 0.243, 0.014], 0xc44524)
  h.build()
  return {
    gear: escapement(parent),
    lamps: posts.map((x, i) => lamp(parent, x, i)),
    skiff: boat(parent),
    wheel: waterwheel(parent),
    vane: vane(parent),
    bell: action(bell.build(), 'bell', 'Ring the wind bell'),
  }
}

// The rear escapement is also a hand crank. Pitch radii set the gear ratio.
function escapement(parent: T.Group) {
  const housing = new Craft(parent, 'Tide clock', [0, 1.79, -1.977])
  housing.root.rotation.y = PI
  housing.rod([0, 0, 0], [0, 0, 0.098], 0.804, iron, mat.gold, 0.804, 52)
  housing.ring([0, 0, 0.105], 0.793, 0.04, brass)
  for (let i = 0; i < 32; i++) {
    const t = (tau * i) / 32,
      r = i % 4 ? 0.69 : 0.621
    housing.rod(
      [cos(t) * r, sin(t) * r, 0.117],
      [cos(t) * 0.744, sin(t) * 0.744, 0.117],
      0.011,
      0xf1c276,
    )
  }
  const dial = action(housing.build(), 'wheel', 'Turn the tide clock')
  function cog(x: number, y: number, r: number, teeth: number) {
    const h = new Craft(dial, 'Gear', [x, y, 0.169])
    h.ring([0, 0, 0], r - 0.055, 0.039, brass)
    h.rod([0, 0, -0.101], [0, 0, 0.074], 0.073, brass)
    for (let i = 0; i < teeth; i++) {
      const a = (i * tau) / teeth
      h.box([r * cos(a), r * sin(a), 0], [0.105, 0.058, 0.058], 0xbd8544, mat.gold, [0, 0, a])
      if (i % 4 === 0) h.rod([0, 0, 0], [r * cos(a), r * sin(a), 0], 0.017, brass)
    }
    return h.build()
  }
  const big = cog(-0.19, 0, 0.36, 16),
    small = cog(0.35, 0, 0.18, 8)
  const dialHand = new Craft(big, 'Tide indicator')
  dialHand.rod([0, 0, 0.092], [0.65, 0, 0.092], 0.042, 0xffcd80, mat.glow, 0.002)
  dialHand.build()
  return (angle: number) => {
    big.rotation.z = angle
    small.rotation.z = -angle * 2 + PI / 8
  }
}

export function mooring(parent: T.Group) {
  const pieces = new T.InstancedMesh(
    new T.CylinderGeometry(0.014, 0.014, 1, 6),
    new T.MeshStandardMaterial({ color: 0x9b7549 }),
    14,
  )
  const m = new T.Object3D()
  pieces.frustumCulled = false
  pieces.raycast = () => {}
  const up = new T.Vector3(0, 1, 0)
  const anchor = new T.Vector3(5.23, 0.84, 2.854)
  parent.add(pieces)
  const last = new T.Vector3(),
    p = new T.Vector3(),
    tip = new T.Vector3(),
    vec = new T.Vector3()
  return (skiff: T.Group) => {
    tip.set(0, 0.611, 1.831).applyQuaternion(skiff.quaternion).add(skiff.position)
    last.copy(anchor)
    const slack = 0.53 * Math.max(0.06, 1 - anchor.distanceTo(tip) / 4)
    for (let i = 0; i < pieces.count; i++) {
      const u = (i + 1) / pieces.count
      p.lerpVectors(anchor, tip, u)
      p.y -= 4 * u * (1 - u) * slack
      m.position.lerpVectors(last, p, 0.5)
      vec.subVectors(p, last)
      m.scale.y = vec.length() + 0.005
      m.quaternion.setFromUnitVectors(up, vec.normalize())
      m.updateMatrix()
      pieces.setMatrixAt(i, m.matrix)
      last.copy(p)
    }
    pieces.instanceMatrix.needsUpdate = true
  }
}
