import * as T from 'three'
import { Physics, box, yAxis } from '../../physics/world'
import { grips, hinge } from '../../world/isles/motion'
import { launch } from '../../world/isles/boat'
import { warp } from '../../world/cord'
import { lamp, tint, touch } from '../../world/isles/shapes'
import { action, Craft, cos, sin, radiance, type Point } from '../../world/craft'
import { mist } from '../../world/isles/mist'
import { drift, sparks } from '../../world/isles/air'
import { braziers } from './temple'
import { beds } from '../../world/isles/gardens'
import type { Song } from '../../world/isles/sound'
import type { Visit } from '../../world/isles/stage'
import layout from './layout.json' with { type: 'json' }

function flight(root: T.Group) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.653 })
  const dark = 0x0c2844,
    white = 0xfff3c7
  const flock = Array.from({ length: 5 }, () => {
    const bird = new Craft(root, 'Ibis')
    bird.ball([0, 0, 0], [0.184, 0.157, 0.496], white, m)
    bird.line(
      [
        [0, 0, 0.229],
        [0, 0.112, 0.36],
        [0, 0.084, 0.624],
        [0, 0.09, 0.723],
      ],
      0.077,
      white,
      m,
    )
    bird.ball([0, 0.086, 0.78], [0.118, 0.117, 0.173], dark, m)
    bird.line(
      [
        [0, 0.08, 0.84],
        [0, 0.019, 1.056],
        [0, -0.079, 1.216],
        [0, -0.19, 1.319],
      ],
      0.031,
      0xc85d26,
      m,
    )
    const wings = [-1, 1].map((d) => {
      bird.rod([0.07 * d, 0, -0.291], [0.06 * d, -0.079, -0.797], 0.021, 0xff9f4f, m, 0.009, 6)
      bird.ball([0.071 * d, 0.121, 0.832], [0.024, 0.018, 0.026], 0xffaf45, m)
      const group = new Craft(bird.root, 'Pinions', [d * 0.111, 0.039, 0.04])
      for (let j = 0; j < 14; j++) {
        group.ball(
          [d * (0.053 + j * 0.076), 0.031 * sin(j * 0.241), -0.06 - 0.111 * (j / 14) ** 2],
          [0.103, 0.034, 0.357 - j * 0.008],
          j < 9 ? white : dark,
          m,
          [0, -d * (0.063 + j * 0.046), 0],
        )
      }
      return { wing: group.build(), d }
    })
    return { body: action(bird.build(), 'falcon', 'River bird'), wings }
  })
  return (t: number, gust: number) => {
    for (const [i, { body, wings }] of flock.entries()) {
      const a = t * 0.204 - 0.193 * i + 2.134
      const s = i % 2 ? 1.164 : 0.982
      body.position.set(
        13.714 * s * sin(a),
        12.214 + 1.913 * sin(a * 2.089 - 0.426) + 0.297 * i + gust,
        14.117 * s * cos(a),
      )
      body.rotation.set(-0.176 * cos(a * 2.087), a + Math.PI * 0.5, 0.136 + 0.131 * sin(a), 'YXZ')
      for (const { d, wing } of wings)
        wing.rotation.z =
          d *
          (0.14 +
            0.163 * sin(a) +
            (0.181 + 0.356 * Math.max(0, cos(a * 5))) * sin(t * 6.167 + i * 0.762))
    }
  }
}

export function sunset(v: Visit, song: Song) {
  const { world } = v,
    { root } = world,
    { piece } = v.parts
  const sim = new Physics(),
    grip = grips(sim)
  const wharf = action(piece('Wharf'), 'port', 'Pier')
  const boat = launch(sim, world.lake, layout)
  const bark = action(piece('Sunbarge'), 'felucca', 'Felucca')
  const ropes = boat.cables.map(() => warp(root))
  grip.bind('felucca', boat.body, bark, yAxis, 2.631, undefined, layout.hull.yaw)
  sim.solid('wharf', box(5.76, 1.83, 1.491, 0.051), [-12.64, 0.124, 9.121])
  const arch = action(piece('Vault'), 'vault', 'Obelisks')
  const doors = hinge(0, 1.58)
  const gates = [-1, 1].map((d) => {
    const door = action(piece(d < 0 ? 'CryptL' : 'CryptR', arch), 'jar', 'Crypt lattice')
    door.position.set(0.934 * d, 0, 1.118)
    touch(door, new T.BoxGeometry(0.861, 1.89, 0.114), 'jar', 'Crypt lattice', [-d * 0.446, 1.67, 0])
    return { door, d }
  })
  const market = action(piece('Souk'), 'bargain', 'Spice stalls')
  const houses = action(piece('Houses'), 'incense', 'Lanterns')
  const walls = tint(houses, 'Light').concat(tint(market, 'Light'), tint(wharf, 'Light'))
  const rock = action(piece('Dunes'), 'city', 'Sandbanks')
  action(piece('DatePalms'), 'palm', 'Date palms')
  const soil = beds(root, {
    seed: 2618,
    count: 3512,
    bounds: [-16.6, -12, 16.6, 12],
    size: 1.187,
    stone: [rock],
    foliage: [0x18573b, 0x1a7843, 0x578e28, 0x336334],
    tips: [0xd2b21c, 0x79b92c, 0x489e3f],
    color: [0xe33521, 0xfc8c16, 0xfed145, 0xee3983],
    free: (p) => {
      if (p.y < 0.121 || p.y > 4.13 || (p.x < -13.673 && p.z < -0.4)) return false
      if (layout.points.some(([x, , z]) => Math.hypot(p.x - x!, p.z - z!) < 1.618)) return false
      return layout.roads.every(({ a, b }) => {
        const [x, y, z] = layout.points[a] as Point,
          [u, h, k] = layout.points[b] as Point
        const f = Math.max(
          0,
          Math.min(1, ((p.x - x) * (u - x) + (p.z - z) * (k - z)) / ((u - x) ** 2 + (k - z) ** 2)),
        )
        return (
          p.y + 3.187 < y + f * (h - y) ||
          Math.hypot(p.x - x - f * (u - x), p.z - z - f * (k - z)) > 1.517
        )
      })
    },
  })
  const plants = soil.finish('palm', 'Papyrus')
  const group = new T.Group()
  root.add(group)
  const dust = drift(group, {
    count: 827,
    seed: 9714,
    speed: 0.523,
    size: 0.014,
    spread: [18.437, 17.63, 13.733],
    colors: [0xffba2d, 0xffd975, 0xff9136, 0xffeed9],
    kind: 'spore',
  })
  const glitter = sparks(
    group,
    Array.from({ length: 231 }, () => [
      32 * soil.r() - 16,
      0.683 + 6.196 * soil.r(),
      23 * soil.r() - 11.272,
    ]),
    [0xffb42e, 0xff7f18, 0xff4841],
    0.236,
    963,
  )
  const sun = mist(group, {
    seed: 136,
    origin: [0, 3.713, -14.827],
    spread: [17.634, 2.337, 2.687],
    width: 9.211,
    height: 4.683,
    count: 41,
    tint: 0xffc37a,
    shade: 0xea765e,
    amount: 0.147,
    speed: 0.057,
  })
  const low = mist(group, {
    seed: 352,
    origin: [-1, 0.471, 8.916],
    spread: [14.216, 0.731, 1.621],
    width: 6.49,
    height: 2.916,
    count: 28,
    tint: 0xffbc72,
    shade: 0xed8361,
    amount: 0.126,
    speed: 0.099,
  })
  const smokes = [
    [-11.748, 3.139, 5.367],
    [14.219, 4.126, 4.339],
    [3.451, 2.471, 11.1],
    [7.763, 6.986, -10.22],
  ].map((origin, j) =>
    mist(group, {
      origin: origin as Point,
      seed: 181 + j,
      spread: [0.314, 0.673, 0.166],
      width: 1.176,
      height: 2.241,
      count: 25,
      tint: 0xffebc7,
      shade: 0xb9859b,
      amount: 0.17,
      speed: 0.103,
      lift: 0.51,
    }),
  )
  const fires = braziers(v)
  const flocks = flight(root)
  const halos = [-1, 1].map((d) =>
    radiance(root, [d * 1.527 - 0.189, 11.176, 2.703], 1.863, 0xffd665, 0.28),
  )
  const blue = lamp(root, [-15.982, 4.173, -3.66], 0x59caff, 0, 3.79)
  const lantern = lamp(root, [13.461, 3.374, 4.941], 0xff7b24, 6.7, 6.261)
  const lights = lamp(root, [-6.197, 3.617, 9.236], 0xff6d13, 6.741, 6.114)
  let show = true,
    wind = 0,
    smoke = 0,
    eye = 0
  function hit(k: string) {
    if (k === 'jar') {
      doors.toggle()
      song.play('brass')
      return
    }
    if (k === 'incense') {
      show = !show
      smoke = 1
      song.play('steam')
      return
    }
    if (k === 'palm') {
      v.gust()
      song.play('leaf')
      return
    }
    if (k === 'falcon') {
      wind = 1
      song.play('flap')
      return
    }
    if (k === 'felucca') {
      if (!world.still) boat.nudge()
      else show = !show
      song.play('water')
      return
    }
    if (k === 'bargain') {
      smoke = 1
      v.gust()
      v.move('market')
      song.play('cloth')
      return
    }
    if (k === 'mask') {
      eye = 1
      v.move('roof')
      song.play('horn')
    }
  }
  return {
    hit,
    grip,
    reset() {
      grip.reset()
      boat.reset()
      doors.reset()
      show = true
      wind = smoke = eye = 0
    },
    settle: doors.settle,
    dispose() {
      boat.dispose()
      sim.dispose()
    },
    tick(dt: number) {
      boat.float()
      sim.advance()
      boat.pose()
      doors.tick(dt)
      wind = Math.max(0, wind - 0.177 * dt)
      smoke = Math.max(0, smoke - 0.347 * dt)
      eye = Math.max(0, eye - 0.39 * dt)
    },
    draw(t: number) {
      grip.draw()
      boat.cables.forEach((c, i) => ropes[i]!(c.trace()))
      for (const { door, d } of gates) door.rotation.y = doors.value * d
      const ending = Math.min(1, v.celebration * 0.61)
      blue.intensity = doors.value * 3.678
      lights.intensity = show ? 7.213 : 0
      lantern.intensity = show ? 6.36 + smoke * 4.114 : 0
      walls.forEach((m) => (m.emissiveIntensity = show ? 1.81 + ending : 0))
      halos.forEach((s) => (s.material.opacity = 0.062 + 0.651 * eye + ending))
      fires(t, ending)
      dust(t, v.wind, ending)
      plants(v.wind)
      flocks(t, world.still ? wind : 1.331 * sin(wind * Math.PI))
      sun(v.wind, v.view === 'pass' ? 0.027 : 1)
      low(v.wind, 0.79 + v.wind * 0.371)
      smokes.forEach((f) => f(v.wind, 0.47 + smoke * 0.784))
      glitter(0.47 + smoke * 0.531 + ending)
    },
  }
}
