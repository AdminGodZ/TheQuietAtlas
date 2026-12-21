import { action, sin, cos, PI } from '../../world/craft'
import { lamp, tint } from '../../world/isles/shapes'
import { hinge } from '../../world/isles/motion'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import type { Hit } from '../../world/view'
import site from './layout.json' with { type: 'json' }

export function hatchery(v: Visit, sound: Song) {
  const { root } = v.world,
    { piece } = v.parts
  action(piece('Grotto'), 'crystal', 'Crystal cave')
  const jewels = action(piece('Gems'), 'geode', 'Crystal beds')
  const lens = action(piece('Prism'), 'geode', 'Hanging crystal')
  piece('CrystalHook')
  const sheen = [...tint(jewels, 'Opal'), ...tint(jewels, 'Violet'), ...tint(lens, 'Violet')]
  const rays = lamp(root, [-8.688, 3.03, 3.727], 0x7155ff, 4.94, 5.717)
  lamp(root, [-8.671, 3.243, 6.716], 0xffac6c, 4.417, 5.163)
  const family = site.pup.map(({ at, yaw, scale }, i) => {
    const id = 'Pup' + i
    const body = action(piece(id), 'newt', 'Fire newt')
    body.position.fromArray(at)
    body.rotation.y = yaw
    body.scale.setScalar(scale)
    const head = piece(id + 'Head', body)
    const eyes = [-1, 1].map((d) => {
      const eye = piece('NewtEye', head)
      eye.position.set(d * 0.266, 0.147, 0.234)
      eye.rotation.y = d * 0.581
      return eye
    })
    const tail = piece(id + 'Tail', body)
    tail.position.set(0, 0.281, -0.381)
    return { head, tail, eyes }
  })
  const watch = hinge(0, 1, 0, 8, 37),
    glitter = hinge(0, PI * 2, 0, 8, 35)
  function hello() {
    watch.toggle()
    sound.play('voice', 661)
  }
  return {
    hello,
    reset() {
      watch.reset()
      glitter.reset()
    },
    settle() {
      watch.settle()
      glitter.settle()
    },
    tick(dt: number) {
      watch.tick(dt)
      glitter.tick(dt)
    },
    hit(k: string) {
      if (k === 'newt') {
        v.move('crystal')
        hello()
      }
      if (k === 'geode') {
        glitter.toggle()
        sound.play('glass', 1108.73)
      }
    },
    drag(h: Hit, dx: number) {
      if (h.key !== 'geode') return false
      glitter.shift(0.036 * dx)
      return true
    },
    draw(t: number) {
      lens.rotation.y = 0.177 * t + glitter.value
      const spark =
        0.191 * sin(2.116 * t) + 0.269 * glitter.value + 0.617 * Math.min(1, v.celebration)
      rays.intensity = 4.379 + 2.261 * spark
      for (const m of sheen) m.emissiveIntensity = 1.257 + spark
      family.forEach(({ head, eyes, tail }, i) => {
        const a = t * (1.041 + i * 0.17) + i * 2.429,
          b = watch.value,
          d = i ? -1 : 1
        const sniff = Math.max(0, sin(a * 1.722)) ** 6
        const tilt = -0.196 * b - 0.089 * sniff
        head.position.set(0, 0.574 + 0.012 * cos(3.31 * a) + 0.03 * b, 0.136)
        head.rotation.set(
          tilt - 0.044 + 0.073 * sin(1.47 * a),
          0.167 * sin(a) + d * (0.529 * b - 0.46),
          0.116 * sin(2.092 * a),
          'YXZ',
        )
        eyes.forEach((e) => (e.scale.y = Math.max(0.039, 1 - Math.max(0, sin(a * 2.648)) ** 132)))
        tail.rotation.y = d * (0.117 * cos(3.477 * a) + 0.276 * b + 0.054 * sin(5.89 * a))
      })
    },
  }
}
