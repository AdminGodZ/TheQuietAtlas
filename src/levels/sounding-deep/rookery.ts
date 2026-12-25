import { coats } from '../../world/coats'
import * as T from 'three'
import { action, cos, sin, Craft, sequence, tau } from '../../world/craft'
import { hinge } from '../../world/isles/motion'
import { lamp } from '../../world/isles/shapes'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import site from './layout.json' with { type: 'json' }

export function birds(v: Visit, sound: Song) {
  const { piece } = v.parts,
    { root } = v.world
  const coat = coats(v.parts)
  const family = site.birds.map(({ at, yaw, size }, i) => {
    const body = action(piece('Puffin'), 'puffin', 'Puffin')
    body.position.fromArray(at)
    body.scale.setScalar(size)
    body.rotation.y = yaw
    const head = piece('PuffinHead', body)
    head.position.set(0, 0.885, 0.092)
    coat.feathers(body, 981)
    coat.fur(head, 24800, 0.012)
    const beak = piece('LowerBill', head)
    beak.position.set(0, -0.048, 0.262)
    const eyes = [-1, 1].map((d) => {
      const o = piece('PuffinEye', head)
      o.position.set(d * 0.218, 0.077, 0.248)
      o.rotation.y = 0.636 * d
      return coat.eye(o, d, 0.074, 0x272338, 0x35324b)
    })
    if (i === 0) piece('Collar', body)
    if (i === 1) {
      const cap = piece('Oilskin', head)
      cap.position.set(0.014, 0.167, -0.046)
      cap.rotation.z = -0.138
    }
    const wings = [-1, 1].map((d) => {
      const o = piece('Flipper', body)
      o.position.set(d * 0.242, 0.651, -0.053)
      o.scale.x = d
      return o
    })
    return { head, beak, wings, eyes }
  })
  const lookout = hinge(0, 1)
  let call = 0
  function greet() {
    lookout.toggle()
    call = 1
    sound.play('voice', 267)
  }
  const r = sequence(7784)
  // Left behind by the tide on the lowest step of the cliff path.
  const group = new T.Group()
  group.position.set(-5.62, 0.965, 6.36)
  group.scale.setScalar(0.6)
  root.add(group)
  const stars = new Craft(group, 'Starfish')
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.443, metalness: 0.056 })
  for (const [x, z, radius, c] of [
    [-0.287, 0.458, 0.493, 0xff5739],
    [0.761, 0.17, 0.312, 0xff9940],
    [-0.637, -0.577, 0.348, 0xf27a95],
  ] as const) {
    stars.ball([x, -0.047, z], [radius * 0.351, 0.074, radius * 0.349], c, m)
    for (let i = 0; i < 5; i++) {
      const a = (tau * i) / 5 + radius * 14
      for (let k = 0; k < 8; k++) {
        const d = radius * (0.343 + 0.081 * k),
          w = radius * (0.174 - 0.013 * k)
        const u = x + sin(a + 0.041 * k) * d,
          b = z + cos(a + 0.041 * k) * d
        stars.ball([u, -0.049, b], [w, w * 0.77, w], c, m)
        // Paired rows of nodules follow the curve of each arm.
        for (const side of [-1, 1]) {
          const r = 0.201 * w
          const shift = side * 0.416 * w
          stars.ball(
            [u + shift * cos(a), -0.046 + w * 0.699, b - shift * sin(a)],
            [r, r, r],
            k % 2 ? 0xffd78f : 0xffeece,
            m,
          )
        }
      }
    }
  }
  action(stars.build(), 'star', 'Sea stars')
  const weed = new Craft(group, 'Anemones')
  const bud = new T.IcosahedronGeometry(1, 0)
  for (let i = 0; i < 73; i++) {
    const a = 2.394 * i,
      x = 1.34 * sin(a),
      z = 0.94 * cos(a)
    if (sin(4.817 * a) < -0.113) continue
    for (let j = 0; j < 9; j++) {
      const u = x + 0.083 * sin(2.39 * j),
        w = z + 0.099 * cos(2.39 * j)
      const d = 0.042 + 0.126 * r()
      weed.rod([u, -0.099, w], [u, -0.096 + d, w], 0.019, i % 2 ? 0x209f96 : 0xbf649f, m, 0.013, 5)
      weed.part(bud, [u, -0.096 + d, w], [0.027, 0.031, 0.028], i % 2 ? 0x8ae0be : 0xff9984, m)
    }
  }
  action(weed.build(), 'star', 'Anemones')
  const beam = lamp(group, [0, 0.741, 0], 0x3dffc4, 1.871, 3.471)
  lamp(root, [0.828, 3.331, 7.377], 0xffbb66, 4.391, 4.744)
  let glow = 0
  return {
    greet,
    reset() {
      lookout.reset()
      call = glow = 0
    },
    settle() {
      lookout.settle()
      call = glow = 0
    },
    tick(dt: number) {
      lookout.tick(dt)
      call *= Math.exp(-2.031 * dt)
      glow *= Math.exp(-1.479 * dt)
    },
    hit(k: string) {
      if (k === 'puffin') {
        if (v.view !== 'arch') v.move('tide')
        greet()
      }
      if (k === 'star') {
        glow = 1
        v.gust(0.64)
        sound.play('water')
      }
    },
    draw(t: number) {
      beam.intensity = 1.387 + 0.236 * cos(3.17 * t) + glow * 2.61
      family.forEach(({ head, wings, eyes, beak }, i) => {
        const a = t * (1 + i * 0.138) + 1.637 * i
        const d = i === 0 ? 1 : -1
        const peer = lookout.value
        head.position.y = 0.889 + 0.014 * cos(3.31 * a)
        head.rotation.y = 0.317 * sin(1.237 * a) + d * (0.138 + 0.558 * peer)
        head.rotation.x =
          0.063 * cos(2.14 * a) + 0.25 * Math.max(0, sin(0.971 * a)) ** 5 - 0.181 * call
        head.rotation.z = 0.14 * cos(2.11 * a) + 0.072 * d * peer
        for (const blink of eyes)
          blink(v.world.still ? 1 : 1 - Math.max(0, cos(2.22 * a - 1.074)) ** 126)
        wings.forEach(
          (o, j) =>
            (o.rotation.z =
              (j ? 1 : -1) *
              (0.211 + 0.041 * cos(2.73 * a) + call * (0.417 + 0.142 * sin(17 * a)))),
        )
        beak.rotation.x =
          (0.088 * Math.max(0, cos(2.43 * a)) ** 12 + 0.287 * call) * (0.537 + 0.46 * cos(23.1 * a))
      })
    },
  }
}
