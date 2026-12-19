import { kingfisher } from './kingfisher'
import { paper } from './materials'
import * as T from 'three'
import {
  action,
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
import { boat, lamp } from './harbor'
import { garden, maple } from './garden'

// A circular reading room with a verdigris dome, surrounded by a stone terrace.
export function observatory(parent: T.Group) {
  const h = new Craft(parent, 'Tide observatory', [-0.58, 0, -0.2])
  const random = sequence(845)
  const green = 0x387678,
    earth = 0x47322b
  const y = (height: number): Point => [0, height, 0]
  const axis: Point = [PI / 2, 0, 0]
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
  const ring = (height: number, r: number, thickness: number, color: number) =>
    h.ring(y(height), r, thickness, color, mat.gold, axis)
  h.rod(y(1.04), y(3.48), 2.39, earth, mat.wood, 2.39, 18)
  for (const height of [1.15, 1.32, 3.14, 3.42]) ring(height, 2.42, 0.062, brass)
  const windows = paper()
  for (let i = 0; i < 18; i++) {
    const t = (i * tau) / 18
    const side = new Craft(h.root, 'Arched window', [sin(t) * 2.38, 0, cos(t) * 2.38])
    side.root.rotation.y = t
    side.box([0.42, 2.23, 0.036], [0.122, 2.34, 0.15], oak)
    for (const level of [1.6, 2.99])
      side.box([0.42, level, 0.048], [0.16, 0.076, 0.178], brass, mat.gold)
    if (i === 0) {
      side.box([0, 2.06, 0.067], [0.704, 1.86, 0.1], 0x532319)
      side.ball([0.2, 2.06, 0.166], [0.058, 0.06, 0.06], brass, mat.gold)
      side.ring([0, 2.46, 0.143], 0.154, 0.024, brass)
      side.rod([0, 2.46, 0.123], [0, 2.46, 0.138], 0.149, 0xffd787, windows)
      side.box([0, 3.019, 0.301], [1.24, 0.098, 0.91], green, mat.gold, [0.24, 0, 0])
    } else {
      side.box([0, 2.17, 0.068], [0.546, 1.11, 0.064], 0xffad47, windows)
      side.rod([0, 2.705, 0.09], [0, 2.705, 0.104], 0.268, 0xffb458, windows, 0.268, 24)
      side.ring([0, 2.705, 0.103], 0.29, 0.038, brass, mat.gold, [0, 0, 0], PI)
      for (const s of [-1, 1]) {
        side.box([s * 0.291, 2.159, 0.106], [0.064, 1.149, 0.074], brass, mat.gold)
        side.box([s * 0.084, 2.283, 0.131], [0.025, 1.32, 0.042], earth)
      }
      for (const l of [1.77, 2.1, 2.45, 2.71]) side.box([0, l, 0.135], [0.57, 0.034, 0.035], earth)
      side.box([0, 1.56, 0.119], [0.744, 0.125, 0.199], green, mat.gold)
      if (i % 2 === 1) radiance(side.root, [0, 2.26, 0.26], 2.12, 0xff9220, 0.71)
    }
    side.build()
  }
  h.rod(y(3.45), y(3.59), 2.82, green, mat.gold, 2.68, 48)
  ring(3.45, 2.79, 0.048, brass)
  h.part(new T.SphereGeometry(1, 68, 32), y(3.56), [2.65, 1.13, 2.65], green, mat.copper)
  for (let j = 0; j < 34; j++) {
    const t = (tau * j) / 34
    h.line(
      Array.from({ length: 9 }, (_, i) => {
        const r = cos(i * 0.163) * 2.66
        return [r * sin(t), 3.56 + sin(i * 0.163) * 1.14, r * cos(t)]
      }),
      0.023,
      0xb78042,
      mat.gold,
    )
  }
  for (const r of [1.6, 2.38]) ring(3.58 + 1.13 * Math.sqrt(1 - (r / 2.65) ** 2), r, 0.028, brass)
  h.rod(y(4.35), y(4.68), 1.38, iron, mat.gold, 1.28, 48)
  ring(4.43, 1.39, 0.041, brass)
  ring(4.66, 1.31, 0.057, brass)
  ring(4.695, 1.24, 0.024, brass)
  h.rod(y(4.688), y(4.72), 1.22, 0x2d463a, mat.copper, 1.22, 64)
  h.rod(y(4.71), y(4.81), 0.32, brass, mat.gold, 0.18, 32)
  for (let i = 0; i < 64; i++) {
    const t = (tau * i) / 64,
      ri = i % 8 === 0 ? 0.365 : i % 2 === 0 ? 0.94 : 1.05
    h.rod([sin(t) * ri, 4.728, cos(t) * ri], [sin(t) * 1.176, 4.728, cos(t) * 1.176], 0.013, 0xbf9957)
  }
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const x = s * 1.011,
        z = 4.2 - k * 0.298,
        b = 0.424 + k * 0.13
      h.rod([x, b, z], [x, b + 0.43, z], 0.031, brass)
      h.ball([x, b + 0.426, z], [0.057, 0.063, 0.057], brass, mat.gold)
    }
    h.rod([s * 1.01, 0.844, 4.24], [s * 1.01, 1.39, 2.97], 0.029, oak, mat.wood)
    h.box([s * 0.345, 2.08, 2.58], [0.087, 1.82, 0.129], 0x633b28)
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      h.ball(
        [s * 0.307 + 0.016 * cos(a), 1.229 + i * 0.212, 2.651],
        [0.022, 0.022, 0.02],
        brass,
        mat.gold,
      )
    }
  }
  const center: Point = [0, 6.31, 0]
  const gyre = new Craft(h.root, 'Star atlas', center)
  for (let i = 0; i < 3; i++) {
    const hoop = new Craft(gyre.root, 'Armillary ring')
    hoop.root.rotation.set(i * 0.84, -0.63 + i * 0.79, i * 0.3)
    const r = 1.23 + 0.173 * i
    hoop.ring([0, 0, 0], r, 0.053, brass)
    hoop.ring([0, 0, 0.027], r + 0.09, 0.017, 0xffd185)
    for (let k = 0; k < 60; k++) {
      const a = (tau * k) / 60,
        size = k % 5 === 0 ? 0.142 : 0.067
      hoop.rod(
        [r * cos(a), r * sin(a), 0],
        [(r + size) * cos(a), (r + size) * sin(a), 0],
        0.014,
        0xe2ad50,
      )
    }
    hoop.build()
  }
  gyre.ring([0, 0, 0], 1.675, 0.031, brass, mat.gold, [PI / 2, 0, 0])
  gyre.rod([0, -1.81, 0], [0, 1.854, 0], 0.034, brass)
  gyre.ball([0, 1.83, 0], [0.085, 0.104, 0.085], 0xffcb73, mat.gold)
  gyre.ball([0, 0, 0], [0.285, 0.285, 0.285], 0xffdc77, mat.glow)
  for (let i = 0; i < 26; i++) {
    const a = (tau * i) / 26,
      r = i % 2 === 0 ? 0.57 : 0.421
    gyre.rod(
      [0.276 * cos(a), 0.276 * sin(a), 0],
      [r * cos(a), r * sin(a), 0],
      0.03,
      0xffb13e,
      mat.glow,
      0.004,
    )
  }
  radiance(gyre.root, [0, 0, 0.36], 4.49, 0xff9316, 1.17)
  const rings = action(gyre.build(), 'atlas', 'Spin the brass rings')
  // Split staircase, low timber landing and path lights.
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
    h.box([(i - 8.5) * 0.214, 0.269, 4.73], [1.12, 0.146, 0.203], oak, mat.wood, [0, PI / 2, 0], true)
  }
  for (const s of [-1, 1]) {
    for (const k of [0, 3, 6]) {
      const l = lamp(h.root, 0, 0)
      l.root.position.set(
        s * (k === 0 ? 1.67 : 1.12),
        k === 0 ? 0.352 : 0.45 + (k - 1) * 0.118,
        4.88 - 0.307 * k,
      )
      l.root.scale.setScalar(0.78)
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
  blossom.scale.set(-0.853, 1.19, 0.864)
  blossom.position.set(1.03, 0, -1.33)
  const skiff = boat(parent)
  const focus = new T.PointLight(0xff9b35, 9, 7)
  focus.position.set(-0.58, 5.89, 0.13)
  parent.add(focus)
  const steps = new T.PointLight(0xff9437, 3.2, 4.3)
  steps.position.set(-0.58, 1.88, 3.29)
  parent.add(steps)
  return { rings, skiff, blossom, ...flume(parent) }
}

// A small flume along the left bank. Each thread follows a ballistic path into the lake.
function flume(parent: T.Group) {
  const source = new Craft(parent, 'Spring', [-0.58, 0, -0.2])
  source.root.rotation.y = -0.923
  source.box([0, 1.05, 3.347], [0.82, 0.19, 1.69], 0x575848, mat.stone)
  for (const s of [-1, 1]) source.box([s * 0.39, 1.13, 3.35], [0.1, 0.28, 1.77], 0x776955, mat.stone)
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
    return { u: seed(), x: (seed() - 0.5) * 0.67, speed: 1.55 + seed() * 0.5, k: 0.013 + seed() * 0.021 }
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
