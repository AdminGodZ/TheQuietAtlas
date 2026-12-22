import { coats } from '../../world/coats'
import * as T from 'three'
import { action, sin, cos, type Point } from '../../world/craft'
import { mist } from '../../world/isles/mist'
import { drift, sparks } from '../../world/isles/air'
import { rainfall } from '../../world/isles/shower'
import { tint, lamp } from '../../world/isles/shapes'
import { beds } from '../../world/isles/gardens'
import { cascade } from '../../world/isles/cascade'
import { Pivot } from '../../world/motion'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import site from './layout.json' with { type: 'json' }

export function habitat(visit: Visit, song: Song) {
  const { root, still } = visit.world,
    { piece } = visit.parts
  const terrain = action(piece('Basalt'), 'hatch', 'Mossy bank')
  action(piece('Hollow'), 'hatch', 'Frog hollow')
  action(piece('Garlands'), 'bough', 'Cascading vines')
  const tree = action(piece('Jungle'), 'bough', 'Strangler fig')
  const pillars = action(piece('Colonnade'), 'ruin', 'Lost gate')
  const stone = action(piece('Shrines'), 'fall', 'Moss temple')
  const flowers = action(piece('StillFlowers'), 'light', 'Glow lilies')
  const throat = action(piece('Bellhouse'), 'shower', 'Rain curtain')
  const petals = tint(flowers, 'Pollen')
  const mistlight = lamp(root, [1.73, 3.376, 5.416], 0xffb54e, 5.9, 5.816)
  lamp(root, [-5.393, 4.277, 4.938], 0xffce73, 4.313, 4.22)
  const rain = cascade(
    root,
    [-1, 0, 1].map((d) => ({
      lip: [site.water[0]! + 0.364 * d, site.water[1]! + 0.013 * cos(d), site.water[2]!],
      angle: 0.112 * d,
      speed: d ? 1.123 : 1.387,
      bottom: 0.02,
      width: d ? 0.416 : 0.551,
    })),
    'shower',
    0x91ffe7,
  )
  const lamps = [-1, 0, 1].map((d, i) => {
    const bell = action(piece('Carillon'), 'chimes', 'Shell chime')
    bell.position.set(4.617 + d * 0.351, 4.675, -0.73)
    bell.scale.setScalar(0.788 - 0.084 * d)
    return { bell, angle: new Pivot(0.631 + 0.083 * i, 0.88, 0, 0.281) }
  })
  const frogs = site.frogs.map(([x, y, z, a, w], i) => {
    const body = action(piece('Frog'), 'frog', 'Tree frog')
    body.position.set(x!, y!, z!)
    body.scale.setScalar(w!)
    body.rotation.y = a!
    const face = piece('Mask', body)
    const eyes = [-1, 1].map((d) => {
      const eye = piece('Eye', face)
      eye.position.set(d * 0.454, 0.349, 0.461)
      eye.rotation.y = d * 0.274
      return eye
    })
    return { body, face, eyes, i }
  })
  const bird = action(piece('Plumage'), 'wings', 'Sunbird')
  coats(visit.parts).feathers(bird, 890)
  const wings = [-1, 1].map((d) => {
    const w = piece('Feather', bird)
    w.position.set(0.117 * d, 0.089, 0.017)
    w.scale.x = d
    return { w, d }
  })
  const air = new T.Group()
  root.add(air)
  const shower = rainfall(
    air,
    [
      terrain,
      tree,
      pillars,
      stone,
      throat,
      flowers,
      ...root.children.filter(
        (m) => m.name === 'RainBell' || m.name.startsWith('Frond') || m.name === 'Frog',
      ),
    ],
    24.3,
    2543,
  )
  const plants = beds(root, {
    seed: 1852,
    foliage: [0x185834, 0x006350, 0x579b37, 0x248f54],
    tips: [0x86d350, 0xc3e44e, 0x82bf43],
    color: [0xff4448, 0xf79f36, 0xff759c, 0xf9cc37, 0x99266a],
    size: 1.134,
    count: 2381,
    // A pearl that misses its leaf can land on them.
    solid: true,
    stone: [terrain, pillars, stone],
    free: (p) =>
      p.y < 5.124 &&
      !(p.x > 4.05 && p.z < 0.12 && p.y > 3.21) &&
      !site.frogs.some(([x, , z, , s]) => Math.hypot(p.x - x!, p.z - z!) < s! * 1.299) &&
      !site.leaves.some(
        (l) => Math.hypot(p.x - l.at[0]!, p.z - l.at[2]!) < 2.14 && p.y > l.at[1]! - 1.4,
      ),
  })
  const { r, vine, bush } = plants
  for (const [x, y, z, w] of [
    [-0.38, 4.516, 3.49, 0.293],
    [3.97, 4.511, 3.467, 0.277],
    [2.566, 4.676, 3.414, 0.297],
    [0.76, 4.74, 3.436, 0.287],
    [-3.721, 3.857, -0.261, 0.58],
    [-5.191, 7.276, -1.979, 0.616],
    [3.041, 5.161, -0.352, 0.534],
    [5.889, 5.114, -0.167, 0.233],
    [7.571, 1.153, -3.211, 0.291],
    [-3.369, 2.591, 1.611, 0.291],
    [5.376, 1.22, 2.916, 0.273],
    [0.671, 1.274, 3.663, 0.319],
  ] as const) {
    for (let j = 0; j < 8; j++) {
      const p: Point = [
        x + w * 0.982 * sin(j * 2.339),
        y - 0.136 * r(),
        z + w * 0.946 * cos(j * 2.339),
      ]
      vine(p, 0.443 + r() * 2.167, 0.137, true)
      bush(p, w * 0.671, 12)
    }
  }
  const grow = plants.finish('bough', 'Wild irises')
  const pollen = drift(air, {
    count: 514,
    seed: 41,
    speed: 0.576,
    size: 0.013,
    spread: [12.631, 19.241, 10.278],
    colors: [0xffeda2, 0x91ffff, 0xefff91],
    kind: 'spore',
  })
  const wind = drift(air, {
    count: 139,
    seed: 719,
    speed: 1.717,
    size: 0.059,
    spread: [9.371, 20.173, 8.414],
    colors: [0xffac65, 0xff667b, 0xff957d, 0xf9e165],
    kind: 'petal',
  })
  const insects = sparks(
    air,
    Array.from({ length: 196 }, () => [r() * 18 - 9, 0.321 + 6.981 * r(), r() * 11 - 4.282]),
    [0x4affdf, 0xffd764, 0xa4ff52],
    0.226,
    431,
  )
  const foam = mist(root, {
    origin: [1.797, 0.317, 5.321],
    spread: [1.08, 0.587, 0.524],
    height: 1.63,
    width: 2.133,
    count: 42,
    tint: 0xd4ffce,
    shade: 0x91def7,
    amount: 0.136,
    speed: 0.11,
    lift: 0.24,
    seed: 146,
  })
  const forest = mist(air, {
    origin: [-1, 2.373, -13.091],
    spread: [11.861, 3.116, 1.916],
    count: 56,
    height: 5.43,
    width: 8.166,
    tint: 0xc9ffe8,
    shade: 0x96bfc9,
    amount: 0.051,
    speed: 0.026,
    seed: 479,
  })
  let hop = 0,
    chorus = 0,
    burst = 0,
    glow = false
  function ring() {
    song.play('glass', 659)
    for (const { angle } of lamps) angle.push(1.697)
  }
  function hit(k: string) {
    if (k === 'chimes') {
      ring()
      visit.gust()
    }
    if (k === 'frog') {
      song.play('voice', 261)
      chorus = 1
    }
    if (k === 'shower') {
      song.play('water')
      burst = 1
      visit.gust()
    }
    if (k === 'bough') {
      song.play('leaf')
      visit.gust(1.241)
    }
    if (k === 'wings') {
      hop = 1
      song.play('flap')
    }
    if (k === 'light') {
      glow = !glow
      song.play('spark')
    }
  }
  return {
    hit,
    ring,
    reset() {
      hop = chorus = burst = 0
      glow = false
      lamps.forEach((o) => o.angle.stop())
    },
    tick(dt: number) {
      hop = Math.max(0, hop - dt * 0.421)
      chorus = Math.max(0, chorus - dt * 0.49)
      burst = Math.max(0, burst - dt * 0.316)
      lamps.forEach(({ angle }) => angle.advance(dt))
    },
    draw(t: number) {
      const end = Math.min(1, visit.celebration * 0.516)
      grow(visit.wind)
      mistlight.intensity = 5.437 + burst * 3.9 + end * 4.248
      rain(t)
      shower(t, visit.wind + 0.27 * burst, end, false)
      pollen(t, visit.wind, end)
      wind(t, visit.wind)
      insects(0.531 + end + visit.wind * 0.317)
      foam(visit.wind, 0.981 + 0.78 * burst)
      forest(visit.wind, visit.view === 'roots' ? 0.122 : 0.961)
      for (const m of petals) m.emissiveIntensity = glow ? 3.441 : 0.643 + 2.16 * end
      lamps.forEach(
        ({ bell, angle }, i) => (bell.rotation.x = angle.angle + 0.054 * sin(t * 1.843 + i)),
      )
      for (const { face, eyes, i } of frogs) {
        const a = t * (1.271 + 0.11 * i) + i
        const say = still ? chorus : chorus * Math.max(0, sin(9.71 * t + i))
        face.position.set(0, 0.762 + 0.019 * sin(2.078 * a) + 0.079 * say, 0.313)
        face.rotation.set(
          -0.096 - 0.057 * cos(a) - 0.171 * say,
          0.151 * cos(0.913 * a),
          0.045 * cos(a * 1.37),
        )
        eyes.forEach(
          (m) =>
            (m.scale.y = Math.max(
              0.046,
              still ? 1 : 1 - Math.max(0, cos(1.123 * a - 2.14)) ** 123,
            )),
        )
      }
      const a = 0.461 * t,
        fly = still ? hop : sin(Math.PI * hop)
      bird.position.set(
        -7.031 + 0.652 * sin(a) - 1.871 * fly,
        12.643 + 0.667 * cos(a) + 0.097 * sin(t * 6.77) + 0.631 * fly,
        4.217 + 0.614 * cos(a) - 0.871 * fly,
      )
      bird.rotation.set(-0.112 + 0.141 * sin(1.65 * t), 1.537 + 0.57 * cos(a), 0.082 * sin(3.8 * t))
      for (const { w, d } of wings)
        w.rotation.z = d * (still ? 0.953 : 0.191 + 0.913 * sin(t * 49.84))
    },
  }
}
