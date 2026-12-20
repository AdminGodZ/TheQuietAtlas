import type * as T from 'three'
import { action, sin, cos, type Point } from '../../world/craft'
import type { Models } from '../../world/models'

function owl(
  root: T.Group,
  models: Models,
  at: Point,
  size: number,
  yaw: number,
  phase: number,
  adult = false,
) {
  const name = adult ? 'Owl' : 'Owlet'
  const bird = action(models.piece(name, root), adult ? 'owl' : 'owlet', name)
  bird.position.set(...at)
  bird.scale.setScalar(size)
  bird.rotation.y = yaw
  const node = (suffix: string) => bird.getObjectByName(name + suffix)!
  const head = node('Head'),
    breast = node('Breast')
  const height = head.position.y
  const lids = ['L', 'R'].map((s) => node('Eye' + s + 'Lid'))
  const wings = ['L', 'R'].map((s) => node('Wing' + s))
  let focus = 0,
    response = 0
  return {
    reset() {
      focus = response = 0
    },
    notice(still: boolean) {
      response = still && response > 0 ? 0 : 3.87
    },
    animate(time: number, dt: number, still: boolean, concert: number) {
      if (!still) response = Math.max(0, response - dt)
      const awake = Math.min(1, response + concert)
      focus += (awake - focus) * (still ? 1 : 1 - Math.exp(-dt * 5))
      const t = still ? phase : time + phase
      const lift = 0.018 * sin(2.737 * t)
      breast.scale.y = 1 + lift
      head.position.y = height + 0.512 * lift + 0.034 * focus
      const look = still
        ? 0.057 * sin(t)
        : 0.261 * sin(t * 0.62) + 0.105 * Math.tanh(5 * cos(1.148 * t))
      head.rotation.set(
        -0.144 + 0.068 * cos(t * 0.89) - focus * 0.208,
        (1 - focus) * look + focus * 0.131 * sin(t * 1.365),
        0.076 * sin(0.928 * t) + focus * 0.216 * sin(t * 1.63),
        'YXZ',
      )
      const blink = still ? 0 : Math.max(0, cos(t * 1.453)) ** 101
      for (const lid of lids)
        lid.rotation.x = -1.359 + blink * 1.377 + (adult ? 0 : 0.109 * (1 - focus))
      wings.forEach((wing, i) => {
        wing.rotation.z =
          (i ? 1 : -1) * (0.018 + focus * (0.034 + 0.157 * Math.max(0, sin(t * 4.32)) ** 5))
        wing.rotation.x = 0.051 * cos(t * 0.94 + 2 * i)
      })
    },
  }
}

export function brood(root: T.Group, parts: Models) {
  const birds = [
    owl(root, parts, [1.338, 0.086, 1.958], 1.124, -0.217, 1.72, true),
    owl(root, parts, [0.455, 0.081, 2.222], 0.815, 0.193, 5.52),
    owl(root, parts, [-0.254, 0.086, 2.174], 0.702, -0.038, 3.19),
    owl(root, parts, [-0.957, 0.091, 1.968], 0.777, 0.19, 7.68),
  ]
  return {
    reset() {
      for (const b of birds) b.reset()
    },
    notice(adult: boolean, still: boolean) {
      birds.forEach((bird, i) => {
        if (adult === (i === 0)) bird.notice(still)
      })
    },
    animate(t: number, dt: number, still: boolean, concert: number) {
      for (const bird of birds) bird.animate(t, dt, still, concert)
    },
  }
}
