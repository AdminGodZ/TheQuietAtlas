import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import { clamp } from '../../world/motion'
import { hz } from '../../world/isles/sound'
import { glide, phase } from '../../world/isles/travel'
import type { Bits } from './bits'
import { bunting } from './bunting'
import { flock } from './flock'
import { places } from './places'

// How long the feast takes until the seal is given. It goes on after that.
export const lasting = 8.5
type Guest = {
  who: string
  at: [number, number, number]
  // Which way they look, and when they come out of the door.
  yaw: number
  from: number
  // Two who dance go round this point together.
  round?: [number, number]
}
const guests: Guest[] = [
  { who: 'Girl', at: [5.75, 2.82, -2.3], yaw: 0.1, from: 2.2 },
  { who: 'Boy', at: [12.95, 2.41, 3.5], yaw: -0.3, from: 1.9 },
  { who: 'Grandmother', at: [12.35, 2.45, 3.6], yaw: -0.2, from: 2.1 },
  { who: 'Milkmaid', at: [9.35, 2.74, 5.1], yaw: -0.3, from: 2.4 },
  { who: 'Baker', at: [4.45, 1.97, 6.55], yaw: 0.0, from: 2.6 },
  { who: 'Milkmaid', at: [2.45, 2.93, -4.0], yaw: 0, from: 2.7, round: [2.6, -3.85] },
  { who: 'Boy', at: [2.75, 2.93, -3.7], yaw: 0, from: 2.8, round: [2.6, -3.85] },
  { who: 'Player', at: [-1.05, 1.92, 6.75], yaw: -0.15, from: 3 },
  { who: 'Girl', at: [1.1, 1.96, 6.0], yaw: 0, from: 3.1, round: [1.35, 6.0] },
  { who: 'Baker', at: [1.6, 1.96, 6.0], yaw: 0, from: 3.2, round: [1.35, 6.0] },
  { who: 'Milkmaid', at: [-1.35, 2.36, 0.62], yaw: 0.1, from: 3.0 },
  { who: 'Boy', at: [-4.95, 2.36, 1.15], yaw: 0.2, from: 3.3 },
  { who: 'Grandmother', at: [-5.7, 2.36, 1.75], yaw: 0.3, from: 3.4 },
  { who: 'Girl', at: [-6.3, 2.36, 1.9], yaw: 0.4, from: 3.6 },
  { who: 'Baker', at: [-9.0, 1.36, 4.25], yaw: 0.2, from: 3.8 },
]
// They cannot see the village either. They were asleep on it all the time.
const cats: [number, number, number, number][] = [
  [3.05, 4.5, -1.62, 0.4],
  [11.55, 2.74, -1.3, -0.6],
  [-6.75, 2.36, 0.9, 1.1],
]
const sea = new T.CatmullRomCurve3(
  [
    [19, 14.5],
    [13, 13],
    [8, 11.9],
    [4.6, 10.9],
    [2.6, 10.1],
  ].map(([x, z]) => new T.Vector3(x, 0.02, z)),
)
const paper = [0xe93a50, 0xf6c64a, 0x3f86d0, 0xfff6e2, 0x43a07a, 0xf07b8e, 0xb48be0]
const confetti = {
  up: 6.5,
  out: 3.4,
  wide: 0.5,
  size: 0.13,
  life: 4.6,
  heavy: 6,
  drag: 2.1,
  flutter: 1,
  colours: paper,
}

const drizzle = {
  ...confetti,
  up: 0,
  out: 0.5,
  wide: 13,
  tall: 2,
  size: 0.15,
  life: 8,
  heavy: 4.2,
  drag: 2.6,
}

export function feast(v: Visit, audio: Song, bits: Bits) {
  const { root } = v.world
  const group = new T.Group()
  group.name = 'Feast'
  group.visible = false
  root.add(group)
  // Everybody of one kind is drawn at once.
  const crowd = [...new Set(guests.map((g) => g.who))].map((who) => {
    const list = guests.filter((g) => g.who === who)
    return { list, meshes: cast(who, list.length) }
  })
  const sleepers = cast('Cat', cats.length)
  function cast(name: string, count: number) {
    const one = v.parts.piece(name, new T.Group())
    one.updateWorldMatrix(false, true)
    const all: { mesh: T.InstancedMesh; own: T.Matrix4 }[] = []
    one.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const mesh = new T.InstancedMesh(o.geometry, o.material, count)
      mesh.castShadow = mesh.receiveShadow = true
      mesh.frustumCulled = false
      mesh.raycast = () => {}
      mesh.name = name
      group.add(mesh)
      all.push({ mesh, own: o.matrixWorld.clone() })
    })
    return all
  }
  const boat = new T.Group()
  v.parts.piece('Boat', boat)
  const captain = v.parts.piece('Captain', boat)
  captain.position.set(-0.75, 0.06, 0)
  captain.rotation.y = Math.PI / 2
  boat.traverse((o) => (o.raycast = () => {}))
  group.add(boat)
  const flags = bunting(root)
  const above = flock(root)

  const move = new T.Matrix4(),
    spin = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0),
    spot = new T.Vector3(),
    size = new T.Vector3(),
    way = new T.Vector3(),
    tilt = new T.Euler()
  const place = (all: ReturnType<typeof cast>, i: number) => {
    for (const { mesh, own } of all) mesh.setMatrixAt(i, move.compose(spot, spin, size).multiply(own))
  }
  function guest(g: Guest, i: number, all: ReturnType<typeof cast>, s: number, still: boolean) {
    const f = clamp((s - g.from) / 0.5, 0, 1)
    const t = still ? 0 : s + g.from * 1.7
    // Out of the door with a hop, and hardly down again before the next one.
    const hop = Math.abs(Math.sin(t * 4.6)) * 0.13 * f + Math.sin(Math.PI * f) * 0.3
    spot.fromArray(g.at)
    let yaw = g.yaw + 0.35 * Math.sin(t * 2.3)
    if (g.round) {
      const [x, z] = g.round
      const a = Math.atan2(g.at[2] - z, g.at[0] - x) + t * 2.6
      const r = Math.hypot(g.at[0] - x, g.at[2] - z) + 0.12
      spot.set(x + Math.cos(a) * r, g.at[1], z + Math.sin(a) * r)
      yaw = -a - Math.PI / 2 - 0.35
    }
    spot.y += hop * (g.who === 'Player' || g.who === 'Grandmother' ? 0.35 : 1)
    spin.setFromEuler(tilt.set(0, yaw, (still ? 0 : 0.12) * Math.sin(t * 4.6 + 0.6), 'YXZ'))
    size.setScalar(f <= 0 ? 0.0001 : 1.12 * f * (1 + 0.5 * Math.sin(Math.PI * f) * (1 - f)))
    size.y *= 1 + (still ? 0 : 0.06 * Math.sin(t * 9.2))
    place(all, i)
  }

  // What happens once: a sound, a handful of paper.
  const { at, tall } = places.tower
  const roof = { x: at[0], y: at[1] + tall + 1.6, z: at[2] }
  const bell = (n: number) => () => audio.play('chime', hz(n))
  const throw_ = (x: number, y: number, z: number, count: number) => () =>
    bits.burst({ x, y, z }, { ...confetti, count })
  const events: [number, () => void][] = [
    [0.05, () => audio.play('ignition')],
    [0.95, () => audio.play('lamp')],
    [
      1,
      () =>
        bits.burst(
          { ...roof, y: roof.y - 0.8 },
          {
            count: 60,
            up: 2.4,
            out: 3,
            size: 0.07,
            life: 1.2,
            heavy: 4,
            drag: 2,
            colours: [0xffd27a, 0xffa040],
            shine: 1,
          },
        ),
    ],
    [1.7, bell(67)],
    [2.3, bell(72)],
    [2.9, bell(76)],
    [3.3, throw_(roof.x, roof.y, roof.z, 130)],
    [3.5, bell(79)],
    [4.0, throw_(6.1, 10.2, -3, 110)],
    [4.1, bell(76)],
    [4.6, throw_(-1, 10, -0.6, 120)],
    [4.7, bell(79)],
    [5.2, throw_(-4.4, 10, -0.2, 120)],
    [5.3, bell(84)],
    [5.9, throw_(4, 5.2, 5.4, 90)],
    [6.1, () => audio.play('boat')],
    [6.7, throw_(-9, 8, 1, 90)],
    [7.1, bell(84)],
    [7.3, throw_(roof.x, roof.y, roof.z, 130)],
  ]
  let before = 0,
    wake = 0,
    shower = 0
  return {
    // How far the last light has got, for whoever has to draw it.
    dawn() {
      const s = v.ending ? v.celebration : 0
      return { flown: s / 0.95, bright: clamp((s - 0.95) * 2, 0, 1), back: clamp((s - 1) / 3.2, 0, 1) }
    },
    get now() {
      return v.ending ? v.celebration : 0
    },
    draw() {
      const s = v.ending ? v.celebration : 0
      const { still } = v.world
      group.visible = s > 1.4
      flags(glide(clamp((s - 1.9) / 3.4, 0, 1)))
      above(phase(s, 1.6, 6.4), phase(s, 0.9, 2) * (1 - 0.45 * phase(s, 5, 8)), s)
      if (s < before) before = 0
      if (!still) for (const [at, act] of events) if (before < at && s >= at) act()
      before = s
      if (!group.visible) return
      // And then a weather nobody has ever turned up here: it rains paper.
      if (!still && s > 3.6 && s < 40 && s > shower) {
        shower = s + 0.2
        const many = Math.round(34 * phase(s, 3.4, 5) * (1 - 0.75 * phase(s, 11, 16)))
        bits.burst({ x: 1.5, y: 13.5, z: -0.6 }, { ...drizzle, count: many })
      }
      for (const { list, meshes } of crowd) {
        list.forEach((g, i) => guest(g, i, meshes, s, still))
        for (const { mesh } of meshes) mesh.instanceMatrix.needsUpdate = true
      }
      cats.forEach(([x, y, z, yaw], i) => {
        spot.set(x, y, z)
        spin.setFromAxisAngle(up, yaw)
        size.setScalar(Math.max(0.0001, 1.1 * phase(s, 2.2 + i * 0.4, 2.8 + i * 0.4)))
        place(sleepers, i)
      })
      for (const { mesh } of sleepers) mesh.instanceMatrix.needsUpdate = true
      // The last guest comes over the sea, and slows down before the stairs.
      const f = clamp((s - 2.4) / 5, 0, 1)
      const along = 1 - (1 - f) ** 2.2
      sea.getPointAt(along, boat.position)
      sea.getTangentAt(Math.min(0.999, along), way)
      boat.rotation.set(
        still ? 0 : 0.05 * Math.sin(s * 1.9),
        Math.atan2(-way.z, way.x) - 0.5 * phase(f, 0.7, 1),
        still ? 0 : 0.035 * Math.sin(s * 1.4 + 1),
        'YXZ',
      )
      boat.position.y += still ? 0 : 0.03 * Math.sin(s * 1.7)
      captain.position.y = 0.06 + (still ? 0 : 0.05 * Math.abs(Math.sin(s * 3.2)))
      captain.rotation.y = Math.PI / 2 + phase(f, 0.6, 1) * 0.9
      if (!still && f < 1 && s > wake) {
        wake = s + 0.32
        v.world.ripple?.(boat.position.x, boat.position.z)
      }
      if (s < 2) wake = shower = 0
    },
  }
}
