import * as T from 'three'
import type { Growth } from './growth'
import { dome, halls, ruin, type Frame } from './house'
import { stands } from './stands'
import { sower, type Bank } from './sow'

const [first, second] = halls as [(typeof halls)[0], (typeof halls)[0]]
const pads: [T.Vector3, number][] = [
  ...stands.map(({ room, u, s, r }): [T.Vector3, number] => [room.site(u, 0, s), r]),
  [first.site(-1.5, 0, 5.0), 0.86],
  [second.site(-0.9, 0, 6.0), 0.95],
  [dome.site(1.9, 0, 6.3), 1.0],
  [dome.site(4.2, 0, 6.9), 0.72],
]
const { sin, cos, PI } = Math

// Everything that grows here on its own. Behind the three courts it stays low.
export function garden(root: T.Object3D, sown: Growth['sown'], bank: Bank) {
  const { random, vary, put, earth, soil, litter, filled, climb, finish } = sower(2207)
  // Low planting on the earth at the foot of the walls.
  const low = ['CaladiumIvory', 'FernSilver', 'GrassBronze', 'CaladiumWine', 'FernBronze', 'Slipper']
  function border(f: Frame, from: number, to: number, s: number, step = 0.5) {
    soil((t) => [f.site(from - 0.35 + (to - from + 0.7) * t, 0, s - 0.36), f.n], to - from + 0.7, from * 3)
    for (let u = from; u < to; u += 0.11) litter(f.site(u, 0.16, s + vary(-0.3, 0.16)))
    let k = Math.floor(random() * low.length)
    for (let u = from; u < to; u += step * vary(0.75, 1.25)) {
      const name = low[k % low.length]!
      k += random() < 0.3 ? 2 : 1
      put(name, f.site(u, 0.13, s + vary(-0.18, 0.1)), vary(0.72, 1.02), f.face + vary(-0.9, 0.9))
      if (random() < 0.6)
        put(
          random() < 0.5 ? 'GrassBronze' : 'FernSilver',
          f.site(u + 0.2, 0.05, s + vary(0.16, 0.36)),
          vary(0.32, 0.5),
        )
    }
  }
  border(first, -2.7, 2.6, -first.half + 0.62)
  border(second, -3.3, 3.2, -second.half + 0.62)
  const inner = (k: number, r: number): [T.Vector3, T.Vector3] => [
    dome.ring(k, r, 0),
    dome.origin
      .clone()
      .sub(dome.ring(k, r, 0))
      .normalize(),
  ]
  soil((t) => inner(-4.9 + 10.6 * t, dome.radius - 0.26), (10.6 / 16) * 2 * PI * (dome.radius - 0.4), 5)
  for (let k = -4.4; k <= 5.1; k += 0.3) {
    litter(dome.ring(k, dome.radius - vary(0.35, 0.85), 0.16))
    if (k > 3.4) continue
    put(
      low[Math.abs(Math.round(k * 4)) % low.length]!,
      dome.ring(k + vary(-0.05, 0.05), dome.radius - vary(0.5, 0.8), 0.13),
      vary(0.72, 1.05),
    )
    if (random() < 0.6)
      put(
        random() < 0.5 ? 'GrassBronze' : 'FernSilver',
        dome.ring(k + 0.15, dome.radius - 0.98, 0.05),
        vary(0.32, 0.52),
      )
  }
  const pier = (
    f: Frame & { across(i: number): number; ribs: number; half: number },
    side: number,
    high: number,
  ) => f.site(side * (f.across(f.ribs - 1) + 0.72), high + 0.66, f.half + 0.1)
  // The orchids' own place, before the seam of the two halls.
  const shrine = new T.Vector3(-6.42, 0.95 + 0.83, 4.9)
  filled(
    shrine,
    0.9,
    1.2,
    [
      ['MothIvory', 0.1, 0.08, -0.06, 1.5, -0.5],
      ['MothBlush', -0.1, 0.08, 0.02, 1.42, 0.55],
      ['MothBlush', 0.02, 0.09, 0.1, 1.05, -0.15],
      ['Cattleya', 0.2, 0, 0.1, 0.85, 0.5],
      ['Slipper', -0.18, 0.09, 0.1, 0.85, -0.4],
      ['Nepenthes', -0.16, 0.1, -0.14, 0.95, -0.7],
      ['CaladiumIvory', 0.05, -0.02, -0.18, 0.9, 0.2],
      ['FernSilver', 0, 0.16, 0, 0.5],
    ],
    13,
  )
  filled(pier(second, 1, 1.35), second.face, 0.95, [
    ['MothIvory', 0, 0.1, 0.02, 1.15, 0],
    ['MothBlush', 0.08, 0.1, -0.08, 0.9, 1.1],
    ['FernBronze', 0, 0.16, 0, 0.42],
  ])
  // The queen of the night. All year she is a few flat stems and three shut buds.
  const queen = dome.site(2.15, 1.0, 2.45)
  filled(
    queen,
    dome.face + 0.2,
    1,
    [
      ['NightCactus', 0, 0, 0, 1],
      ['NightBud', 0, 0, 0, 1],
      ['FernSilver', 0, 0.15, 0, 0.3],
    ],
    5,
  )
  const top = (k: number) => dome.ring(k, dome.radius + 0.12, 1.5)
  put('Nepenthes', top(11), 1.05, dome.face - 0.5)
  put('CaladiumWine', top(11).add(new T.Vector3(0.1, 0, 0.14)), 0.62, dome.face)
  put('Cattleya', top(5), 1.2, dome.face + 0.2)
  put('FernBronze', top(5).add(new T.Vector3(0.1, -0.04, -0.12)), 0.75)
  for (const k of [5, 11])
    earth(top(k).add(new T.Vector3(0, 0.02, 0)), dome.face - (2 * PI * k) / 16, 0.34, 0.5, 0.45)

  // The steps on the left: a thicket that comes down to the water.
  const gate = (u: number, y: number, s: number) => first.site(-3.02 - u, y, s)
  earth(gate(0.5, 0.0, -2.2), first.face, 1.5, 1.6, 0.85)
  earth(gate(0.6, 0.0, 2.3), first.face, 1.25, 1.2, 0.62)
  for (let i = 0; i < 60; i++) {
    const a = vary(0, 2 * PI),
      d = 0.75 * Math.sqrt(random())
    litter(
      gate(
        0.55 + d * cos(a),
        0.05 + (i % 2 ? 0.17 : 0.24) * (1 - d * d),
        (i % 2 ? 2.3 : -2.2) + 0.7 * d * sin(a),
      ),
    )
  }
  put('FernTree', gate(0.6, 0.2, -2.3), 0.72)
  put('MothBlush', gate(0.75, 0.2, -1.6), 1.15, first.face - 0.3)
  put('CaladiumWine', gate(1.0, 0.16, -1.9), 1.1)
  put('Trumpets', gate(1.35, 0.06, -2.6), 1.1)
  put('Cattleya', gate(0.75, 0.14, 2.1), 1.05, first.face - 0.2)
  put('CaladiumIvory', gate(0.4, 0.13, 2.6), 1.1, first.face)
  put('FernBronze', gate(1.0, 0.07, 2.7), 1.05)
  put('GrassBronze', gate(1.5, 0.06, 2.2), 1.2)
  put('GrassBronze', gate(1.4, 0.06, -1.7), 1.1)
  put('FernSilver', gate(1.25, 0.08, 1.8), 0.7)
  put('GrassBronze', gate(0.35, 0.12, 1.75), 0.75)
  put('Slipper', gate(1.05, 0.12, 2.25), 0.9, first.face - 0.4)

  // The far hall belongs to the plants. A tree fern has gone through its roof.
  const wild = (u: number, y: number, s: number) => ruin.site(u, y, s)
  earth(wild(2.7, 0.0, -1.0), ruin.face, 1.7, 2.3, 1.7)
  earth(wild(4.1, -0.05, -0.6), ruin.face, 1.6, 1.9, 1.3)
  const root_ = wild(2.75, 0.3, -1.0)
  put('FernTrunk', root_, 1.12, 0.6)
  const crown = new T.Vector3(0.05, 3.5, 0.18)
    .multiplyScalar(1.12)
    .applyAxisAngle(new T.Vector3(0, 1, 0), 0.6)
    .add(root_)
  put('FernTree', crown.clone().add(new T.Vector3(0, -0.12, 0)), 1.18)
  put('FernTree', wild(4.0, 0.3, -1.4), 0.8)
  put('FernBronze', wild(2.5, 0.45, -0.1), 1.2)
  put('Trumpets', wild(4.5, 0.15, 0.1), 1.2)
  put('MothBlush', wild(3.3, 0.42, 0.25), 1.15, ruin.face + 0.4)
  put('CaladiumWine', wild(4.0, 0.24, 0.6), 1.15)
  put('CaladiumIvory', wild(2.4, 0.2, 0.75), 1.1)
  put('GrassBronze', wild(4.8, 0.06, 0.7), 1.3)
  put('GrassBronze', wild(5.1, 0.06, -0.8), 1.4)
  put('Nepenthes', wild(4.6, 0.2, -1.0), 1.15)
  // What grows between the slabs around the bench.
  put('CaladiumWine', wild(-1.95, 0.1, -0.8), 0.95)
  put('MothIvory', wild(1.15, 0.4, -0.35), 1.05, ruin.face - 0.3)
  put('GrassBronze', wild(1.5, 0.3, 0.2), 0.8)
  put('Slipper', wild(0.95, 0.4, 0.12), 1, ruin.face)
  earth(wild(1.35, 0.3, -0.3), ruin.face, 0.6, 0.9, 0.6)

  // Pitchers and grasses at the edge of the open floor.
  for (const [u, s, size] of [
    [-1.55, first.half + 0.32, 0.82],
    [0.55, first.half + 0.32, 0.62],
  ] as const)
    put('Trumpets', first.site(u, 0.06, s), size)
  put('Trumpets', second.site(-1.0, 0.06, second.half + 0.3), 0.78)
  put('GrassBronze', second.site(-0.62, 0.06, second.half + 0.4), 0.9)
  put('GrassBronze', second.site(1.5, 0.06, second.half + 0.3), 0.8)
  put('Trumpets', dome.ring(5.6, 4.45, 0.05), 0.95)
  put('CaladiumIvory', dome.ring(6.0, 4.5, 0.05), 0.85)
  put('FernSilver', dome.ring(9.7, 4.5, 0.05), 0.7)
  put('Trumpets', dome.ring(10.4, 4.5, 0.05), 0.85)

  // Pads and lilies on the black water.
  for (const [at, size] of pads) put('Victoria', at.clone().setY(0.035), size, vary(0, 6))
  const taken: [number, number, number][] = pads.map(([p, r]) => [p.x, p.z, r + 0.08])
  const free = (x: number, z: number, r: number) =>
    taken.every(([a, b, q]) => Math.hypot(x - a, z - b) > (r + q) * 0.93)
  const rafts: [T.Vector3, number, number][] = [
    [first.site(-2.6, 0, 3.6), 1.5, 12],
    [first.site(1.6, 0, 4.6), 1.6, 13],
    [first.site(0.3, 0, 0.6), 1.9, 9],
    [second.site(-1.4, 0, 4.4), 1.7, 13],
    [second.site(2.4, 0, 6.0), 2.0, 15],
    [second.site(0.6, 0, 0.9), 2.1, 9],
    [dome.site(-0.6, 0, 6.6), 2.1, 16],
    [dome.site(1.4, 0, 1.6), 2.4, 11],
    [dome.site(5.6, 0, 5.2), 1.7, 12],
    [ruin.site(2.6, 0, 3.4), 1.6, 10],
    [first.site(-4.4, 0, 1.0), 1.4, 7],
  ]
  let bloom = 0
  for (const [c, wide, count] of rafts)
    for (let i = 0, tries = 0; i < count && tries < 220; tries++) {
      const a = vary(0, 2 * PI),
        d = wide * Math.sqrt(random()),
        r = vary(0.17, 0.4)
      const x = c.x + d * cos(a),
        z = c.z + d * sin(a)
      if (!free(x, z, r)) continue
      taken.push([x, z, r])
      i++
      put(random() < 0.55 ? 'PadBronze' : 'PadPlum', new T.Vector3(x, 0.012, z), r)
      if (i % 4 === 2) {
        const t = vary(0, 2 * PI),
          p = new T.Vector3(x + cos(t) * (r + 0.13), 0.0, z + sin(t) * (r + 0.13))
        if (!free(p.x, p.z, 0.12)) continue
        taken.push([p.x, p.z, 0.16])
        put(['LilyBlush', 'LilyWine', 'LilyBlush', 'LilyBud'][bloom++ % 4]!, p, vary(0.9, 1.3))
      }
    }

  // Petals have been falling for years.
  for (let i = 0; i < 130; i++) {
    const f = [first, second, dome][i % 3]!
    const p = f.site(vary(-3.4, 3.8), 0.02, vary(-1.5, 6.4))
    if (free(p.x, p.z, 0.02))
      put('LoosePetal', p, vary(0.7, 1.3), vary(0, 6), vary(-0.15, 0.15), vary(-0.2, 0.2))
  }

  const forward = (f: Frame) => f.n
  const legs = (f: typeof first, i: number, side: number, from: number, to: number) =>
    Array.from({ length: 9 }, (_, k) => {
      const t = from + ((to - from) * k) / 8
      return t < 0
        ? f.site(f.across(i), f.eaves * (1 + t) + 0.1, side * f.half)
        : f.arch(i, side < 0 ? t : 180 - t)
    })
  climb(legs(first, -0.54, 1, -1, 74), first.u.clone().negate().add(first.n), 300, 0.2)
  climb(legs(first, -0.54, -1, -1, 42), first.u.clone().negate(), 170, 0.2)
  climb(legs(first, 4.54, 1, -0.6, 36), first.n, 130, 0.16)
  climb(legs(second, -0.54, 1, -0.6, 66), second.n, 170, 0.17)
  climb(legs(second, 5, -1, -0.9, 60), second.n, 170, 0.17)
  climb(legs(second, 5, -1, 60, 140), second.u, 110, 0.13)
  for (const [i, end, n] of [
    [0, 92, 260],
    [1, 66, 240],
    [2, 34, 170],
  ] as const)
    climb(legs(ruin as unknown as typeof first, i, -1, -0.9, end), forward(ruin), n, 0.2, 0.4)
  const rib = (k: number, end: number) => [
    dome.ring(k, dome.radius, 0.5),
    dome.ring(k, dome.radius, 1.6),
    ...Array.from({ length: 7 }, (_, j) => dome.skin(k, (end * j) / 6)),
  ]
  const outwards = (p: T.Vector3) => p.clone().sub(dome.origin).setY(0).normalize()
  climb(rib(5, 0.62), outwards, 260, 0.19)
  climb(rib(6, 0.34), outwards, 190, 0.19, 0.4)
  climb(rib(10, 0.27), outwards, 170, 0.18, 0.4)
  climb(rib(11, 0.5), outwards, 210, 0.18)
  climb(
    Array.from({ length: 9 }, (_, j) =>
      dome.ring(5 - j * 0.32, dome.radius + 0.12, dome.wall + 0.06 + 0.05 * sin(j * 2)),
    ),
    outwards,
    150,
    0.14,
  )
  // Orchids that found a hold high up on the iron.
  const perch = (p: T.Vector3, name: string, yaw: number, size: number) => {
    put(name, p, size, yaw, 0.35)
    put('AirRoots', p, size, yaw)
    put('FernSilver', p.clone().add(new T.Vector3(0, -0.03, 0)), size * 0.42)
  }
  perch(first.arch(4.54, 152).addScaledVector(first.n, 0.12), 'MothBlush', first.face + 0.25, 0.9)
  perch(second.arch(-0.54, 158).addScaledVector(second.n, 0.12), 'MothIvory', second.face - 0.2, 0.95)
  perch(first.site(first.across(4.54), first.eaves + 0.12, 0.3), 'Cattleya', first.face - 0.4, 0.95)
  const seam = (hall: typeof first, i: number, y: number) => hall.site(hall.across(i), y, hall.half + 0.12)
  perch(seam(first, 4.54, 3.15), 'MothBlush', 1.35, 1.2)
  perch(seam(second, -0.54, 2.75), 'Nepenthes', 0.95, 0.95)
  perch(seam(second, -0.54, 3.85), 'MothIvory', 0.75, 1.15)
  perch(seam(first, 4.54, 4.1).addScaledVector(first.n, -0.35), 'Cattleya', 1.2, 0.8)
  perch(first.arch(-0.54, 140).addScaledVector(first.n, 0.12), 'MothIvory', first.face - 0.5, 0.95)
  perch(
    dome.skin(6, 0.33).addScaledVector(outwards(dome.skin(6, 0.33)), 0.1),
    'MothBlush',
    dome.face + 0.7,
    0.95,
  )
  perch(
    dome.skin(10, 0.27).addScaledVector(outwards(dome.skin(10, 0.27)), 0.1),
    'Cattleya',
    dome.face - 0.5,
    1,
  )
  perch(ruin.arch(1, 64), 'MothIvory', ruin.face + 0.3, 1)

  finish(root, sown, bank)
}
