import * as T from 'three'
import { smooth } from '../../world/normals'
import { Craft, mat, PI, tau, sin, cos, sequence, action, radiance } from '../../world/craft'
import {
  eastWing,
  archBlock,
  beam,
  chestnut,
  darkWood,
  ink,
  rail,
  track,
  gold,
  paperLantern,
} from './design'

const bridgeX = -0.52,
  spring = 0.7,
  radius = 2.22
const blocks = [0x777166, 0x7d796e, 0x766c61, 0x696e62, 0x5d5951, 0x8c8277]

function arcade(h: Craft, rand: () => number) {
  const stone = () => blocks[Math.floor(rand() * blocks.length)]!
  const top = 3.32
  // Continuous masonry spandrel above the barrel and individual radial voussoirs.
  const wall = new T.Shape()
  wall.moveTo(-radius, 0)
  wall.absarc(0, 0, radius, PI, 0, true)
  wall.lineTo(radius, top - spring)
  wall.lineTo(-radius, top - spring)
  wall.closePath()
  const g = new T.ExtrudeGeometry(wall, { depth: 3.1, bevelEnabled: false, curveSegments: 40 })
  h.part(g, [bridgeX, spring, -1.77], [1, 1, 1], 0x605d54, mat.stone)
  for (let side = 0; side < 2; side++) {
    const x = bridgeX + (side === 0 ? -1 : 1) * (radius + 1.09)
    h.box([x, 1.48, track.z], [2.18, 3.64, 3.1], 0x4a493d, mat.stone)
    for (let row = 0; row < 10; row++) {
      h.box([x, row * 0.327 + 0.17, track.z], [2.15, 0.318, 3.24], stone(), mat.stone)
    }
  }
  for (let i = 0; i < 26; i++) {
    const a = (i * PI) / 26 + 0.001,
      b = ((i + 1) * PI) / 26 - 0.001
    for (let j = 0; j < 5; j++) {
      h.part(
        archBlock(radius - 0.019, radius + 0.171, a, b, 0.616),
        [bridgeX, spring, -1.46 + j * 0.62],
        [1, 1, 1],
        stone(),
        mat.stone,
      )
    }
  }
  for (const s of [-1, 1]) {
    const z = track.z + s * 1.625
    for (let k = 0; k < 27; k++) {
      const a = (k * PI) / 27 + 0.002,
        b = ((k + 1) * PI) / 27 - 0.002
      h.part(
        archBlock(radius - 0.049, radius + (k === 13 ? 0.386 : 0.311), a, b, 0.258),
        [bridgeX, spring, z],
        [1, 1, 1],
        stone(),
        mat.stone,
      )
    }
    for (let j = 0; j < 10; j++) {
      const y = 0.168 + j * 0.324
      for (let i = -8; i <= 8; i++) {
        const x = bridgeX + 0.62 * i + (j % 2 ? 0.29 : 0)
        const nearest = Math.max(0, Math.abs(x - bridgeX) - 0.3)
        const minY = spring + Math.sqrt(Math.max(0, (radius + 0.28) ** 2 - nearest ** 2))
        if (Math.abs(x - bridgeX) > radius + 0.53 || y - 0.155 >= minY)
          h.box([x, y, z - s * 0.054], [0.606, 0.312, 0.123], stone(), mat.stone, [0, 0, 0], true)
      }
    }
    for (let i = -11; i <= 11; i++)
      h.box([i * 0.608, 3.28, z], [0.6, 0.144, 0.29], stone(), mat.stone, [0, 0, 0], true)
  }
  // Track fasteners, sleepers, rail webs and buffers.
  for (let i = -20; i <= 20; i++) {
    const x = i * 0.365
    h.box([x, 3.379, track.z], [2.35, 0.098, 0.201], i % 2 ? 0x60402d : 0x493328, mat.wood, [
      0,
      PI / 2,
      0,
    ])
    for (const s of [-1, 1]) {
      const z = track.z + 0.65 * s
      h.box([x, 3.416, z], [0.116, 0.031, 0.246], ironGray, mat.gold)
      for (const side of [-1, 1])
        h.rod(
          [x, 3.43, z + side * 0.087],
          [x, 3.457, z + side * 0.087],
          0.022,
          rail,
          mat.gold,
          0.022,
          6,
        )
    }
  }
  for (const s of [-1, 1]) {
    const z = track.z + s * 0.65
    for (const [y, d, w] of [
      [3.446, 0.025, 0.127],
      [3.492, 0.079, 0.042],
      [3.528, 0.024, 0.072],
    ] as const) {
      h.box([0, y, z], [14.92, d, w], y > 3.51 ? 0x928d78 : rail, mat.gold)
    }
    for (const end of [-1, 1]) {
      beam(h, [end * 6.94, 3.54, z], [end * 7.35, 4.08, z], 0.11, 0.12, ironGray, mat.gold)
      h.box([end * 7.35, 3.82, z], [0.124, 0.619, 0.122], rail, mat.gold)
    }
    h.box([s * 7.26, 4.071, track.z], [0.196, 0.22, 1.99], 0x853b2c, mat.wood)
    h.box([s * 7.15, 4.071, track.z], [0.021, 0.198, 0.74], 0xe6ddad, mat.wood)
  }
}
const ironGray = 0x433b34

function rockFace(rand: () => number, rough = 0.16) {
  const geo = new T.DodecahedronGeometry(1, 1)
  const p = geo.getAttribute('position'),
    seed = rand() * 16
  const colors = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const d =
      1 + rough * (0.39 * sin(x * 8 + seed) + 0.58 * cos(z * 7 + x * 5) + 0.34 * sin(y * 5 + z * 6))
    p.setXYZ(i, x * d, y > 0 ? y * (1 + 0.25 * (d - 1)) : y * d, z * d)
    const color = new T.Color(y > 0.39 + 0.11 * sin(z * 19 + seed) ? 0x687337 : 0x71685b)
    color.multiplyScalar((0.75 + y * 0.48) * (0.92 + 0.2 * rand()))
    colors.push(color.r, color.g, color.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  smooth(geo)
  return geo
}
function outcrop(
  c: Craft,
  rand: () => number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const stone = rockFace(rand)
  c.part(stone, [x, y, z], [w, h, d], 0xffffff, mat.stone, [
    0.076 * rand(),
    rand() * 0.25,
    0.074 * rand(),
  ])
}

function banks(h: Craft, rand: () => number) {
  // Stepped banks on either side of the torrent, with the upper terraces
  // supporting the platform, station garden and the track ends.
  for (const s of [-1, 1]) {
    const x = s < 0 ? -5.25 : 4.82 + eastWing * 0.71
    h.box([x, 1.44, -0.81], [s < 0 ? 4.67 : 5.12, 3.72, 3.46], 0x635941, mat.stone)
    for (let i = 0; i < 42; i++) {
      const a = (i * tau) / 42,
        dx = cos(a) * 2.09,
        dz = sin(a) * 1.81
      const px = x + dx,
        pz = -1.04 + dz
      const size = 0.51 + rand() * 0.64
      outcrop(h, rand, px, 1.39, pz, size, 1.68 + rand() * 0.24, size * 0.94)
    }
    for (let i = 0; i < 85; i++) {
      const a = rand() * tau,
        r = 2 + rand() * 0.82,
        dx = cos(a) * r,
        dz = sin(a) * r * 1.13
      const px = x + dx,
        pz = -0.89 + dz,
        sz = rand() * 0.76 + 0.36
      if (pz > 1.3 && s === 1) continue
      outcrop(h, rand, px, 0.48, pz, sz, 0.79 + rand() * 0.96, sz * 1.14)
    }
  }
  // Garden behind the ticket office.
  for (let i = 0; i < 42; i++) {
    const t = i * 2.4,
      r = Math.sqrt(i / 42)
    outcrop(
      h,
      rand,
      7.492 + eastWing * 0.61 + cos(t) * r * 1.137,
      0.402,
      -4.346 + sin(t) * r * 1.69,
      0.571,
      0.811 + rand() * 0.52,
      0.662,
    )
  }
  // Keep the river visible from the back of the viaduct.
  for (const s of [-1, 1])
    for (let j = 0; j < 16; j++) {
      const z = -5.45 + j * 0.234
      outcrop(
        h,
        rand,
        bridgeX + s * (1.43 + rand() * 0.44),
        0.624,
        z,
        0.51 + rand() * 0.62,
        1.19 + rand() * 0.59,
        0.5 + rand() * 0.72,
      )
    }
  // A meadow on the low west bank. Individual stepping stones bridge the height change.
  for (let j = 0; j < 63; j++) {
    const a = j * 2.4,
      r = Math.sqrt(j / 63)
    const x = -4.35 + cos(a) * r * 2.73,
      z = 2.61 + sin(a) * r * 2.11
    outcrop(h, rand, x, 0.32, z, 0.53 + rand() * 0.62, 0.57 + rand() * 0.49, 0.55 + rand() * 0.45)
  }
  h.box([-4.86, 0.565, 2.21], [3.9, 1.3, 2.41], 0x746c59, mat.stone)
  for (let j = 0; j < 15; j++) {
    const y = 1.26 + j * 0.155,
      x = -2.56 - 0.271 * j
    h.box([x, y, 1.969], [0.35, 0.2, 0.968], blocks[j % blocks.length]!, mat.stone, [0, 0, 0], true)
    h.box([x, (y - 0.1) * 0.5, 1.969], [0.327, y - 0.155, 0.92], 0x6a624e, mat.stone)
    if (j % 4 === 0) h.rod([x, y, 2.412], [x, y + 0.64, 2.412], 0.046, darkWood, mat.wood)
  }
  beam(h, [-2.53, 1.91, 2.412], [-5.89, 3.831, 2.412], 0.079, 0.085, chestnut)
  // East landing on piles, with a small stone quay beneath.
  h.box([4.84 + eastWing / 2, 1.47, 0.93], [5.2 + eastWing, 3.44, 2.21], 0x514935, mat.stone)
  h.box(
    [4.87 + eastWing * 0.65, 0.164, 4.14],
    [5.73 + eastWing * 0.68, 0.858, 3.21],
    0x6f6451,
    mat.stone,
  )
  for (let i = 0; i < 60; i++) {
    const x = 2.01 + eastWing * 0.34 + rand() * (5.6 + eastWing * 0.64)
    outcrop(
      h,
      rand,
      x,
      0.109,
      5.5 + rand() * 0.24,
      0.25 + rand() * 0.322,
      0.193 + rand() * 0.305,
      0.28 + rand() * 0.42,
    )
  }
  for (let i = 0; i < 18; i++)
    for (const s of [-1, 1]) {
      const x = s === 1 ? 7.29 + eastWing : 2.21 + eastWing * 0.34,
        z = 2.24 + i * 0.189
      outcrop(h, rand, x, 0.24, z, 0.31 + rand() * 0.471, 0.24 + rand() * 0.38, 0.306 + rand() * 0.37)
    }
}

export function viaduct(root: T.Group) {
  const rand = sequence(67291)
  const bridge = new Craft(root, 'Masonry viaduct')
  const land = new Craft(root, 'Wooded banks')
  banks(land, rand)
  // Cut the stone back below the stringers of the new jetty stairs.
  land.build().traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const g = o.geometry as T.BufferGeometry,
      p = g.attributes.position!
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i)
      if (Math.abs(x + 4.765) < 0.818 && z > 3.435)
        p.setY(i, Math.min(p.getY(i), 0.318 + 0.486 * (5.089 - z)))
    }
    smooth(g)
  })
  arcade(bridge, rand)
  const deck = new Craft(root, 'Station landing')
  for (let i = 0; i < 41; i++) {
    const x = -0.137 + i * 0.219
    deck.box(
      [x, 3.59, 1.964],
      [1.73, 0.16, 0.213],
      i % 3 ? 0x905936 : 0x7e5334,
      mat.wood,
      [0, PI / 2, 0],
      true,
    )
    for (const z of [1.18, 2.69]) deck.rod([x, 3.67, z], [x, 3.68, z], 0.012, ink, mat.gold, 0.012, 5)
  }
  deck.box([4.259, 3.376, 2.605], [8.937, 0.28, 0.211], chestnut)
  for (const x of [2.36, 3.72, 5.04, 6.51, 7.27, 8.51]) {
    const foot = x < 2 ? 0.18 : 0.58
    deck.box([x, (foot + 3.4) / 2, 2.625], [3.4 - foot, 0.19, 0.194], darkWood, mat.wood, [
      0,
      0,
      PI / 2,
    ])
    beam(deck, [x, 2.59, 2.61], [x + (x < 5 ? 0.62 : -0.62), 3.36, 2.61], 0.131, 0.17, chestnut)
    deck.box([x, foot + 0.097, 2.625], [0.282, 0.26, 0.281], rail, mat.gold)
  }
  for (const x of [-0.08, 0.74, 1.51]) {
    beam(deck, [x, 2.885, 1.396], [x, 3.339, 2.642], 0.131, 0.154, rail, mat.gold)
    deck.box([x, 3.431, 1.96], [0.172, 0.143, 1.487], darkWood)
  }
  // Plank access gallery inside the barrel, passing the small maintenance hatch.
  const path = new Craft(root, 'Service passage')
  for (let i = 0; i < 20; i++) {
    const z = -2.06 + i * 0.227
    path.box([-1.969, 1.56, z], [0.663, 0.128, 0.222], chestnut)
  }
  for (const z of [-1.9, -0.69, 0.58, 1.905]) {
    path.rod([-1.692, 1.58, z], [-1.692, 2.064, z], 0.027, rail)
    path.rod([-2.401, 1.12, z], [-1.682, 1.54, z], 0.052, rail)
  }
  path.rod([-1.69, 2.06, -1.9], [-1.69, 2.06, 1.91], 0.028, gold)
  path.box([-2.22, 1.296, 2.285], [0.526, 0.24, 0.51], 0x897b62, mat.stone)
  const lamp = new Craft(path.root, 'Inspection lantern', [-1.543, 2.26, 0.91])
  lamp.rod([0, 0.2, 0], [0, 0.847, 0], 0.013, ink)
  const paper = mat.glow.clone()
  paperLantern(lamp, [0, 0, 0], 0.86, paper)
  const glow = radiance(lamp.root, [0.17, 0, 0.02], 1.71, 0xfba038, 0.96)
  const bulb = new T.PointLight(0xffac50, 1.73, 2.86)
  lamp.root.add(bulb)
  action(lamp.build(), 'lamp', 'Service lamp')
  action(path.build(), 'passage', 'Service passage')
  deck.build()
  action(bridge.build(), 'passage', 'Stone viaduct')
  return { lamp: lamp.root, glow, bulb, paper }
}
