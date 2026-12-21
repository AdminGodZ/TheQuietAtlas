import { action, cos, sin } from '../../world/craft'
import { lamp } from '../../world/isles/shapes'
import { hinge } from '../../world/isles/motion'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import site from './layout.json' with { type: 'json' }

export function guardian(v: Visit, audio: Song) {
  const { piece } = v.parts,
    d = site.dragon
  const head = action(piece('Head'), 'dragon', 'Bronze dragon')
  action(piece('Dragon'), 'dragon', 'Dragon scales')
  const jaw = piece('Jaw', head)
  const fan = action(piece('TailFan'), 'tail', 'Tail')
  head.position.fromArray(d.at)
  head.scale.setScalar(d.scale)
  jaw.position.fromArray(d.hinge)
  const eyes = [-1, 1].map((sign) => {
    const mesh = piece('DragonEye', head)
    mesh.position.fromArray(d.eye)
    mesh.position.x *= sign
    return mesh
  })
  const mouth = lamp(head, [0, -0.564, 1.991], 0xff661c, 3.67, 4.24)
  const throat = hinge(0, 0.41, 0.097, 9, 28)
  const feather = hinge(0, 0.573, 0, 12, 38)
  return {
    head,
    jaw,
    throat,
    reset() {
      throat.reset()
      feather.reset()
    },
    tick(dt: number) {
      throat.tick(dt)
      feather.tick(dt)
    },
    settle() {
      throat.settle()
      feather.settle()
    },
    hit(k: string) {
      if (k === 'dragon' || k === 'breath') {
        throat.toggle()
        v.gust()
        audio.play('horn')
      }
      if (k === 'tail') {
        feather.toggle()
        audio.play('brass')
      }
    },
    draw(t: number) {
      const breathe = 0.5 + 0.5 * cos(t * 1.773)
      head.rotation.set(
        d.pitch + 0.013 * sin(t * 1.931),
        d.yaw + 0.021 * cos(t * 1.271),
        0.011 * sin(2.1 * t),
        'YXZ',
      )
      eyes.forEach((eye, i) => {
        eye.rotation.set(
          0.057 * sin(1.816 * t),
          0.549 * (i ? 1 : -1) + 0.051 * sin(0.896 * t),
          0,
          'YXZ',
        )
      })
      jaw.rotation.x = throat.value + 0.042 * breathe
      fan.rotation.y = feather.value + 0.096 * cos(t * 1.792)
      mouth.intensity = 1.616 + throat.value * 6.619 + 0.471 * breathe
    },
  }
}
