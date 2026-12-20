import * as T from 'three'
import { action, cos, sin } from '../../world/craft'
import type { Models } from '../../world/models'
import { clamp } from '../../world/motion'
import layout from './layout.json' with { type: 'json' }

export function audience(parts: Models) {
  const patrons = layout.animals.map(({ size, yaw }, index) => {
    const name = index ? 'Kit' : 'Otter'
    const root = action(parts.piece(name), 'otter', index ? 'Otter pup' : 'River otter')
    root.scale.setScalar(size)
    const item = (suffix: string) => root.getObjectByName(name + suffix)!
    const torso = item('Torso'),
      head = item('Head'),
      paws = item('Paws'),
      tail = item('Tail')
    const lids = [item('EyelidL'), item('EyelidR')]
    const rest = head.position.y
    return (time: number, attention: number, eye: T.Vector3, still: boolean, playing: boolean) => {
      const t = time * (index ? 1.113 : 1) + index * 4.728 + 1.471
      const breath = 0.014 * sin(t * 3.408)
      const glance = Math.atan2(eye.x - root.position.x, eye.z - root.position.z) - yaw
      const blink = still ? 0 : Math.pow(Math.max(0, cos(t * 1.943)), 105)
      torso.scale.y = 1 + breath
      head.position.y = rest + breath * 0.46 + 0.033 * attention
      const gaze = playing
        ? index
          ? -0.644
          : 0.941
        : 0.227 * sin(t * 0.839) + 0.139 * Math.tanh(4 * cos(t * 0.631))
      head.rotation.set(
        -0.154 + 0.087 * cos(t * 0.77) - 0.181 * attention - (playing ? 0.172 : 0),
        gaze * (1 - attention) + clamp(glance, -0.623, 0.643) * attention,
        0.066 * sin(t * 1.818) + 0.207 * sin(t * 1.532) * attention,
        'YXZ',
      )
      paws.rotation.x = -0.012 + 0.052 * sin(2.693 * t) - attention * 0.198 - (playing ? 0.081 : 0)
      tail.rotation.y = 0.094 * sin(2.183 * t)
      for (const lid of lids) lid.rotation.x = -1.394 + blink * 1.228
    }
  })
  let follow = 0,
    interest = 0
  return {
    reset() {
      follow = interest = 0
    },
    notice(still: boolean) {
      follow = still && follow ? 0 : 3.187
    },
    animate(t: number, dt: number, eye: T.Vector3, still: boolean, playing: boolean) {
      if (!still) follow = Math.max(0, follow - dt)
      interest += (Math.min(1, follow) - interest) * (still ? 1 : 1 - Math.exp(-6 * dt))
      for (const animate of patrons) animate(t, interest, eye, still, playing)
    },
  }
}
